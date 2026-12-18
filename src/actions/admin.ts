"use server";

import { z } from "zod";
import { requerirAdmin } from "@/server/admin-session";
import {
  ejecutarConAuditoria,
  ipDeLaPeticion,
} from "@/server/accion-admin";
import { registrarLecturaUnica } from "@/server/modules/auditoria";
import * as adminModulo from "@/server/modules/admin";
import { desvincular, obtenerPareja } from "@/server/modules/pareja";
import * as equipoModulo from "@/server/modules/equipo";
import * as soporteModulo from "@/server/modules/soporte";
import { ROLES, type Rol } from "@/server/auth-admin";

export type { Resultado } from "@/server/accion-admin";

const esquemaEstado = z.enum(["activa", "suspendida", "eliminación pendiente"]);

export async function cambiarEstadoCuenta(
  usuarioId: string,
  estado: z.infer<typeof esquemaEstado>,
) {
  const validado = esquemaEstado.parse(estado);

  return ejecutarConAuditoria(
    ["admin", "soporte"],
    `cuenta.${validado === "activa" ? "reactivar" : validado === "suspendida" ? "suspender" : "eliminar"}`,
    usuarioId,
    () => adminModulo.cambiarEstadoCuenta(usuarioId, validado),
    ["/admin/usuarios", "/admin/parejas", "/admin/auditoria", `/admin/usuarios/${usuarioId}`],
  );
}

/**
 * Deja constancia de que alguien del equipo miró algo ajeno. Una vez por
 * ventana de cinco minutos: ver `registrarLecturaUnica`.
 */
async function registrarLectura(accion: string, objetivo: string) {
  const sesion = await requerirAdmin(["admin", "soporte"]);
  await registrarLecturaUnica({
    actor: sesion.email,
    rol: sesion.rol,
    accion,
    objetivo,
    ip: await ipDeLaPeticion(),
  });
}

export async function registrarConsulta(email: string) {
  await registrarLectura("cuenta.consultar", email);
}

/**
 * El listado de parejas muestra la foto de perfil de cada persona: es algo que
 * subieron ellas, así que mirarlo también deja constancia.
 */
export async function registrarConsultaParejas() {
  await registrarLectura("parejas.consultar", "fotos de perfil");
}

/** Leer un mensaje de soporte también es mirar algo que la persona escribió. */
export async function registrarLecturaMensaje(email: string) {
  await registrarLectura("soporte.mensaje_leido", email);
}

/**
 * Desvincula una pareja a petición de soporte, sin pasar por ninguno de
 * los dos usuarios. Pensado para un reporte de abuso: la persona afectada
 * no tiene que esperar a que la otra parte haga algo, ni dar aviso.
 */
export async function forzarDesvinculacion(usuarioId: string) {
  return ejecutarConAuditoria(
    ["admin", "soporte"],
    "pareja.forzar_desvinculacion",
    null,
    async () => {
      const pareja = await obtenerPareja(usuarioId, "UTC");
      if (!pareja) throw new Error("Esta cuenta no tiene una pareja activa.");

      await desvincular(usuarioId);

      // El objetivo queda como "correoA ↔ correoB" para que el evento
      // aparezca en el historial de las dos cuentas, no solo de una.
      const cuenta = await adminModulo.obtenerDetalleCuenta(usuarioId);
      return { email: `${cuenta?.email ?? usuarioId} ↔ ${pareja.parejaEmail}` };
    },
    ["/admin/usuarios", "/admin/parejas", "/admin/auditoria"],
  );
}

const esquemaInvitacion = z.object({
  email: z.string().trim().toLowerCase().email("Escribe un correo válido."),
  rol: z.enum(ROLES),
});

/** Solo admin invita: dar de alta cuentas del equipo es el permiso más alto. */
export async function crearInvitacionEquipo(email: string, rol: Rol) {
  return ejecutarConAuditoria(
    ["admin"],
    "equipo.invitar",
    email,
    async (sesion) => {
      const datos = esquemaInvitacion.parse({ email, rol });
      await equipoModulo.crearInvitacionEquipo(
        sesion.usuarioId,
        sesion.email,
        datos.email,
        datos.rol,
      );
      return { email: datos.email };
    },
    ["/admin/configuracion"],
  );
}

const esquemaCuenta = z.object({
  email: z.string().trim().toLowerCase().email("Escribe un correo válido."),
  nombre: z.string().trim().max(80, "El nombre admite hasta 80 caracteres.").optional(),
  rol: z.enum(ROLES),
  contrasena: z
    .string()
    .min(12, "La contraseña debe tener al menos 12 caracteres.")
    .max(128, "La contraseña admite hasta 128 caracteres."),
});

/**
 * Crea la cuenta de alguien del equipo con una contraseña, sin invitación.
 * Solo admin. En auditoría consta quién la creó y para qué correo; la
 * contraseña no se registra en ningún lado.
 */
export async function crearCuentaEquipo(
  email: string,
  nombre: string,
  rol: Rol,
  contrasena: string,
) {
  return ejecutarConAuditoria(
    ["admin"],
    "equipo.crear_cuenta",
    null,
    async () => {
      // safeParse, no parse: un ZodError llegaría al navegador como un JSON.
      const r = esquemaCuenta.safeParse({ email, nombre: nombre || undefined, rol, contrasena });
      if (!r.success) {
        throw new Error(r.error.issues[0]?.message ?? "Datos inválidos.");
      }
      const { email: correo } = await equipoModulo.crearCuentaEquipo(r.data);
      return { email: correo };
    },
    ["/admin/configuracion"],
  );
}

const esquemaContrasena = z.object({
  usuarioId: z.string().min(1, "Esa cuenta no existe."),
  contrasena: z
    .string()
    .min(12, "La contraseña debe tener al menos 12 caracteres.")
    .max(128, "La contraseña admite hasta 128 caracteres."),
});

/**
 * Cambia la contraseña de una cuenta del equipo, la propia o la de otra
 * persona. Solo admin. Cierra las sesiones abiertas de esa cuenta. En
 * auditoría consta quién la cambió y a quién; la contraseña no se registra.
 */
export async function cambiarContrasenaEquipo(
  usuarioId: string,
  contrasena: string,
) {
  return ejecutarConAuditoria(
    ["admin"],
    "equipo.cambiar_contrasena",
    usuarioId,
    async (sesion) => {
      const r = esquemaContrasena.safeParse({ usuarioId, contrasena });
      if (!r.success) {
        throw new Error(r.error.issues[0]?.message ?? "Datos inválidos.");
      }
      const { email } = await equipoModulo.cambiarContrasenaEquipo(
        r.data.usuarioId,
        r.data.contrasena,
        { usuarioId: sesion.usuarioId, sesionId: sesion.sesionId },
      );
      return { email };
    },
    ["/admin/configuracion"],
  );
}

export async function revocarInvitacionEquipo(inviteId: string) {
  return ejecutarConAuditoria(
    ["admin"],
    "equipo.invitacion_revocada",
    inviteId,
    () => equipoModulo.revocarInvitacion(inviteId),
    ["/admin/configuracion"],
  );
}

// ------------------------------------------------------------------ Bandeja

const esquemaEstadoMensaje = z.enum(["nuevo", "en_curso", "resuelto"]);

/** Las acciones sobre la bandeja las pueden hacer admin y soporte. */
const ROLES_BANDEJA: ("admin" | "soporte")[] = ["admin", "soporte"];

function rutasMensaje(id: string) {
  return ["/admin/bandeja", `/admin/bandeja/${id}`];
}

export async function cambiarEstadoMensaje(
  id: string,
  estado: z.infer<typeof esquemaEstadoMensaje>,
) {
  const validado = esquemaEstadoMensaje.parse(estado);
  return ejecutarConAuditoria(
    ROLES_BANDEJA,
    `soporte.mensaje_${validado}`,
    null,
    () => soporteModulo.cambiarEstadoTicket(id, validado),
    rutasMensaje(id),
  );
}

export async function asignarMensaje(id: string, tomarlo: boolean) {
  return ejecutarConAuditoria(
    ROLES_BANDEJA,
    tomarlo ? "soporte.mensaje_tomado" : "soporte.mensaje_soltado",
    null,
    (sesion) => soporteModulo.asignarTicket(id, tomarlo ? sesion.email : null),
    rutasMensaje(id),
  );
}

/** La nota queda en el mensaje; en auditoría solo consta que se escribió. */
export async function agregarNotaMensaje(id: string, contenido: string) {
  return ejecutarConAuditoria(
    ROLES_BANDEJA,
    "soporte.nota",
    null,
    (sesion) => soporteModulo.agregarNota(id, sesion.email, contenido),
    rutasMensaje(id),
  );
}

export async function responderMensaje(id: string, respuesta: string) {
  return ejecutarConAuditoria(
    ROLES_BANDEJA,
    "soporte.respuesta",
    null,
    (sesion) => soporteModulo.responderTicket(id, sesion.email, respuesta),
    rutasMensaje(id),
  );
}
