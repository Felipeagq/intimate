import { createHash, randomBytes } from "node:crypto";
import { and, eq, isNull, ne } from "drizzle-orm";
import { db } from "../db/client";
import { adminAccount, adminSession, adminUser } from "../db/schema-admin";
import { adminInvites } from "../db/schema-admin-invites";
import { authAdminActual, ROLES, type Rol } from "../auth-admin";
import { enviarEmailSinBloquear, plantillaInvitacionEquipo } from "../email";
import { env } from "../env";

const HORAS_VIGENCIA = 72;
export const LONGITUD_MINIMA_CONTRASENA = 12;
// Mismo tope que aplica Better Auth por defecto a sus propias contraseñas.
export const LONGITUD_MAXIMA_CONTRASENA = 128;

/** Misma regla para toda contraseña que se fija desde el panel. */
function validarContrasena(contrasena: string) {
  if (contrasena.length < LONGITUD_MINIMA_CONTRASENA) {
    throw new Error(
      `La contraseña debe tener al menos ${LONGITUD_MINIMA_CONTRASENA} caracteres.`,
    );
  }
  if (contrasena.length > LONGITUD_MAXIMA_CONTRASENA) {
    throw new Error(
      `La contraseña admite hasta ${LONGITUD_MAXIMA_CONTRASENA} caracteres.`,
    );
  }
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function generarToken() {
  // 32 bytes en base64url: más largo que el código de pareja a propósito,
  // porque esto llega por un enlace y no hace falta que sea corto de
  // escribir a mano.
  return randomBytes(32).toString("base64url");
}

export async function listarInvitacionesPendientes() {
  return db.query.adminInvites.findMany({
    where: isNull(adminInvites.usadaEn),
    orderBy: (t, { desc }) => [desc(t.createdAt)],
  });
}

/**
 * Crea una invitación y manda el correo.
 *
 * Nadie elige su propia contraseña de entrada: la crea la persona invitada
 * al aceptar, nunca el admin que invita. Así el admin no llega a conocer la
 * contraseña de nadie, a diferencia de generarla y tener que comunicarla
 * por otro medio.
 */
export async function crearInvitacionEquipo(
  invitadoPorId: string,
  invitadoPorEmail: string,
  email: string,
  rol: Rol,
) {
  const correo = email.trim().toLowerCase();

  if (!ROLES.includes(rol)) throw new Error("Rol inválido.");

  const yaExiste = await db.query.adminUser.findFirst({
    where: eq(adminUser.email, correo),
  });
  if (yaExiste) throw new Error("Ya existe una cuenta del equipo con ese correo.");

  const token = generarToken();
  const expiraEn = new Date(Date.now() + HORAS_VIGENCIA * 3600_000);

  await db.transaction(async (tx) => {
    // Una invitación viva por correo: una nueva anula la anterior.
    await tx.delete(adminInvites).where(eq(adminInvites.email, correo));
    await tx.insert(adminInvites).values({
      email: correo,
      rol,
      tokenHash: hashToken(token),
      invitadoPor: invitadoPorId,
      expiraEn,
    });
  });

  await enviarEmailSinBloquear({
    tipo: "invitacion_equipo",
    para: correo,
    asunto: `${invitadoPorEmail} te invitó al panel de Intimate`,
    ...plantillaInvitacionEquipo({
      invitadoPor: invitadoPorEmail,
      rol,
      enlace: `${env.BETTER_AUTH_URL}/admin/invitacion/${token}`,
      horasVigencia: HORAS_VIGENCIA,
    }),
  });

  return { expiraEn };
}

/**
 * Cambia la contraseña de alguien del equipo sin pedir la anterior.
 *
 * Mismo mecanismo que `--rotate-password` en scripts/seed-admin.ts: se
 * reemplaza el hash de la cuenta de credenciales y se cierran las sesiones
 * abiertas de esa persona, para que quien tuviera la contraseña vieja (o una
 * sesión robada) quede fuera. Si quien la cambia es la propia persona, se
 * conserva la sesión desde la que lo hace y se cierran las demás.
 *
 * Quien la cambia CONOCE la contraseña nueva: hay que dársela por un canal
 * seguro. Solo la puede usar un admin y la contraseña no se audita.
 */
export async function cambiarContrasenaEquipo(
  usuarioId: string,
  contrasena: string,
  actor: { usuarioId: string; sesionId: string },
) {
  validarContrasena(contrasena);

  const usuario = await db.query.adminUser.findFirst({
    where: eq(adminUser.id, usuarioId),
  });
  if (!usuario) throw new Error("Esa cuenta ya no existe.");

  const ctx = await (await authAdminActual()).$context;
  const hash = await ctx.password.hash(contrasena);

  await db.transaction(async (tx) => {
    const filas = await tx
      .update(adminAccount)
      .set({ password: hash, updatedAt: new Date() })
      .where(
        and(
          eq(adminAccount.userId, usuarioId),
          eq(adminAccount.providerId, "credential"),
        ),
      )
      .returning({ id: adminAccount.id });
    if (filas.length === 0) {
      throw new Error("Esa cuenta no tiene contraseña de ingreso.");
    }

    await tx
      .delete(adminSession)
      .where(
        usuarioId === actor.usuarioId
          ? and(
              eq(adminSession.userId, usuarioId),
              ne(adminSession.id, actor.sesionId),
            )
          : eq(adminSession.userId, usuarioId),
      );
  });

  return { email: usuario.email, esLaPropia: usuarioId === actor.usuarioId };
}

export async function revocarInvitacion(inviteId: string) {
  const fila = await db.query.adminInvites.findFirst({
    where: eq(adminInvites.id, inviteId),
  });
  if (!fila) throw new Error("No encontramos esa invitación.");

  await db.delete(adminInvites).where(eq(adminInvites.id, inviteId));
  return { email: fila.email };
}

/**
 * Verifica un token sin consumirlo, para mostrar la pantalla de aceptación.
 * Mismo error genérico siempre: no revela si el token existió o no.
 */
export async function verificarInvitacion(token: string) {
  const fila = await db.query.adminInvites.findFirst({
    where: eq(adminInvites.tokenHash, hashToken(token)),
  });
  if (!fila || fila.usadaEn || fila.expiraEn < new Date()) return null;
  return { email: fila.email, rol: fila.rol as Rol };
}

/**
 * Crea el usuario del panel y su cuenta de credenciales.
 *
 * Se escribe el hash directamente con el contexto de Better Auth, sin pasar
 * por el registro público, que está desactivado a propósito en la instancia
 * del panel. Lo usan las dos formas de dar de alta a alguien: aceptar una
 * invitación y que un admin cree la cuenta con contraseña.
 *
 * No va envuelto en `db.transaction`: `ctx.internalAdapter` usa su propia
 * conexión, no la de una transacción abierta con `db`, así que envolverlo no
 * protegería nada. Si crear la cuenta falla después de crear el usuario, se
 * borra el usuario a mano: mejor eso que dejar un usuario sin forma de entrar.
 */
async function crearUsuarioConContrasena(datos: {
  email: string;
  nombre?: string;
  rol: Rol;
  contrasena: string;
  metodo: string;
}) {
  const ctx = await (await authAdminActual()).$context;
  const hash = await ctx.password.hash(datos.contrasena);

  const usuario = await ctx.internalAdapter.createUser(
    {
      email: datos.email,
      name: datos.nombre?.trim() || datos.email.split("@")[0],
      emailVerified: true,
      rol: datos.rol,
    },
    { method: datos.metodo },
  );

  try {
    await ctx.internalAdapter.createAccount({
      userId: usuario.id,
      providerId: "credential",
      accountId: usuario.id,
      password: hash,
    });
  } catch (e) {
    await db.delete(adminUser).where(eq(adminUser.id, usuario.id));
    throw e;
  }

  return usuario;
}

/**
 * Crea la cuenta de alguien del equipo directamente, con la contraseña que
 * el admin le pone, sin invitación ni correo.
 *
 * A diferencia de la invitación, aquí el admin que la crea CONOCE la
 * contraseña: hay que dársela a la persona por un canal seguro. Por eso solo
 * la puede usar un admin y la acción queda en auditoría (sin la contraseña,
 * que nunca se registra).
 */
export async function crearCuentaEquipo(entrada: {
  email: string;
  nombre?: string;
  rol: Rol;
  contrasena: string;
}) {
  const correo = entrada.email.trim().toLowerCase();

  if (!ROLES.includes(entrada.rol)) throw new Error("Rol inválido.");
  validarContrasena(entrada.contrasena);

  const yaExiste = await db.query.adminUser.findFirst({
    where: eq(adminUser.email, correo),
  });
  if (yaExiste) throw new Error("Ya existe una cuenta del equipo con ese correo.");

  await crearUsuarioConContrasena({
    email: correo,
    nombre: entrada.nombre,
    rol: entrada.rol,
    contrasena: entrada.contrasena,
    metodo: "creada-por-admin",
  });

  // Una invitación viva a ese correo ya no tiene sentido: la cuenta existe.
  await db.delete(adminInvites).where(eq(adminInvites.email, correo));

  return { email: correo };
}

/**
 * Crea la cuenta del equipo con la contraseña que la persona invitada eligió.
 * Mismo patrón que scripts/seed-admin.ts (ver
 * `crearUsuarioConContrasena`).
 *
 * Se "reclama" la invitación con un UPDATE condicionado a que siga sin
 * usar: es una sola sentencia, así que sí es atómico, y evita que dos
 * peticiones a la vez con el mismo enlace creen dos cuentas.
 */
export async function aceptarInvitacionEquipo(token: string, contrasena: string) {
  const generico = new Error("El enlace no es válido o ya caducó.");

  validarContrasena(contrasena);

  const fila = await db.query.adminInvites.findFirst({
    where: eq(adminInvites.tokenHash, hashToken(token)),
  });
  if (!fila || fila.usadaEn || fila.expiraEn < new Date()) throw generico;

  const yaExiste = await db.query.adminUser.findFirst({
    where: eq(adminUser.email, fila.email),
  });
  if (yaExiste) throw new Error("Ya existe una cuenta del equipo con ese correo.");

  const [reclamada] = await db
    .update(adminInvites)
    .set({ usadaEn: new Date() })
    .where(and(eq(adminInvites.id, fila.id), isNull(adminInvites.usadaEn)))
    .returning();
  if (!reclamada) throw generico;

  await crearUsuarioConContrasena({
    email: fila.email,
    rol: fila.rol as Rol,
    contrasena,
    metodo: "invitacion-equipo",
  });

  return { email: fila.email };
}
