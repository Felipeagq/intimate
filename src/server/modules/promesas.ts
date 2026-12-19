import { and, asc, desc, eq, isNull, ne, or, sql } from "drizzle-orm";
import { db } from "../db/client";
import { couples, promises } from "../db/schema-app";
import { fechaLocal } from "./fecha";
import { obtenerPareja } from "./pareja";

export async function listarPromesas(userId: string) {
  return db
    .select()
    .from(promises)
    .where(eq(promises.autorId, userId))
    .orderBy(desc(promises.createdAt));
}

/**
 * Las promesas que la pareja activa compartió con la persona.
 *
 * Es la única vía por la que alguien lee una promesa ajena, así que la regla
 * vive aquí, en una sola consulta, y exige todo a la vez: que quien consulta
 * sea miembro de una pareja activa, que la promesa esté marcada con el id de
 * esa pareja y que su autora o autor sea la otra persona. Si se desvinculan,
 * la pareja deja de ser activa y nada se ve; si alguien se vincula con otra
 * persona, el id de la pareja nueva no coincide con el de lo compartido antes.
 */
export async function listarPromesasDeLaPareja(userId: string) {
  return db
    .select({
      id: promises.id,
      cita: promises.cita,
      texto: promises.texto,
      contexto: promises.contexto,
      etiquetas: promises.etiquetas,
      cumplida: promises.cumplida,
      cumplidaEn: promises.cumplidaEn,
      testimonio: promises.testimonio,
      createdAt: promises.createdAt,
    })
    .from(promises)
    .innerJoin(couples, eq(couples.id, promises.coupleId))
    .where(
      and(
        eq(couples.estado, "activa"),
        or(eq(couples.miembroA, userId), eq(couples.miembroB, userId)),
        ne(promises.autorId, userId),
        or(
          eq(promises.autorId, couples.miembroA),
          eq(promises.autorId, couples.miembroB),
        ),
      ),
    )
    .orderBy(desc(promises.createdAt));
}

/**
 * Compartir o dejar de compartir una promesa propia con la pareja activa.
 *
 * La pareja se averigua en el servidor, nunca se recibe del cliente, y el
 * filtro por autor es la autorización: nadie cambia promesas ajenas.
 */
export async function compartirPromesa(
  userId: string,
  promesaId: string,
  compartir: boolean,
) {
  let coupleId: string | null = null;

  if (compartir) {
    const pareja = await obtenerPareja(userId, "UTC");
    if (!pareja) throw new Error("Todavía no estás vinculado a una pareja.");
    coupleId = pareja.coupleId;
  }

  const [fila] = await db
    .update(promises)
    .set({ coupleId, updatedAt: new Date() })
    .where(and(eq(promises.id, promesaId), eq(promises.autorId, userId)))
    .returning({ id: promises.id, coupleId: promises.coupleId });

  if (!fila) throw new Error("No encontramos esa promesa.");
  return fila;
}

export async function crearPromesa(
  userId: string,
  datos: {
    cita: string;
    texto: string;
    contexto?: string;
    etiquetas?: string[];
  },
) {
  const [fila] = await db
    .insert(promises)
    .values({
      autorId: userId,
      cita: datos.cita,
      texto: datos.texto,
      contexto: datos.contexto ?? null,
      etiquetas: datos.etiquetas ?? [],
    })
    .returning();
  return fila;
}

export async function marcarCumplida(
  userId: string,
  promesaId: string,
  testimonio?: string,
) {
  const [fila] = await db
    .update(promises)
    .set({
      cumplida: true,
      cumplidaEn: new Date(),
      testimonio: testimonio ?? null,
      updatedAt: new Date(),
    })
    .where(and(eq(promises.id, promesaId), eq(promises.autorId, userId)))
    .returning();

  if (!fila) throw new Error("No encontramos esa promesa.");
  return fila;
}

/**
 * Promesa del día.
 *
 * No se repite hasta recorrer todo el banco: se elige entre las que nunca
 * se han mostrado y, cuando se acaban, se reinicia el ciclo. Si ya se
 * eligió una hoy, devuelve esa misma.
 */
export async function promesaDelDia(userId: string, zona: string) {
  const hoy = fechaLocal(zona);

  const yaElegida = await db.query.promises.findFirst({
    where: and(eq(promises.autorId, userId), eq(promises.mostradaEn, hoy)),
  });
  if (yaElegida) return yaElegida;

  const pendiente = await db.query.promises.findFirst({
    where: and(
      eq(promises.autorId, userId),
      or(isNull(promises.mostradaEn), sql`${promises.mostradaEn} < ${hoy}`),
    ),
    orderBy: [asc(promises.mostradaEn), asc(promises.createdAt)],
  });

  if (!pendiente) return null;

  await db
    .update(promises)
    .set({ mostradaEn: hoy })
    .where(eq(promises.id, pendiente.id));

  return { ...pendiente, mostradaEn: hoy };
}

export async function contarPromesas(userId: string) {
  const [fila] = await db
    .select({
      total: sql<number>`count(*)::int`,
      cumplidas: sql<number>`count(*) filter (where ${promises.cumplida})::int`,
    })
    .from(promises)
    .where(eq(promises.autorId, userId));

  return { total: fila?.total ?? 0, cumplidas: fila?.cumplidas ?? 0 };
}
