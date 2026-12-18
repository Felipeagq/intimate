import { and, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "../db/client";
import { user, session } from "../db/schema";
import { adminUser } from "../db/schema-admin";
import { couples, prayerLogs } from "../db/schema-app";
import { sumarDias } from "./fecha";
import {
  actividadDePareja,
  diasConjuntos,
  escaparLike,
  hoyDelPanel,
  resumirRacha,
  type Actividad,
} from "./estadisticas";

/**
 * Consultas de cuentas y parejas del panel.
 *
 * Todo lo que sale de aquí es agregado o de cuenta: correo, estado y fechas.
 * Ninguna función devuelve contenido escrito por un usuario, y es
 * deliberado — el panel no puede mostrar lo que no recibe.
 *
 * Las estadísticas del dashboard están en `estadisticas.ts`.
 */

export type Paginado<T> = {
  filas: T[];
  total: number;
  pagina: number;
  porPagina: number;
};

/**
 * `user.id` dentro de una subconsulta. Drizzle quita el prefijo de tabla en las
 * consultas de una sola tabla, y un `"id"` suelto sería ambiguo con el `id` de
 * `session` o `couples`: la consulta fallaría, o peor, compararía otra columna.
 */
const ID_USUARIO = sql.raw('"user"."id"');

function paginaValida(pagina: number | undefined): number {
  return Number.isInteger(pagina) && (pagina as number) > 0 ? (pagina as number) : 1;
}

// ---------------------------------------------------------------- Usuarios

export const ESTADOS_CUENTA = ["activa", "suspendida", "eliminación pendiente"] as const;
export type EstadoCuenta = (typeof ESTADOS_CUENTA)[number];

export const ORDEN_USUARIOS = ["creada", "acceso", "correo"] as const;
export type OrdenUsuarios = (typeof ORDEN_USUARIOS)[number];

export type FiltroUsuarios = {
  q?: string;
  estado?: EstadoCuenta;
  pareja?: "con" | "sin";
  orden?: OrdenUsuarios;
  dir?: "asc" | "desc";
  pagina?: number;
  porPagina?: number;
};

export type CuentaPanel = {
  id: string;
  email: string;
  estado: string;
  creada: Date;
  ultimoAcceso: Date | null;
  pareja: "vinculada" | "archivada" | "sin vincular";
  /** Días de los últimos 30 en que registró oración. */
  diasActivos30: number;
};

/**
 * Lista paginada de cuentas, con búsqueda por correo y filtros.
 *
 * Las columnas derivadas (último acceso, pareja, días activos) son
 * subconsultas por fila, no uniones: unir sesiones con parejas multiplica las
 * filas y obligaba a contar "distintos" para corregirlo.
 */
export async function listarUsuarios(
  filtro: FiltroUsuarios = {},
): Promise<Paginado<CuentaPanel>> {
  const porPagina = Math.min(Math.max(filtro.porPagina ?? 25, 1), 100);
  const pagina = paginaValida(filtro.pagina);
  const desde30 = sumarDias(hoyDelPanel(), -29);

  const ultimoAcceso = sql<Date | null>`(select max(s.created_at) from ${session} s where s.user_id = ${ID_USUARIO})`;
  const vinculada = sql`exists (select 1 from ${couples} c where c.estado = 'activa' and (c.miembro_a = ${ID_USUARIO} or c.miembro_b = ${ID_USUARIO}))`;
  const archivada = sql`exists (select 1 from ${couples} c where c.estado = 'archivada' and (c.miembro_a = ${ID_USUARIO} or c.miembro_b = ${ID_USUARIO}))`;
  const diasActivos30 = sql<number>`(select count(*)::int from ${prayerLogs} p where p.user_id = ${ID_USUARIO} and p.fecha_local >= ${desde30})`;

  const q = filtro.q?.trim();
  const condiciones: (SQL | undefined)[] = [
    q ? ilike(user.email, `%${escaparLike(q)}%`) : undefined,
    filtro.estado
      ? sql`coalesce(${user.estado}, 'activa') = ${filtro.estado}`
      : undefined,
    filtro.pareja === "con" ? vinculada : undefined,
    filtro.pareja === "sin" ? sql`not ${vinculada}` : undefined,
  ];
  const donde = and(...condiciones);

  const sentido = filtro.dir === "asc" ? sql`asc` : sql`desc`;
  const orden =
    filtro.orden === "correo"
      ? [sql`${user.email} ${sentido}`]
      : filtro.orden === "acceso"
        ? [sql`${ultimoAcceso} ${sentido} nulls last`, sql`${user.createdAt} desc`]
        : [sql`${user.createdAt} ${sentido}`];

  const [filas, [conteo]] = await Promise.all([
    db
      .select({
        id: user.id,
        email: user.email,
        estado: user.estado,
        creada: user.createdAt,
        ultimoAcceso,
        vinculada,
        archivada,
        diasActivos30,
      })
      .from(user)
      .where(donde)
      .orderBy(...orden, user.id)
      .limit(porPagina)
      .offset((pagina - 1) * porPagina),
    db.select({ n: sql<number>`count(*)::int` }).from(user).where(donde),
  ]);

  return {
    total: conteo?.n ?? 0,
    pagina,
    porPagina,
    filas: filas.map((f) => ({
      id: f.id,
      email: f.email,
      estado: f.estado ?? "activa",
      creada: f.creada,
      // El resultado de una subconsulta llega sin tipar: puede venir como texto.
      ultimoAcceso: f.ultimoAcceso ? new Date(f.ultimoAcceso) : null,
      pareja: f.vinculada ? "vinculada" : f.archivada ? "archivada" : "sin vincular",
      diasActivos30: f.diasActivos30,
    })),
  };
}

/** Cuántas cuentas hay en cada estado y cuántas con pareja, para los filtros. */
export async function resumenDeUsuarios() {
  const [fila] = await db
    .select({
      total: sql<number>`count(*)::int`,
      activas: sql<number>`count(*) filter (where coalesce(${user.estado}, 'activa') = 'activa')::int`,
      suspendidas: sql<number>`count(*) filter (where ${user.estado} = 'suspendida')::int`,
      porEliminar: sql<number>`count(*) filter (where ${user.estado} = 'eliminación pendiente')::int`,
      conPareja: sql<number>`count(*) filter (where exists (select 1 from ${couples} c where c.estado = 'activa' and (c.miembro_a = ${ID_USUARIO} or c.miembro_b = ${ID_USUARIO})))::int`,
    })
    .from(user);

  return {
    total: fila?.total ?? 0,
    activas: fila?.activas ?? 0,
    suspendidas: fila?.suspendidas ?? 0,
    porEliminar: fila?.porEliminar ?? 0,
    conPareja: fila?.conPareja ?? 0,
    sinPareja: (fila?.total ?? 0) - (fila?.conPareja ?? 0),
  };
}

// ----------------------------------------------------------------- Parejas

export const ORDEN_PAREJAS = ["vinculada", "ultimo", "dias"] as const;
export type OrdenParejas = (typeof ORDEN_PAREJAS)[number];

export type FiltroParejas = {
  q?: string;
  estado?: "activa" | "archivada";
  actividad?: Actividad;
  orden?: OrdenParejas;
  dir?: "asc" | "desc";
  pagina?: number;
  porPagina?: number;
};

export type ParejaPanel = {
  id: string;
  estado: "activa" | "archivada";
  vinculadaEn: Date;
  archivadaEn: Date | null;
  /**
   * Cada integrante: su id, su correo y la clave de su foto en el bucket (no
   * una URL). La página firma los enlaces; esta capa nunca los entrega.
   */
  a: { id: string; email: string; foto: string | null };
  b: { id: string; email: string; foto: string | null };
  /** Racha actual: días seguidos en que los dos registraron oración. */
  racha: number;
  /** Último día en que coincidieron ("2026-11-20"), o null si nunca. */
  ultimoDia: string | null;
  diasJuntos: number;
  /** Veces que estas dos personas estuvieron vinculadas antes de la actual. */
  vinculacionesPrevias: number;
  /** Solo las parejas activas tienen estado de actividad. */
  actividad: Actividad | null;
};

type FilaPareja = {
  id: string;
  estado: string;
  vinculada_en: Date | string;
  archivada_en: Date | string | null;
  a_id: string;
  a_email: string;
  a_foto: string | null;
  b_id: string;
  b_email: string;
  b_foto: string | null;
  previas: number;
  total: number;
};

/**
 * Cuántas parejas hay por estado, para los filtros de la lista. Cuenta parejas
 * de personas, igual que la lista: dos personas que se desvincularon y se
 * volvieron a vincular son una sola pareja, la activa.
 */
export async function resumenDeParejas() {
  const { rows } = await db.execute<{ activas: number; archivadas: number }>(sql`
    select count(*) filter (where vigente)::int as activas,
           count(*) filter (where not vigente)::int as archivadas
    from (
      select bool_or(estado = 'activa') as vigente
      from ${couples}
      group by least(miembro_a, miembro_b), greatest(miembro_a, miembro_b)
    ) pares
  `);
  const activas = rows[0]?.activas ?? 0;
  const archivadas = rows[0]?.archivadas ?? 0;
  return { activas, archivadas, total: activas + archivadas };
}

/**
 * Lista paginada de parejas: una por cada par de personas.
 *
 * El filtro y el orden por actividad salen de SQL (último día en que los dos
 * coincidieron); la racha, que tiene su día de gracia, se calcula después solo
 * para las filas de la página. Por eso no se puede ordenar por racha.
 */
export async function listarParejas(
  filtro: FiltroParejas = {},
): Promise<Paginado<ParejaPanel>> {
  const porPagina = Math.min(Math.max(filtro.porPagina ?? 25, 1), 100);
  const hoy = hoyDelPanel();
  let pagina = paginaValida(filtro.pagina);

  const consultar = async (n: number) => {
    const q = filtro.q?.trim();
    const patron = q ? `%${escaparLike(q)}%` : null;

    const condiciones: SQL[] = [];
    if (patron) {
      condiciones.push(sql`(ua.email ilike ${patron} or ub.email ilike ${patron})`);
    }
    if (filtro.estado) condiciones.push(sql`c.estado = ${filtro.estado}`);
    if (filtro.actividad === "al_dia") {
      condiciones.push(sql`c.estado = 'activa' and j.ultimo >= ${sumarDias(hoy, -1)}::date`);
    } else if (filtro.actividad === "en_riesgo") {
      condiciones.push(
        sql`c.estado = 'activa' and j.ultimo < ${sumarDias(hoy, -1)}::date and j.ultimo >= ${sumarDias(hoy, -6)}::date`,
      );
    } else if (filtro.actividad === "inactiva") {
      condiciones.push(
        sql`c.estado = 'activa' and (j.ultimo is null or j.ultimo < ${sumarDias(hoy, -6)}::date)`,
      );
    }
    const donde = condiciones.length
      ? sql`where ${sql.join(condiciones, sql` and `)}`
      : sql``;

    const sentido = filtro.dir === "asc" ? sql`asc` : sql`desc`;
    const orden =
      filtro.orden === "ultimo"
        ? sql`j.ultimo ${sentido} nulls last, c.vinculada_en desc`
        : filtro.orden === "dias"
          ? sql`coalesce(j.dias, 0) ${sentido}, c.vinculada_en desc`
          : sql`c.vinculada_en ${sentido}`;

    const { rows } = await db.execute<FilaPareja>(sql`
      with d as (
        select c.id as pareja_id, p.fecha_local
        from ${couples} c
        join ${prayerLogs} p on p.user_id in (c.miembro_a, c.miembro_b)
        where c.estado = 'activa' or c.archivada_en is null or p.fecha_local <= c.archivada_en::date
        group by c.id, p.fecha_local
        having count(distinct p.user_id) = 2
      ), j as (
        select pareja_id, max(fecha_local) as ultimo, count(*)::int as dias
        from d group by pareja_id
      ), vigentes as (
        -- Una fila por pareja de personas. Si se desvincularon y volvieron a
        -- vincularse, hay una fila archivada y otra activa con las mismas dos
        -- personas: se queda la activa (o, si no hay, la más reciente) y las
        -- demás se cuentan como vinculaciones anteriores.
        select distinct on (least(miembro_a, miembro_b), greatest(miembro_a, miembro_b))
               id, estado, vinculada_en, archivada_en, miembro_a, miembro_b,
               (count(*) over (
                  partition by least(miembro_a, miembro_b), greatest(miembro_a, miembro_b)
                ) - 1)::int as previas
        from ${couples}
        order by least(miembro_a, miembro_b), greatest(miembro_a, miembro_b),
                 (estado = 'activa') desc, vinculada_en desc
      )
      select c.id, c.estado, c.vinculada_en, c.archivada_en,
             c.miembro_a as a_id, ua.email as a_email, ua.image as a_foto,
             c.miembro_b as b_id, ub.email as b_email, ub.image as b_foto,
             c.previas,
             count(*) over ()::int as total
      from vigentes c
      join ${user} ua on ua.id = c.miembro_a
      join ${user} ub on ub.id = c.miembro_b
      left join j on j.pareja_id = c.id
      ${donde}
      order by ${orden}, c.id
      limit ${porPagina} offset ${(n - 1) * porPagina}
    `);
    return rows;
  };

  let filas = await consultar(pagina);
  // Una página que ya no existe (por ejemplo tras filtrar) vuelve a la primera.
  if (filas.length === 0 && pagina > 1) {
    pagina = 1;
    filas = await consultar(1);
  }

  const dias = await diasConjuntos({ ids: filas.map((f) => f.id) });

  return {
    total: filas[0]?.total ?? 0,
    pagina,
    porPagina,
    filas: filas.map((f) => {
      const resumen = resumirRacha(dias.get(f.id), hoy);
      const activa = f.estado === "activa";
      return {
        id: f.id,
        estado: activa ? "activa" : "archivada",
        vinculadaEn: new Date(f.vinculada_en),
        archivadaEn: f.archivada_en ? new Date(f.archivada_en) : null,
        a: { id: f.a_id, email: f.a_email, foto: f.a_foto },
        b: { id: f.b_id, email: f.b_email, foto: f.b_foto },
        racha: activa ? resumen.racha : 0,
        ultimoDia: resumen.ultimoDia,
        diasJuntos: resumen.diasJuntos,
        vinculacionesPrevias: f.previas,
        actividad: activa ? actividadDePareja(resumen.ultimoDia, hoy) : null,
      } satisfies ParejaPanel;
    }),
  };
}

// ----------------------------------------------------------------- Detalle

export type DetalleCuenta = {
  id: string;
  email: string;
  estado: string;
  creada: Date;
  ultimoAcceso: Date | null;
  pareja: {
    estado: "activa" | "archivada";
    email: string | null;
    vinculadaEn: Date;
    archivadaEn: Date | null;
  } | null;
};

/**
 * Detalle de una cuenta para la vista individual de soporte.
 *
 * Si la pareja activa no existe, se busca la más reciente archivada: así
 * soporte ve con quién estuvo vinculada una cuenta aunque ya se haya
 * desvinculado, sin necesidad de consultar la base a mano.
 */
export async function obtenerDetalleCuenta(
  usuarioId: string,
): Promise<DetalleCuenta | null> {
  const cuenta = await db.query.user.findFirst({
    where: eq(user.id, usuarioId),
  });
  if (!cuenta) return null;

  const [fila] = await db
    .select({ ultimoAcceso: sql<Date | null>`max(${session.createdAt})` })
    .from(session)
    .where(eq(session.userId, usuarioId));

  const esMiembro = or(
    eq(couples.miembroA, usuarioId),
    eq(couples.miembroB, usuarioId),
  );

  const parejaFila =
    (await db.query.couples.findFirst({
      where: and(eq(couples.estado, "activa"), esMiembro),
    })) ??
    (await db.query.couples.findFirst({
      where: and(eq(couples.estado, "archivada"), esMiembro),
      orderBy: (c, { desc: d }) => [d(c.archivadaEn)],
    }));

  let pareja: DetalleCuenta["pareja"] = null;
  if (parejaFila) {
    const otroId =
      parejaFila.miembroA === usuarioId
        ? parejaFila.miembroB
        : parejaFila.miembroA;
    const otro = await db.query.user.findFirst({ where: eq(user.id, otroId) });

    pareja = {
      estado: parejaFila.estado as "activa" | "archivada",
      email: otro?.email ?? null,
      vinculadaEn: parejaFila.vinculadaEn,
      archivadaEn: parejaFila.archivadaEn,
    };
  }

  return {
    id: cuenta.id,
    email: cuenta.email,
    estado: cuenta.estado ?? "activa",
    creada: cuenta.createdAt,
    ultimoAcceso: fila?.ultimoAcceso ?? null,
    pareja,
  };
}

export async function cambiarEstadoCuenta(
  usuarioId: string,
  estado: "activa" | "suspendida" | "eliminación pendiente",
) {
  return db.transaction(async (tx) => {
    const [fila] = await tx
      .update(user)
      .set({ estado, updatedAt: new Date() })
      .where(eq(user.id, usuarioId))
      .returning({ id: user.id, email: user.email });

    if (!fila) throw new Error("No encontramos esa cuenta.");

    // Suspender tiene que cerrar las sesiones abiertas; si no, la persona
    // sigue dentro hasta que caduque su cookie.
    if (estado !== "activa") {
      await tx.delete(session).where(eq(session.userId, usuarioId));
    }

    return fila;
  });
}

export async function listarEquipo() {
  return db
    .select({
      id: adminUser.id,
      email: adminUser.email,
      rol: adminUser.rol,
      mfa: adminUser.twoFactorEnabled,
      creada: adminUser.createdAt,
    })
    .from(adminUser)
    .orderBy(adminUser.createdAt);
}
