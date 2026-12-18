"use server";

import { z } from "zod";
import { requerirAdmin } from "@/server/admin-session";
import {
  ejecutarConAuditoria,
  ejecutarConAuditoriaDatos,
  type Resultado,
  type ResultadoDatos,
} from "@/server/accion-admin";
import { almacenamientoHabilitado } from "@/server/env";
import {
  claveEsDeTarea,
  firmarSubidaDeAdjunto,
} from "@/server/modules/almacenamiento";
import * as tareas from "@/server/modules/tareas";

/**
 * Acciones del tablero de tareas.
 *
 * Ver el tablero lo puede cualquiera del equipo; todo lo que modifica algo
 * exige rol admin o soporte, y el rol lectura recibe un rechazo aunque llame
 * a la acción directamente. Cada cambio deja un evento de auditoría con el
 * identificador de la tarea, nunca con su texto.
 */

const OPERAN: ("admin" | "soporte")[] = ["admin", "soporte"];
const RUTA_TABLERO = "/admin/tareas";
const rutaTarea = (id: string) => `/admin/tareas/${id}`;

export async function crearTarea(
  titulo: string,
  columna: string,
): Promise<ResultadoDatos<{ id: string }>> {
  return ejecutarConAuditoriaDatos(
    OPERAN,
    "tarea.crear",
    null,
    async (sesion) => {
      const id = await tareas.crearTarea({ titulo, columna }, sesion.email);
      return { datos: { id }, objetivo: id };
    },
    [RUTA_TABLERO],
  );
}

/**
 * Se audita cada movimiento, también el que solo reordena dentro de una
 * columna: la regla del panel es que toda acción que cambia datos deja rastro.
 */
export async function moverTarea(
  id: string,
  columna: string,
  indice: number,
): Promise<Resultado> {
  return ejecutarConAuditoria(
    OPERAN,
    "tarea.mover",
    `${id} → ${columna}`,
    async () => {
      await tareas.moverTarea(id, columna, indice);
    },
    [RUTA_TABLERO, rutaTarea(id)],
  );
}

export async function actualizarTarea(
  id: string,
  datos: { titulo: string; descripcion: string; asignadoA: string | null },
): Promise<Resultado> {
  return ejecutarConAuditoria(
    OPERAN,
    "tarea.editar",
    id,
    async () => {
      await tareas.actualizarTarea(id, datos);
    },
    [RUTA_TABLERO, rutaTarea(id)],
  );
}

export async function eliminarTarea(id: string): Promise<Resultado> {
  return ejecutarConAuditoria(
    OPERAN,
    "tarea.eliminar",
    id,
    async () => {
      await tareas.eliminarTarea(id);
    },
    [RUTA_TABLERO],
  );
}

export async function agregarComentario(
  id: string,
  contenido: string,
): Promise<Resultado> {
  return ejecutarConAuditoria(
    OPERAN,
    "tarea.comentar",
    id,
    async (sesion) => {
      await tareas.agregarComentario(id, sesion.email, contenido);
    },
    [RUTA_TABLERO, rutaTarea(id)],
  );
}

export async function eliminarComentario(
  comentarioId: string,
  tareaId: string,
): Promise<Resultado> {
  const r = await ejecutarConAuditoriaDatos(
    OPERAN,
    "tarea.comentario_eliminar",
    null,
    async (sesion) => {
      const cardId = await tareas.eliminarComentario(comentarioId, {
        email: sesion.email,
        esAdmin: sesion.rol === "admin",
      });
      // El objetivo es la tarea real del comentario, no la que diga el navegador.
      return { datos: undefined, objetivo: cardId };
    },
    [RUTA_TABLERO, rutaTarea(tareaId)],
  );
  return r.ok ? { ok: true } : r;
}

/**
 * Paso 1 de un adjunto: el servidor firma el permiso y el navegador sube
 * directo al bucket, sin pasar por el servidor de la app. Firmar no cambia
 * nada, así que no se audita; lo que queda registrado es la confirmación.
 */
export async function pedirPermisoAdjunto(
  tareaId: string,
  tipo: string,
  tamano: number,
): Promise<ResultadoDatos<{ url: string; clave: string }>> {
  await requerirAdmin(OPERAN);

  try {
    if (!almacenamientoHabilitado) {
      return {
        ok: false,
        error: "Las imágenes todavía no están configuradas en este entorno.",
      };
    }

    const id = z.string().uuid("Esa tarea no existe.").parse(tareaId);
    await tareas.comprobarCupoDeAdjuntos(id);

    const datos = await firmarSubidaDeAdjunto(
      id,
      z.string().parse(tipo),
      z.number().int().positive().parse(tamano),
    );
    return { ok: true, datos };
  } catch (e) {
    return {
      ok: false,
      error:
        e instanceof z.ZodError
          ? "Datos inválidos."
          : e instanceof Error
            ? e.message
            : "No pudimos preparar la subida.",
    };
  }
}

/** Paso 2: la imagen ya está en el bucket; se registra en la tarea. */
export async function confirmarAdjunto(
  tareaId: string,
  archivo: { clave: string; nombre: string; tipo: string; tamano: number },
): Promise<Resultado> {
  return ejecutarConAuditoria(
    OPERAN,
    "tarea.adjuntar",
    tareaId,
    async (sesion) => {
      // La ruta la generó el servidor, pero vuelve desde el navegador: se
      // comprueba que sea de esta tarea y no la de otra.
      if (!claveEsDeTarea(archivo.clave, tareaId)) {
        throw new Error("Esa imagen no pertenece a esta tarea.");
      }
      await tareas.registrarAdjunto(tareaId, archivo, sesion.email);
    },
    [RUTA_TABLERO, rutaTarea(tareaId)],
  );
}

export async function quitarAdjunto(
  adjuntoId: string,
  tareaId: string,
): Promise<Resultado> {
  const r = await ejecutarConAuditoriaDatos(
    OPERAN,
    "tarea.adjunto_quitar",
    null,
    async () => {
      const cardId = await tareas.quitarAdjunto(adjuntoId);
      return { datos: undefined, objetivo: cardId };
    },
    [RUTA_TABLERO, rutaTarea(tareaId)],
  );
  return r.ok ? { ok: true } : r;
}
