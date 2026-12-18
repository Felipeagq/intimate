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
import { esTipoImagen, formatearTamano } from "@/lib/archivos";
import { formatDate } from "@/lib/utils";
import type { ColumnaId, PrioridadId } from "@/lib/tablero";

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

/** Lo que el modal necesita de una tarea, ya listo para mostrar. */
export type DetalleTareaVista = {
  id: string;
  titulo: string;
  descripcion: string;
  columna: ColumnaId;
  prioridad: PrioridadId;
  asignadoA: string | null;
  fechaLimite: string | null;
  enlaceDiseno: string | null;
  creadoPor: string;
  creada: string;
  comentarios: {
    id: string;
    autor: string;
    autorNombre: string;
    contenido: string;
    fecha: string;
  }[];
  imagenes: { id: string; nombre: string; url: string | null; detalle: string }[];
  archivos: {
    id: string;
    nombre: string;
    url: string | null;
    tamano: string;
    detalle: string;
  }[];
};

const FECHA_HORA = {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
} as const;

/**
 * Carga una tarea para abrirla en el modal. Verla está abierto a los tres
 * roles, como el tablero. Devuelve null si ya no existe. Las fechas se dan ya
 * formateadas: así el navegador no tiene que adivinar la zona del servidor.
 */
export async function obtenerDetalleTarea(
  id: string,
): Promise<ResultadoDatos<DetalleTareaVista | null>> {
  await requerirAdmin();

  try {
    const t = await tareas.obtenerTarea(id);
    if (!t) return { ok: true, datos: null };

    const detalleDe = (a: { subidoPor: string; creado: Date }) =>
      `${a.subidoPor} · ${formatDate(a.creado, { day: "numeric", month: "short" })}`;

    return {
      ok: true,
      datos: {
        id: t.id,
        titulo: t.titulo,
        descripcion: t.descripcion,
        columna: t.columna,
        prioridad: t.prioridad,
        asignadoA: t.asignadoA,
        fechaLimite: t.fechaLimite,
        enlaceDiseno: t.enlaceDiseno,
        creadoPor: t.creadoPor,
        creada: formatDate(t.creada, FECHA_HORA),
        comentarios: t.comentarios.map((c) => ({
          id: c.id,
          autor: c.autor,
          autorNombre: c.autorNombre,
          contenido: c.contenido,
          fecha: formatDate(c.creado, FECHA_HORA),
        })),
        imagenes: t.adjuntos
          .filter((a) => esTipoImagen(a.tipo))
          .map((a) => ({
            id: a.id,
            nombre: a.nombre,
            url: a.url,
            detalle: detalleDe(a),
          })),
        archivos: t.adjuntos
          .filter((a) => !esTipoImagen(a.tipo))
          .map((a) => ({
            id: a.id,
            nombre: a.nombre,
            url: a.url,
            tamano: formatearTamano(a.tamano),
            detalle: detalleDe(a),
          })),
      },
    };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "No pudimos abrir la tarea.",
    };
  }
}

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
  datos: {
    titulo: string;
    descripcion: string;
    asignadoA: string | null;
    prioridad: string;
    fechaLimite: string | null;
    enlaceDiseno: string | null;
  },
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
