import { eq, sql } from "drizzle-orm";
import { db } from "../db/client";
import { user } from "../db/schema";
import {
  affirmations,
  checkinResponses,
  coupleAgreements,
  coupleInvites,
  couples,
  devotionals,
  prayerLogs,
  promises,
} from "../db/schema-app";
import {
  calcularRacha,
  diferenciaEnDias,
  fechaLocal,
  sumarDias,
} from "./fecha";

/**
 * Estadísticas del dashboard del panel.
 *
 * Todo es agregado: conteos y fechas, nunca contenido que escribió alguien.
 * Las consultas van por lotes (una por métrica, no una por pareja o por
 * semana): con cientos de parejas, hacerlas una a una tardaba segundos y
 * cada viaje a la base era un punto donde la conexión podía caerse.
 *
 * DEFINICIÓN ÚNICA de "día activo de una pareja": los dos miembros
 * registraron oración ese día (`prayer_logs`). Es la misma que usa la app
 * para la racha compartida (`rachaDePareja`). Si esa definición cambia —por
 * ejemplo, para que cuente el devocional de pareja completado— se cambia en
 * `diasConjuntos` y `serieDiaria`, y todo el panel la sigue.
 */

// ------------------------------------------------------------ Zona del panel

/**
 * "Hoy" para el panel. Las fechas de oración ya vienen en la zona de cada
 * persona (`fecha_local`); lo único que decide el panel es dónde corta el día
 * de hoy. Con UTC, a partir de las 7 p. m. en Colombia el panel ya estaría en
 * "mañana" y la actividad de esa tarde aparecería como de ayer. Se usa la zona
 * por defecto de la app, que es donde está casi toda la gente.
 */
export const ZONA_PANEL = "America/Bogota";

export function hoyDelPanel(): string {
  return fechaLocal(ZONA_PANEL);
}

// ------------------------------------------------------------------ Rangos

export const RANGOS = [7, 30, 90] as const;
export type Rango = (typeof RANGOS)[number];

export function esRango(n: number): n is Rango {
  return (RANGOS as readonly number[]).includes(n);
}

// -------------------------------------------------- Actividad de una pareja

export type Actividad = "al_dia" | "en_riesgo" | "inactiva";

export const ETIQUETA_ACTIVIDAD: Record<Actividad, string> = {
  al_dia: "Al día",
  en_riesgo: "En riesgo",
  inactiva: "Sin actividad",
};

/**
 * Según el último día en que los dos estuvieron activos:
 *  - al día: hoy o ayer (la racha sigue viva),
 *  - en riesgo: entre 2 y 6 días sin coincidir,
 *  - sin actividad: 7 días o más, o nunca coincidieron.
 */
export function actividadDePareja(
  ultimoDia: string | null,
  hoy: string,
): Actividad {
  if (!ultimoDia) return "inactiva";
  const dias = diferenciaEnDias(ultimoDia, hoy);
  if (dias <= 1) return "al_dia";
  if (dias < 7) return "en_riesgo";
  return "inactiva";
}

/** Escapa `%`, `_` y `\` para usar un texto del usuario dentro de un LIKE. */
export function escaparLike(texto: string): string {
  return texto.replace(/[\\%_]/g, (c) => `\\${c}`);
}

// ------------------------------------------------- Días en que coincidieron

type FilaDia = { pareja_id: string; fecha: string };

/** Agrupa filas (pareja, fecha) en fechas por pareja. Pura, para poder probarla. */
export function agruparDias(filas: FilaDia[]): Map<string, string[]> {
  const mapa = new Map<string, string[]>();
  for (const f of filas) {
    const lista = mapa.get(f.pareja_id);
    if (lista) lista.push(f.fecha);
    else mapa.set(f.pareja_id, [f.fecha]);
  }
  return mapa;
}

/**
 * Los días en que los dos miembros de cada pareja registraron oración.
 * Con `ids` solo se calculan esas parejas (una página de una lista);
 * sin `ids`, las activas.
 *
 * En una pareja archivada no cuentan los días posteriores a su archivado: las
 * mismas dos personas pueden haberse vinculado de nuevo, y esos días son de la
 * pareja nueva. En la activa cuenta todo el historial, igual que su racha en la app.
 */
export async function diasConjuntos(
  opciones: { ids?: string[] } = {},
): Promise<Map<string, string[]>> {
  const { ids } = opciones;
  if (ids && ids.length === 0) return new Map();

  const filtro = ids
    ? sql`c.id in (${sql.join(
        ids.map((id) => sql`${id}::uuid`),
        sql`, `,
      )})`
    : sql`c.estado = 'activa'`;

  const { rows } = await db.execute<FilaDia>(sql`
    select c.id as pareja_id, p.fecha_local::text as fecha
    from ${couples} c
    join ${prayerLogs} p on p.user_id in (c.miembro_a, c.miembro_b)
    where ${filtro}
      and (c.estado = 'activa' or c.archivada_en is null or p.fecha_local <= c.archivada_en::date)
    group by c.id, p.fecha_local
    having count(distinct p.user_id) = 2
  `);

  return agruparDias(rows);
}

export type ResumenRacha = {
  racha: number;
  ultimoDia: string | null;
  diasJuntos: number;
  actividad: Actividad;
};

/** Racha, último día juntos y estado de actividad, a partir de sus fechas. */
export function resumirRacha(fechas: string[] | undefined, hoy: string): ResumenRacha {
  const dias = fechas ?? [];
  const ultimoDia = dias.length > 0 ? dias.reduce((m, f) => (f > m ? f : m)) : null;
  return {
    racha: calcularRacha(dias, hoy).actual,
    ultimoDia,
    diasJuntos: new Set(dias).size,
    actividad: actividadDePareja(ultimoDia, hoy),
  };
}

// ------------------------------------------------------- Panorama de parejas

export type BucketRacha = {
  bucket: "0" | "1-3" | "4-7" | "8-14" | "15-30" | "30+";
  parejas: number;
};

const BUCKETS_RACHA: BucketRacha["bucket"][] = ["0", "1-3", "4-7", "8-14", "15-30", "30+"];

export function bucketDeRacha(dias: number): BucketRacha["bucket"] {
  if (dias === 0) return "0";
  if (dias <= 3) return "1-3";
  if (dias <= 7) return "4-7";
  if (dias <= 14) return "8-14";
  if (dias <= 30) return "15-30";
  return "30+";
}

export type PanoramaParejas = {
  activas: number;
  archivadas: number;
  actividad: Record<Actividad, number>;
  /** Mediana de la racha actual entre las parejas activas. */
  rachaMediana: number;
  /** La racha actual más larga. */
  rachaMaxima: number;
  rachas: BucketRacha[];
};

/**
 * Cuántas parejas hay en cada tramo de racha y en cada estado de actividad,
 * calculado de una vez.
 *
 * Es una distribución y no un promedio a propósito: el documento marca como
 * riesgo que las rachas generen culpa y abandono, y un promedio esconde el
 * patrón peligroso de muchas parejas atascadas en "día 1, se rompe, día 1".
 */
export async function panoramaDeParejas(
  hoy = hoyDelPanel(),
): Promise<PanoramaParejas> {
  const [filas, dias, [totales]] = await Promise.all([
    db.select({ id: couples.id }).from(couples).where(eq(couples.estado, "activa")),
    diasConjuntos(),
    db
      .select({ archivadas: sql<number>`count(*) filter (where ${couples.estado} = 'archivada')::int` })
      .from(couples),
  ]);

  const conteo = new Map(BUCKETS_RACHA.map((b) => [b, 0]));
  const actividad: Record<Actividad, number> = { al_dia: 0, en_riesgo: 0, inactiva: 0 };
  const rachasActuales: number[] = [];

  for (const { id } of filas) {
    const r = resumirRacha(dias.get(id), hoy);
    conteo.set(bucketDeRacha(r.racha), (conteo.get(bucketDeRacha(r.racha)) ?? 0) + 1);
    actividad[r.actividad] += 1;
    rachasActuales.push(r.racha);
  }

  const ordenadas = [...rachasActuales].sort((a, b) => a - b);
  const medio = Math.floor(ordenadas.length / 2);
  const mediana =
    ordenadas.length === 0
      ? 0
      : ordenadas.length % 2 === 1
        ? ordenadas[medio]
        : Math.round((ordenadas[medio - 1] + ordenadas[medio]) / 2);

  return {
    activas: filas.length,
    archivadas: totales?.archivadas ?? 0,
    actividad,
    rachaMediana: mediana,
    rachaMaxima: ordenadas.at(-1) ?? 0,
    rachas: BUCKETS_RACHA.map((bucket) => ({ bucket, parejas: conteo.get(bucket) ?? 0 })),
  };
}

// --------------------------------------------------------- Serie por día

export type PuntoDiario = {
  fecha: string;
  /** Parejas en que los dos registraron oración ese día. */
  parejasAmbos: number;
  /** Parejas en que solo uno lo hizo: la mitad del ritual. */
  parejasUno: number;
  usuariosActivos: number;
  devocionales: number;
  devocionalesCompletados: number;
  registros: number;
  parejasNuevas: number;
};

/** Lista de fechas consecutivas, ambas incluidas. Pura. */
export function rangoDeFechas(desde: string, hasta: string): string[] {
  const fechas: string[] = [];
  for (let f = desde; f <= hasta; f = sumarDias(f, 1)) fechas.push(f);
  return fechas;
}

type FilasPorFecha<T> = Map<string, T>;

function porFecha<T extends { fecha: string }>(filas: T[]): FilasPorFecha<T> {
  return new Map(filas.map((f) => [f.fecha, f]));
}

/**
 * Un punto por día de los últimos `dias` días (hoy incluido), con ceros en los
 * días sin actividad: un día sin nadie es un dato, no un hueco.
 */
export async function serieDiaria(
  dias: number,
  hoy = hoyDelPanel(),
): Promise<PuntoDiario[]> {
  const desde = sumarDias(hoy, -(dias - 1));

  const [parejas, activos, devos, altas, vinculos] = await Promise.all([
    db
      .execute<{ fecha: string; ambos: number; uno: number }>(sql`
        select d.fecha::text as fecha,
               count(*) filter (where d.n = 2)::int as ambos,
               count(*) filter (where d.n = 1)::int as uno
        from (
          select c.id, p.fecha_local as fecha, count(distinct p.user_id) as n
          from ${couples} c
          join ${prayerLogs} p on p.user_id = c.miembro_a or p.user_id = c.miembro_b
          where c.estado = 'activa' and p.fecha_local between ${desde} and ${hoy}
          group by c.id, p.fecha_local
        ) d
        group by d.fecha
      `)
      .then((r) => r.rows),
    db
      .execute<{ fecha: string; n: number }>(sql`
        select fecha_local::text as fecha, count(*)::int as n
        from ${prayerLogs}
        where fecha_local between ${desde} and ${hoy}
        group by fecha_local
      `)
      .then((r) => r.rows),
    db
      .execute<{ fecha: string; total: number; completados: number }>(sql`
        select fecha_local::text as fecha,
               count(*)::int as total,
               count(*) filter (where completado)::int as completados
        from ${devotionals}
        where scope = 'pareja' and fecha_local between ${desde} and ${hoy}
        group by fecha_local
      `)
      .then((r) => r.rows),
    db
      .execute<{ fecha: string; n: number }>(sql`
        select (created_at at time zone 'UTC' at time zone ${ZONA_PANEL})::date::text as fecha, count(*)::int as n
        from ${user}
        where created_at >= ${desde}::date
        group by 1
      `)
      .then((r) => r.rows),
    db
      .execute<{ fecha: string; n: number }>(sql`
        select (vinculada_en at time zone 'UTC' at time zone ${ZONA_PANEL})::date::text as fecha, count(*)::int as n
        from ${couples}
        where vinculada_en >= ${desde}::date
        group by 1
      `)
      .then((r) => r.rows),
  ]);

  const mP = porFecha(parejas);
  const mA = porFecha(activos);
  const mD = porFecha(devos);
  const mR = porFecha(altas);
  const mV = porFecha(vinculos);

  return rangoDeFechas(desde, hoy).map((fecha) => ({
    fecha,
    parejasAmbos: mP.get(fecha)?.ambos ?? 0,
    parejasUno: mP.get(fecha)?.uno ?? 0,
    usuariosActivos: mA.get(fecha)?.n ?? 0,
    devocionales: mD.get(fecha)?.total ?? 0,
    devocionalesCompletados: mD.get(fecha)?.completados ?? 0,
    registros: mR.get(fecha)?.n ?? 0,
    parejasNuevas: mV.get(fecha)?.n ?? 0,
  }));
}

// ----------------------------------------------------------- Indicadores

export type Cambio = { valor: number; anterior: number | null; delta: number | null };

/** Variación porcentual contra el periodo anterior; null si no hay con qué comparar. */
export function variacion(actual: number, anterior: number): number | null {
  if (anterior === 0) return null;
  return Math.round(((actual - anterior) / anterior) * 1000) / 10;
}

function cambio(actual: number, anterior: number | null): Cambio {
  return {
    valor: actual,
    anterior,
    delta: anterior === null ? null : variacion(actual, anterior),
  };
}

const suma = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export type Indicadores = {
  rango: Rango;
  hoy: string;
  /** Parejas en que los dos registraron oración hoy, contra ayer. */
  parejasActivasHoy: Cambio;
  /** Media diaria de parejas activas en el rango, contra el rango anterior. */
  parejasActivasMedia: Cambio;
  /** La definición semanal: cada uno oró al menos un día de la semana. */
  parejasActivasSemana: Cambio;
  usuariosTotal: number;
  usuariosNuevos: Cambio;
  usuariosActivos7: Cambio;
  parejasVinculadas: number;
  parejasNuevas: Cambio;
  devocionales: Cambio;
  devocionalesCompletados: number;
  aceptacionInvitaciones: number;
  invitacionesEnviadas: number;
};

/**
 * Los indicadores del dashboard. `serie` debe cubrir 2 × rango días: la
 * primera mitad es el periodo anterior contra el que se compara.
 */
export async function indicadores(
  rango: Rango,
  serie: PuntoDiario[],
  hoy = hoyDelPanel(),
): Promise<Indicadores> {
  const actual = serie.slice(-rango);
  const previa = serie.slice(-2 * rango, -rango);
  const hayPrevia = previa.length === rango;

  const hace7 = sumarDias(hoy, -7);
  const hace14 = sumarDias(hoy, -14);

  const [[totales], [semana], [inv]] = await Promise.all([
    db
      .select({ usuarios: sql<number>`count(*)::int` })
      .from(user),
    db
      .execute<{
        usuarios_7: number;
        usuarios_previa: number;
        parejas_7: number;
        parejas_previa: number;
      }>(sql`
        select
          (select count(distinct user_id)::int from ${prayerLogs} where fecha_local >= ${hace7}) as usuarios_7,
          (select count(distinct user_id)::int from ${prayerLogs} where fecha_local >= ${hace14} and fecha_local < ${hace7}) as usuarios_previa,
          (select count(*)::int from ${couples} c
            where c.estado = 'activa'
              and exists (select 1 from ${prayerLogs} p where p.user_id = c.miembro_a and p.fecha_local >= ${hace7})
              and exists (select 1 from ${prayerLogs} p where p.user_id = c.miembro_b and p.fecha_local >= ${hace7})) as parejas_7,
          (select count(*)::int from ${couples} c
            where c.estado = 'activa'
              and exists (select 1 from ${prayerLogs} p where p.user_id = c.miembro_a and p.fecha_local >= ${hace14} and p.fecha_local < ${hace7})
              and exists (select 1 from ${prayerLogs} p where p.user_id = c.miembro_b and p.fecha_local >= ${hace14} and p.fecha_local < ${hace7})) as parejas_previa
      `)
      .then((r) => r.rows),
    db
      .select({
        enviadas: sql<number>`count(*)::int`,
        aceptadas: sql<number>`count(*) filter (where ${coupleInvites.usadaEn} is not null)::int`,
      })
      .from(coupleInvites),
  ]);

  const media = (puntos: PuntoDiario[]) =>
    puntos.length === 0
      ? 0
      : Math.round((suma(puntos.map((p) => p.parejasAmbos)) / puntos.length) * 10) / 10;

  const parejasVinculadas = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(couples)
    .where(eq(couples.estado, "activa"))
    .then((r) => r[0]?.n ?? 0);

  const hoyPunto = serie.at(-1);
  const ayerPunto = serie.at(-2);

  return {
    rango,
    hoy,
    parejasActivasHoy: cambio(hoyPunto?.parejasAmbos ?? 0, ayerPunto?.parejasAmbos ?? null),
    parejasActivasMedia: cambio(media(actual), hayPrevia ? media(previa) : null),
    parejasActivasSemana: cambio(semana?.parejas_7 ?? 0, semana?.parejas_previa ?? null),
    usuariosTotal: totales?.usuarios ?? 0,
    usuariosNuevos: cambio(
      suma(actual.map((p) => p.registros)),
      hayPrevia ? suma(previa.map((p) => p.registros)) : null,
    ),
    usuariosActivos7: cambio(semana?.usuarios_7 ?? 0, semana?.usuarios_previa ?? null),
    parejasVinculadas,
    parejasNuevas: cambio(
      suma(actual.map((p) => p.parejasNuevas)),
      hayPrevia ? suma(previa.map((p) => p.parejasNuevas)) : null,
    ),
    devocionales: cambio(
      suma(actual.map((p) => p.devocionales)),
      hayPrevia ? suma(previa.map((p) => p.devocionales)) : null,
    ),
    devocionalesCompletados: suma(actual.map((p) => p.devocionalesCompletados)),
    aceptacionInvitaciones:
      (inv?.enviadas ?? 0) > 0
        ? Math.round(((inv?.aceptadas ?? 0) / inv.enviadas) * 100)
        : 0,
    invitacionesEnviadas: inv?.enviadas ?? 0,
  };
}

// ----------------------------------------------------- Embudo de activación

export type PasoEmbudo = { paso: string; valor: number };

/**
 * Registro → invitación enviada → aceptada → primer devocional de pareja →
 * racha de pareja de más de 7 días.
 *
 * Cada paso cuenta usuarios o parejas distintas, nunca eventos sueltos: un
 * usuario que manda tres invitaciones sigue contando una sola vez. Así el
 * embudo muestra personas, no acciones.
 */
export async function embudoActivacion(rachas: BucketRacha[]): Promise<PasoEmbudo[]> {
  const [[registro], [enviada], [aceptada], [primerDevocional]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(user),
    db
      .select({ n: sql<number>`count(distinct ${coupleInvites.creadorId})::int` })
      .from(coupleInvites),
    // Por invitación y no por filas de `couples`: una pareja que se archiva y
    // se vuelve a vincular genera dos filas y el embudo mostraría más
    // aceptadas que enviadas.
    db
      .select({ n: sql<number>`count(distinct ${coupleInvites.creadorId})::int` })
      .from(coupleInvites)
      .where(sql`${coupleInvites.usadaEn} is not null`),
    db
      .select({ n: sql<number>`count(distinct ${devotionals.coupleId})::int` })
      .from(devotionals)
      .where(eq(devotionals.scope, "pareja")),
  ]);

  const racha7Mas = rachas
    .filter((b) => ["8-14", "15-30", "30+"].includes(b.bucket))
    .reduce((s, b) => s + b.parejas, 0);

  return [
    { paso: "Se registraron", valor: registro?.n ?? 0 },
    { paso: "Invitaron a su pareja", valor: enviada?.n ?? 0 },
    { paso: "La pareja aceptó", valor: aceptada?.n ?? 0 },
    { paso: "Primer devocional juntos", valor: primerDevocional?.n ?? 0 },
    { paso: "Racha de pareja de más de 7 días", valor: racha7Mas },
  ];
}

// --------------------------------------------------- Retención por cohorte

export type FilaCohorte = {
  semanaInicio: string;
  tamano: number;
  /** % activo en la semana 1, 2, 3 y 4 tras el inicio de la cohorte; null si aún no pasó. */
  semanas: (number | null)[];
};

export type ParejaDeCohorte = {
  id: string;
  vinculadaEn: Date;
  miembroA: string;
  miembroB: string;
};

/**
 * Parejas agrupadas por la semana en que se vincularon, y qué porcentaje de
 * cada grupo seguía activa (los dos oraron al menos un día) una, dos, tres y
 * cuatro semanas después. La semana 4 es la D30 del documento.
 *
 * Solo se muestran las ventanas que ya terminaron: una pareja vinculada ayer
 * no puede tener dato de "semana 4", así que esa celda es null y no 0, que
 * significaría otra cosa.
 *
 * Pura: recibe las parejas y las fechas de oración ya cargadas.
 */
export function calcularCohortes(
  parejas: ParejaDeCohorte[],
  oracionesPorUsuario: Map<string, string[]>,
  hoy: string,
  semanas = 8,
): FilaCohorte[] {
  const filas: FilaCohorte[] = [];

  const oroEn = (usuario: string, desde: string, hasta: string) =>
    (oracionesPorUsuario.get(usuario) ?? []).some((f) => f >= desde && f < hasta);

  for (let i = semanas - 1; i >= 0; i--) {
    const inicio = sumarDias(hoy, -7 * (i + 1));
    const fin = sumarDias(inicio, 7);

    const cohorte = parejas.filter(
      (p) =>
        p.vinculadaEn >= new Date(`${inicio}T00:00:00Z`) &&
        p.vinculadaEn < new Date(`${fin}T00:00:00Z`),
    );

    if (cohorte.length === 0) {
      filas.push({ semanaInicio: inicio, tamano: 0, semanas: [null, null, null, null] });
      continue;
    }

    const porcentajes: (number | null)[] = [];
    for (let semana = 1; semana <= 4; semana++) {
      const desde = sumarDias(inicio, 7 * (semana - 1));
      const hasta = sumarDias(desde, 7);

      if (hasta > hoy) {
        porcentajes.push(null);
        continue;
      }

      const activas = cohorte.filter(
        (p) => oroEn(p.miembroA, desde, hasta) && oroEn(p.miembroB, desde, hasta),
      ).length;
      porcentajes.push(Math.round((activas / cohorte.length) * 100));
    }

    filas.push({ semanaInicio: inicio, tamano: cohorte.length, semanas: porcentajes });
  }

  return filas;
}

export async function retencionPorCohorte(
  semanas = 8,
  hoy = hoyDelPanel(),
): Promise<FilaCohorte[]> {
  const inicio = sumarDias(hoy, -7 * semanas);
  const inicioTs = new Date(`${inicio}T00:00:00Z`);

  const parejas = await db
    .select({
      id: couples.id,
      vinculadaEn: couples.vinculadaEn,
      miembroA: couples.miembroA,
      miembroB: couples.miembroB,
    })
    .from(couples)
    .where(sql`${couples.vinculadaEn} >= ${inicioTs}`);

  const oraciones = new Map<string, string[]>();
  if (parejas.length > 0) {
    const usuarios = [...new Set(parejas.flatMap((p) => [p.miembroA, p.miembroB]))];
    const { rows } = await db.execute<{ user_id: string; fecha: string }>(sql`
      select user_id, fecha_local::text as fecha
      from ${prayerLogs}
      where fecha_local >= ${inicio}
        and user_id in (${sql.join(usuarios.map((u) => sql`${u}`), sql`, `)})
    `);
    for (const r of rows) {
      const lista = oraciones.get(r.user_id);
      if (lista) lista.push(r.fecha);
      else oraciones.set(r.user_id, [r.fecha]);
    }
  }

  return calcularCohortes(parejas, oraciones, hoy, semanas);
}

// ------------------------------------------------------- Desglose por módulo

export type FilaModulo = { modulo: string; estaSemana: number; semanaPrevia: number };

/** Cuántas veces se usó cada módulo en los últimos 7 días, contra los 7 previos. */
export async function desgloseModulos(hoy = hoyDelPanel()): Promise<FilaModulo[]> {
  const hace7 = sumarDias(hoy, -7);
  const hace14 = sumarDias(hoy, -14);

  const { rows } = await db.execute<{ modulo: string; semana: number; previa: number }>(sql`
    select 'Devocional de pareja' as modulo,
           count(*) filter (where fecha_local >= ${hace7})::int as semana,
           count(*) filter (where fecha_local >= ${hace14} and fecha_local < ${hace7})::int as previa
      from ${devotionals} where scope = 'pareja'
    union all
    select 'Devocional personal',
           count(*) filter (where fecha_local >= ${hace7})::int,
           count(*) filter (where fecha_local >= ${hace14} and fecha_local < ${hace7})::int
      from ${devotionals} where scope = 'personal'
    union all
    select 'Oración',
           count(*) filter (where fecha_local >= ${hace7})::int,
           count(*) filter (where fecha_local >= ${hace14} and fecha_local < ${hace7})::int
      from ${prayerLogs}
    union all
    select 'Promesas guardadas',
           count(*) filter (where created_at >= ${hace7}::date)::int,
           count(*) filter (where created_at >= ${hace14}::date and created_at < ${hace7}::date)::int
      from ${promises}
    union all
    select 'Acuerdos propuestos',
           count(*) filter (where created_at >= ${hace7}::date)::int,
           count(*) filter (where created_at >= ${hace14}::date and created_at < ${hace7}::date)::int
      from ${coupleAgreements}
    union all
    select 'Afirmaciones enviadas',
           count(*) filter (where created_at >= ${hace7}::date)::int,
           count(*) filter (where created_at >= ${hace14}::date and created_at < ${hace7}::date)::int
      from ${affirmations}
    union all
    select 'Check-ins respondidos',
           count(*) filter (where created_at >= ${hace7}::date)::int,
           count(*) filter (where created_at >= ${hace14}::date and created_at < ${hace7}::date)::int
      from ${checkinResponses}
  `);

  return rows.map((r) => ({
    modulo: r.modulo,
    estaSemana: r.semana,
    semanaPrevia: r.previa,
  }));
}
