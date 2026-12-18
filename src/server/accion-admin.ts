import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { requerirAdmin, type SesionAdmin } from "@/server/admin-session";
import { registrarEvento } from "@/server/modules/auditoria";

export type Resultado = { ok: true } | { ok: false; error: string };
export type ResultadoDatos<T> =
  | { ok: true; datos: T }
  | { ok: false; error: string };

type Rol = "admin" | "soporte" | "lectura";

export async function ipDeLaPeticion() {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    null
  );
}

/**
 * Toda acción del panel pasa por aquí.
 *
 * Vuelve a exigir el rol aunque el menú ya lo haya ocultado: un usuario con
 * rol lectura tiene que recibir un rechazo incluso si llama directamente a
 * la Server Action. Y cada acción que modifica datos deja un evento de
 * auditoría, sin excepción.
 *
 * Vive fuera de los archivos `"use server"` a propósito: cualquier función
 * exportada desde uno se vuelve un punto de entrada que el navegador puede
 * llamar, y esta no debe serlo.
 */
export async function ejecutarConAuditoriaDatos<T>(
  rolesPermitidos: Rol[],
  accion: string,
  objetivo: string | null,
  fn: (sesion: SesionAdmin) => Promise<{ datos: T; objetivo?: string | null }>,
  rutas: string[] = [],
): Promise<ResultadoDatos<T>> {
  const sesion = await requerirAdmin(rolesPermitidos);

  try {
    const resultado = await fn(sesion);

    await registrarEvento({
      actor: sesion.email,
      rol: sesion.rol,
      accion,
      objetivo: resultado.objetivo ?? objetivo,
      ip: await ipDeLaPeticion(),
    });

    for (const ruta of rutas) revalidatePath(ruta);
    return { ok: true, datos: resultado.datos };
  } catch (e) {
    await registrarEvento({
      actor: sesion.email,
      rol: sesion.rol,
      accion: `${accion}.fallida`,
      objetivo,
      ip: await ipDeLaPeticion(),
    });

    if (e instanceof Error && !e.message.includes("NEXT_REDIRECT")) {
      return { ok: false, error: e.message };
    }
    throw e;
  }
}

/** Igual, para las acciones que no devuelven nada más que "salió bien". */
export async function ejecutarConAuditoria(
  rolesPermitidos: Rol[],
  accion: string,
  objetivo: string | null,
  fn: (sesion: SesionAdmin) => Promise<{ email?: string } | void>,
  rutas: string[] = [],
): Promise<Resultado> {
  const r = await ejecutarConAuditoriaDatos(
    rolesPermitidos,
    accion,
    objetivo,
    async (sesion) => {
      const resultado = await fn(sesion);
      return { datos: undefined, objetivo: resultado?.email };
    },
    rutas,
  );
  return r.ok ? { ok: true } : r;
}
