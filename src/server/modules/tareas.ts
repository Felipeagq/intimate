import { and, asc, count, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/client";
import { adminUser } from "../db/schema-admin";
import {
  taskAttachments,
  taskCards,
  taskComments,
} from "../db/schema-tareas";
import { borrarFoto, urlDeDescarga, urlsDeFotos } from "./almacenamiento";
import {
  COLUMNAS_IDS,
  PRIORIDADES_IDS,
  colocar,
  type ColumnaId,
  esColumna,
  esPrioridad,
  type PrioridadId,
} from "@/lib/tablero";
import {
  MAX_ARCHIVO,
  MAX_IMAGEN,
  esTipoArchivo,
  esTipoImagen,
} from "@/lib/archivos";

/**
 * Tablero de tareas del equipo del panel.
 *
 * Es trabajo interno del equipo, no contenido de usuarios de la app. Aun así
 * la auditoría registra solo identificadores: quién movió o comentó qué
 * tarea, nunca el texto.
 */

export const LARGO = {
  titulo: 120,
  descripcion: 5000,
  comentario: 2000,
  nombreArchivo: 200,
} as const;

/** Tope por tarea entre imágenes y archivos, para que una tarjeta se lea. */
export const MAX_ADJUNTOS = 20;

function validar<T>(esquema: z.ZodType<T>, valor: unknown): T {
  const r = esquema.safeParse(valor);
  if (!r.success) throw new Error(r.error.issues[0]?.message ?? "Datos inválidos.");
  return r.data;
}

const idTarea = z.string().uuid("Esa tarea no existe.");

const esquemaTitulo = z
  .string()
  .trim()
  .min(1, "Escribe un título para la tarea.")
  .max(LARGO.titulo, `El título admite hasta ${LARGO.titulo} caracteres.`);

/* ---------------------------------------------------------------- lectura */

export type Tarjeta = {
  id: string;
  titulo: string;
  columna: ColumnaId;
  prioridad: PrioridadId;
  /** "AAAA-MM-DD" o null. */
  fechaLimite: string | null;
  asignado: { id: string; nombre: string } | null;
  comentarios: number;
  adjuntos: number;
};

export type Tablero = Record<ColumnaId, Tarjeta[]>;

function nombreVisible(nombre: string | null, email: string | null) {
  return nombre?.trim() || email || "Alguien del equipo";
}

export async function tableroDeTareas(): Promise<Tablero> {
  const filas = await db
    .select({
      id: taskCards.id,
      titulo: taskCards.titulo,
      columna: taskCards.columna,
      prioridad: taskCards.prioridad,
      fechaLimite: taskCards.fechaLimite,
      asignadoId: taskCards.asignadoA,
      asignadoNombre: adminUser.name,
      asignadoEmail: adminUser.email,
      comentarios: sql<number>`(select count(*)::int from ${taskComments} where ${taskComments.cardId} = ${taskCards.id})`,
      adjuntos: sql<number>`(select count(*)::int from ${taskAttachments} where ${taskAttachments.cardId} = ${taskCards.id})`,
    })
    .from(taskCards)
    .leftJoin(adminUser, eq(adminUser.id, taskCards.asignadoA))
    .orderBy(asc(taskCards.posicion), asc(taskCards.createdAt));

  const tablero = Object.fromEntries(
    COLUMNAS_IDS.map((c) => [c, [] as Tarjeta[]]),
  ) as Tablero;

  for (const f of filas) {
    // Una columna desconocida (un valor viejo, un cambio a mano) no debe
    // tirar el tablero: la tarjeta cae en la primera columna.
    const columna = esColumna(f.columna) ? f.columna : COLUMNAS_IDS[0];
    tablero[columna].push({
      id: f.id,
      titulo: f.titulo,
      columna,
      prioridad: esPrioridad(f.prioridad) ? f.prioridad : "media",
      fechaLimite: f.fechaLimite,
      asignado: f.asignadoId
        ? {
            id: f.asignadoId,
            nombre: nombreVisible(f.asignadoNombre, f.asignadoEmail),
          }
        : null,
      comentarios: f.comentarios,
      adjuntos: f.adjuntos,
    });
  }

  return tablero;
}

export type MiembroEquipo = { id: string; nombre: string };

export async function miembrosDelEquipo(): Promise<MiembroEquipo[]> {
  const filas = await db
    .select({ id: adminUser.id, nombre: adminUser.name, email: adminUser.email })
    .from(adminUser)
    .orderBy(asc(adminUser.name), asc(adminUser.email));

  return filas.map((f) => ({
    id: f.id,
    nombre: nombreVisible(f.nombre, f.email),
  }));
}

export type DetalleTarea = {
  id: string;
  titulo: string;
  descripcion: string;
  columna: ColumnaId;
  prioridad: PrioridadId;
  fechaLimite: string | null;
  enlaceDiseno: string | null;
  asignadoA: string | null;
  creadoPor: string;
  creada: Date;
  actualizada: Date;
  comentarios: {
    id: string;
    autor: string;
    autorNombre: string;
    contenido: string;
    creado: Date;
  }[];
  adjuntos: {
    id: string;
    nombre: string;
    tipo: string;
    tamano: number;
    /** Imagen: enlace para verla. Documento: enlace que fuerza la descarga. */
    url: string | null;
    subidoPor: string;
    creado: Date;
  }[];
};

export async function obtenerTarea(id: string): Promise<DetalleTarea | null> {
  // Un id que no es un uuid no puede existir; evita el error de Postgres.
  if (!idTarea.safeParse(id).success) return null;

  const [tarjeta] = await db.select().from(taskCards).where(eq(taskCards.id, id));
  if (!tarjeta) return null;

  const [comentarios, adjuntos] = await Promise.all([
    db
      .select({
        id: taskComments.id,
        autor: taskComments.autor,
        autorNombre: adminUser.name,
        contenido: taskComments.contenido,
        creado: taskComments.createdAt,
      })
      .from(taskComments)
      .leftJoin(adminUser, eq(adminUser.email, taskComments.autor))
      .where(eq(taskComments.cardId, id))
      .orderBy(asc(taskComments.createdAt)),
    db
      .select()
      .from(taskAttachments)
      .where(eq(taskAttachments.cardId, id))
      .orderBy(asc(taskAttachments.createdAt)),
  ]);

  // Las imágenes se ven en línea; los documentos solo se descargan.
  const urls = await Promise.all(
    adjuntos.map((a) =>
      esTipoImagen(a.tipo)
        ? urlsDeFotos([a.clave]).then(([u]) => u)
        : urlDeDescarga(a.clave, a.nombre),
    ),
  );

  return {
    id: tarjeta.id,
    titulo: tarjeta.titulo,
    descripcion: tarjeta.descripcion,
    columna: esColumna(tarjeta.columna) ? tarjeta.columna : COLUMNAS_IDS[0],
    prioridad: esPrioridad(tarjeta.prioridad) ? tarjeta.prioridad : "media",
    fechaLimite: tarjeta.fechaLimite,
    enlaceDiseno: tarjeta.enlaceDiseno,
    asignadoA: tarjeta.asignadoA,
    creadoPor: tarjeta.creadoPor,
    creada: tarjeta.createdAt,
    actualizada: tarjeta.updatedAt,
    comentarios: comentarios.map((c) => ({
      id: c.id,
      autor: c.autor,
      autorNombre: nombreVisible(c.autorNombre, c.autor),
      contenido: c.contenido,
      creado: c.creado,
    })),
    adjuntos: adjuntos.map((a, i) => ({
      id: a.id,
      nombre: a.nombre,
      tipo: a.tipo,
      tamano: a.tamano,
      url: urls[i],
      subidoPor: a.subidoPor,
      creado: a.createdAt,
    })),
  };
}

/* ------------------------------------------------------------- escritura */

async function existeTarea(id: string) {
  const [fila] = await db
    .select({ id: taskCards.id })
    .from(taskCards)
    .where(eq(taskCards.id, id));
  if (!fila) throw new Error("Esa tarea ya no existe.");
}

async function validarAsignado(asignadoA: string | null) {
  if (!asignadoA) return null;
  const [fila] = await db
    .select({ id: adminUser.id })
    .from(adminUser)
    .where(eq(adminUser.id, asignadoA));
  if (!fila) throw new Error("Esa persona ya no está en el equipo.");
  return fila.id;
}

export async function crearTarea(
  entrada: { titulo: string; columna: string },
  creadoPor: string,
) {
  const titulo = validar(esquemaTitulo, entrada.titulo);
  const columna = validar(z.enum(COLUMNAS_IDS), entrada.columna);

  // Al final de su columna.
  const [{ siguiente }] = await db
    .select({
      siguiente: sql<number>`coalesce(max(${taskCards.posicion}) + 1, 0)::int`,
    })
    .from(taskCards)
    .where(eq(taskCards.columna, columna));

  const [fila] = await db
    .insert(taskCards)
    .values({ titulo, columna, posicion: siguiente, creadoPor })
    .returning({ id: taskCards.id });

  return fila.id;
}

const esquemaFecha = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Esa fecha no es válida.")
  // 2026-02-31 cumple el formato pero no existe: JavaScript la corre a marzo.
  .refine(
    (v) => new Date(`${v}T00:00:00Z`).toISOString().startsWith(v),
    "Esa fecha no existe.",
  );

// Solo http o https: un enlace `javascript:` no debe poder guardarse.
const esquemaEnlace = z
  .string()
  .trim()
  .max(500, "El enlace admite hasta 500 caracteres.")
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  }, "El enlace debe empezar por http:// o https://");

const esquemaEdicion = z.object({
  titulo: esquemaTitulo,
  descripcion: z
    .string()
    .trim()
    .max(LARGO.descripcion, `La descripción admite hasta ${LARGO.descripcion} caracteres.`),
  asignadoA: z.string().min(1).nullable(),
  prioridad: z.enum(PRIORIDADES_IDS, "Elige una prioridad válida."),
  fechaLimite: esquemaFecha.nullable(),
  enlaceDiseno: esquemaEnlace.nullable(),
});

export async function actualizarTarea(
  id: string,
  entrada: {
    titulo: string;
    descripcion: string;
    asignadoA: string | null;
    prioridad: string;
    fechaLimite: string | null;
    enlaceDiseno: string | null;
  },
) {
  const tareaId = validar(idTarea, id);
  const datos = validar(esquemaEdicion, entrada);
  const asignadoA = await validarAsignado(datos.asignadoA);

  const filas = await db
    .update(taskCards)
    .set({
      titulo: datos.titulo,
      descripcion: datos.descripcion,
      asignadoA,
      prioridad: datos.prioridad,
      fechaLimite: datos.fechaLimite,
      enlaceDiseno: datos.enlaceDiseno,
      updatedAt: new Date(),
    })
    .where(eq(taskCards.id, tareaId))
    .returning({ id: taskCards.id });

  if (filas.length === 0) throw new Error("Esa tarea ya no existe.");
}

/**
 * Mueve una tarea a una columna y posición. `indice` cuenta sobre las demás
 * tarjetas de la columna de destino (ver `colocar`).
 *
 * En una transacción: dos personas moviendo a la vez no dejan posiciones a
 * medias. La columna de origen no se renumera; los huecos no importan porque
 * solo cuenta el orden.
 */
export async function moverTarea(id: string, columna: string, indice: number) {
  const tareaId = validar(idTarea, id);
  const destino = validar(z.enum(COLUMNAS_IDS), columna);
  const lugar = validar(z.number().int(), indice);

  await db.transaction(async (tx) => {
    const otras = await tx
      .select({ id: taskCards.id, posicion: taskCards.posicion })
      .from(taskCards)
      .where(and(eq(taskCards.columna, destino), ne(taskCards.id, tareaId)))
      .orderBy(asc(taskCards.posicion), asc(taskCards.createdAt));

    const orden = colocar(
      otras.map((o) => o.id),
      tareaId,
      lugar,
    );
    const actuales = new Map(otras.map((o) => [o.id, o.posicion]));

    for (const [posicion, tarjetaId] of orden.entries()) {
      if (tarjetaId === tareaId) {
        const filas = await tx
          .update(taskCards)
          .set({ columna: destino, posicion, updatedAt: new Date() })
          .where(eq(taskCards.id, tareaId))
          .returning({ id: taskCards.id });
        if (filas.length === 0) throw new Error("Esa tarea ya no existe.");
      } else if (actuales.get(tarjetaId) !== posicion) {
        await tx
          .update(taskCards)
          .set({ posicion })
          .where(eq(taskCards.id, tarjetaId));
      }
    }
  });
}

/**
 * Borra la tarea y, con ella, sus comentarios y adjuntos (en cascada).
 * Los archivos del bucket se borran después de confirmar el borrado en la
 * base: si fallara a medias, es preferible un archivo huérfano a una tarea
 * con imágenes rotas.
 */
export async function eliminarTarea(id: string) {
  const tareaId = validar(idTarea, id);

  const adjuntos = await db
    .select({ clave: taskAttachments.clave })
    .from(taskAttachments)
    .where(eq(taskAttachments.cardId, tareaId));

  const filas = await db
    .delete(taskCards)
    .where(eq(taskCards.id, tareaId))
    .returning({ id: taskCards.id });
  if (filas.length === 0) throw new Error("Esa tarea ya no existe.");

  await Promise.all(adjuntos.map((a) => borrarFoto(a.clave)));
}

/* ----------------------------------------------------------- comentarios */

export async function agregarComentario(
  id: string,
  autor: string,
  contenido: string,
) {
  const tareaId = validar(idTarea, id);
  const texto = validar(
    z
      .string()
      .trim()
      .min(1, "Escribe algo para comentar.")
      .max(LARGO.comentario, `El comentario admite hasta ${LARGO.comentario} caracteres.`),
    contenido,
  );
  await existeTarea(tareaId);

  const [fila] = await db
    .insert(taskComments)
    .values({ cardId: tareaId, autor, contenido: texto })
    .returning({ id: taskComments.id });
  return fila.id;
}

/**
 * Borra un comentario. Cada quien borra los suyos; un admin puede borrar
 * cualquiera. Devuelve el id de la tarea, para refrescar su página.
 */
export async function eliminarComentario(
  comentarioId: string,
  actor: { email: string; esAdmin: boolean },
) {
  const id = validar(z.string().uuid("Ese comentario no existe."), comentarioId);

  const [fila] = await db
    .select({ autor: taskComments.autor, cardId: taskComments.cardId })
    .from(taskComments)
    .where(eq(taskComments.id, id));
  if (!fila) throw new Error("Ese comentario ya no existe.");

  if (fila.autor !== actor.email && !actor.esAdmin) {
    throw new Error("Solo puedes borrar tus propios comentarios.");
  }

  await db.delete(taskComments).where(eq(taskComments.id, id));
  return fila.cardId;
}

/* ------------------------------------------------------------- adjuntos */

/** ¿Cabe otra imagen en la tarea? Se pregunta antes de firmar la subida. */
export async function comprobarCupoDeAdjuntos(id: string) {
  const tareaId = validar(idTarea, id);
  await existeTarea(tareaId);

  const [{ n }] = await db
    .select({ n: count() })
    .from(taskAttachments)
    .where(eq(taskAttachments.cardId, tareaId));

  if (n >= MAX_ADJUNTOS) {
    throw new Error(`Una tarea admite hasta ${MAX_ADJUNTOS} archivos entre imágenes y documentos.`);
  }
}

export async function registrarAdjunto(
  id: string,
  archivo: { clave: string; nombre: string; tipo: string; tamano: number },
  subidoPor: string,
) {
  const tareaId = validar(idTarea, id);
  const datos = validar(
    z.object({
      clave: z.string().min(1),
      nombre: z.string().trim().min(1).max(LARGO.nombreArchivo),
      tipo: z.string().min(1),
      tamano: z.number().int().positive(),
    }),
    archivo,
  );

  // El navegador ya filtró, pero lo que llega aquí no es de fiar.
  const esImagen = esTipoImagen(datos.tipo);
  if (!esImagen && !esTipoArchivo(datos.tipo)) {
    throw new Error("Ese tipo de archivo no se admite.");
  }
  if (datos.tamano > (esImagen ? MAX_IMAGEN : MAX_ARCHIVO)) {
    throw new Error("El archivo supera el tamaño permitido.");
  }
  await comprobarCupoDeAdjuntos(tareaId);

  const [fila] = await db
    .insert(taskAttachments)
    .values({ cardId: tareaId, ...datos, subidoPor })
    .returning({ id: taskAttachments.id });
  return fila.id;
}

/** Quita un adjunto de la base y del bucket. Devuelve el id de su tarea. */
export async function quitarAdjunto(adjuntoId: string) {
  const id = validar(z.string().uuid("Esa imagen no existe."), adjuntoId);

  const [fila] = await db
    .delete(taskAttachments)
    .where(eq(taskAttachments.id, id))
    .returning({ clave: taskAttachments.clave, cardId: taskAttachments.cardId });
  if (!fila) throw new Error("Esa imagen ya no existe.");

  await borrarFoto(fila.clave);
  return fila.cardId;
}
