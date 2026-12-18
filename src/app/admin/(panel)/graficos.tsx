import Link from "next/link";
import { Card } from "@/components/ui/card";
import { cn, formatDate, formatDateOnly } from "@/lib/utils";
import type {
  BucketRacha,
  FilaCohorte,
  FilaModulo,
  PanoramaParejas,
  PasoEmbudo,
} from "@/server/modules/estadisticas";

/**
 * Visualizaciones del dashboard. Son componentes de servidor: no hay estado
 * ni interacción, solo datos ya calculados que se dibujan.
 *
 * Cada gráfico lleva sus cifras escritas en el propio marcado, no solo en la
 * barra: así se leen con lector de pantalla y no dependen de distinguir
 * colores.
 */

// ------------------------------------------------------------------ Embudo

export function Embudo({ pasos }: { pasos: PasoEmbudo[] }) {
  const base = Math.max(pasos[0]?.valor ?? 0, 1);

  return (
    <Card flat className="p-6">
      <h2 className="text-xl">Embudo de activación</h2>
      <p className="text-muted mt-1 text-sm leading-relaxed">
        Dónde se pierde la gente entre registrarse y volver a diario. Cada
        paso cuenta personas o parejas distintas, no acciones sueltas.
      </p>

      <ol className="mt-5 space-y-3">
        {pasos.map((p, i) => {
          const anterior = i === 0 ? null : pasos[i - 1].valor;
          const ancho = Math.max((p.valor / base) * 100, p.valor > 0 ? 3 : 0);
          const delTotal = Math.round((p.valor / base) * 100);
          const delPaso =
            anterior && anterior > 0 ? Math.round((p.valor / anterior) * 100) : null;

          return (
            <li key={p.paso}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-sm">
                <span className="font-medium">{p.paso}</span>
                <span className="text-muted tabular-nums">
                  <strong className="text-foreground">{p.valor}</strong>
                  {i > 0 && delPaso !== null && (
                    <> · {delPaso}% del paso anterior</>
                  )}
                  {i > 0 && <> · {delTotal}% del total</>}
                </span>
              </div>
              <div
                className="bg-ink-700/8 mt-1.5 h-3 overflow-hidden rounded-full dark:bg-white/10"
                aria-hidden
              >
                <div
                  className="bg-honey-500 h-full rounded-full"
                  style={{ width: `${ancho}%` }}
                />
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

// ------------------------------------------------- Distribución de rachas

export function DistribucionRachas({ buckets }: { buckets: BucketRacha[] }) {
  const total = buckets.reduce((s, b) => s + b.parejas, 0);
  const max = Math.max(...buckets.map((b) => b.parejas), 1);

  return (
    <Card flat className="p-6">
      <h2 className="text-xl">Distribución de rachas</h2>
      <p className="text-muted mt-1 text-sm leading-relaxed">
        Cuántas parejas hay en cada tramo de racha. Si casi todas se quedan
        entre 0 y 3 días, el hábito no está arraigando, aunque el promedio
        parezca bien.
      </p>

      {total === 0 ? (
        <p className="text-muted mt-5 text-sm">Todavía no hay parejas vinculadas.</p>
      ) : (
        <div
          className="mt-6 flex h-44 items-end gap-3"
          role="img"
          aria-label={`Parejas por tramo de racha: ${buckets
            .map((b) => `${b.bucket} días, ${b.parejas}`)
            .join("; ")}.`}
        >
          {buckets.map((b) => (
            <div key={b.bucket} className="flex h-full flex-1 flex-col items-center gap-2">
              <span className="text-muted text-xs tabular-nums">{b.parejas}</span>
              {/* La barra ocupa el espacio que sobra entre la cifra y el rótulo:
                  así su porcentaje de altura tiene contra qué resolverse. */}
              <div className="flex min-h-0 w-full flex-1 items-end">
                <div
                  className={cn(
                    "w-full rounded-t-md",
                    b.parejas === 0 ? "bg-ink-700/8 dark:bg-white/10" : "bg-honey-300",
                  )}
                  style={{
                    height: `${Math.max((b.parejas / max) * 100, b.parejas === 0 ? 3 : 6)}%`,
                  }}
                />
              </div>
              <span className="text-muted text-xs">{b.bucket}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

// ----------------------------------------------------- Retención por cohorte

export function RetencionCohortes({ filas }: { filas: FilaCohorte[] }) {
  const hayDatos = filas.some((f) => f.tamano > 0);

  return (
    <Card flat className="p-6">
      <h2 className="text-xl">Retención por cohorte</h2>
      <p className="text-muted mt-1 text-sm leading-relaxed">
        Parejas agrupadas por la semana en que se vincularon. Cada celda es el
        porcentaje de ese grupo en que <em>los dos</em> oraron durante esa
        semana. La semana 4 es la retención D30 del documento de producto.
      </p>

      {!hayDatos ? (
        <p className="text-muted mt-5 text-sm leading-relaxed">
          Todavía ninguna pareja cumple las ocho semanas de ventana. Esta tabla
          se llena sola conforme pasa el tiempo.
        </p>
      ) : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[28rem] text-sm">
            <caption className="sr-only">
              Retención semanal por cohorte de vinculación
            </caption>
            <thead>
              <tr className="text-muted text-left">
                <th scope="col" className="py-2 pr-4 font-medium">Vinculadas</th>
                <th scope="col" className="py-2 pr-4 font-medium">Parejas</th>
                {[1, 2, 3, 4].map((s) => (
                  <th key={s} scope="col" className="py-2 pr-4 font-medium">
                    Semana {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr
                  key={f.semanaInicio}
                  className="border-ink-700/8 border-t dark:border-white/8"
                >
                  <td className="py-3 pr-4 whitespace-nowrap">
                    Semana del {formatDate(f.semanaInicio)}
                  </td>
                  <td className="text-muted py-3 pr-4 tabular-nums">{f.tamano}</td>
                  {f.semanas.map((v, i) => (
                    <td key={i} className="py-3 pr-4 align-top">
                      {v === null ? (
                        <span className="text-muted" title="Todavía no hay dato">
                          —
                        </span>
                      ) : (
                        <div className="w-16">
                          <span className="font-medium tabular-nums">{v}%</span>
                          <div
                            className="bg-ink-700/8 mt-1 h-1.5 overflow-hidden rounded-full dark:bg-white/10"
                            aria-hidden
                          >
                            <div
                              className="bg-honey-500 h-full rounded-full"
                              style={{ width: `${v}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

// ------------------------------------------------------ Desglose por módulo

export function DesgloseModulos({ filas }: { filas: FilaModulo[] }) {
  const max = Math.max(...filas.map((f) => f.estaSemana), 1);
  const sinActividad = filas.every((f) => f.estaSemana === 0 && f.semanaPrevia === 0);

  return (
    <Card flat className="p-6">
      <h2 className="text-xl">Uso por módulo</h2>
      <p className="text-muted mt-1 text-sm leading-relaxed">
        Qué partes del producto se usan de verdad, esta semana contra la
        anterior.
      </p>

      {sinActividad ? (
        <p className="text-muted mt-5 text-sm">Todavía no hay actividad que mostrar.</p>
      ) : (
        <ul className="mt-5 space-y-4">
          {filas.map((f) => {
            const diferencia = f.estaSemana - f.semanaPrevia;
            return (
              <li key={f.modulo}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
                  <span className="font-medium">{f.modulo}</span>
                  <span className="text-muted tabular-nums">
                    <strong className="text-foreground">{f.estaSemana}</strong>
                    {" · "}
                    {f.semanaPrevia === 0 && f.estaSemana === 0 ? (
                      "sin actividad"
                    ) : diferencia === 0 ? (
                      "igual que la semana pasada"
                    ) : (
                      <span
                        className={
                          diferencia > 0
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-amber-800 dark:text-amber-300"
                        }
                      >
                        {diferencia > 0 ? "+" : ""}
                        {diferencia} vs. semana pasada
                      </span>
                    )}
                  </span>
                </div>
                <div
                  className="bg-ink-700/8 mt-1.5 h-2 overflow-hidden rounded-full dark:bg-white/10"
                  aria-hidden
                >
                  <div
                    className="bg-honey-300 h-full rounded-full"
                    style={{ width: `${(f.estaSemana / max) * 100}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

// ------------------------------------------------------ Serie por día

export type SerieDia = { etiqueta: string; clase: string };
export type PuntoGrafico = { fecha: string; valores: number[] };

const DIA_CORTO = { day: "numeric", month: "short" } as const;
const DIA_LARGO = { weekday: "short", day: "numeric", month: "short" } as const;

/**
 * Barras por día, apiladas si hay más de una serie (la primera queda abajo).
 *
 * Cada día es una columna de altura completa: la barra se dibuja dentro con
 * su porcentaje, y así la altura existe aunque el día valga cero. Un día sin
 * actividad es un dato, y se ve como un hueco sobre la línea base.
 *
 * Las cifras exactas están en el `title` de cada columna y en la tabla
 * plegable, para quien no distinga colores o use lector de pantalla.
 */
export function GraficoDiario({
  titulo,
  descripcion,
  puntos,
  series,
  textoVacio,
}: {
  titulo: string;
  descripcion?: string;
  puntos: PuntoGrafico[];
  series: SerieDia[];
  textoVacio: string;
}) {
  const totales = puntos.map((p) => p.valores.reduce((a, b) => a + b, 0));
  const max = Math.max(...totales, 1);
  const sinDatos = totales.every((t) => t === 0);
  const ultimo = puntos.at(-1);
  const separacion = puntos.length <= 14 ? "gap-1.5" : puntos.length <= 40 ? "gap-1" : "gap-px";
  const medio = puntos[Math.floor((puntos.length - 1) / 2)];

  const resumen = (p: PuntoGrafico) =>
    series.map((s, i) => `${p.valores[i]} ${s.etiqueta.toLowerCase()}`).join(", ");

  return (
    <Card flat className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-base">{titulo}</h2>
          {descripcion && (
            <p className="text-muted mt-1 text-sm leading-relaxed">{descripcion}</p>
          )}
        </div>
        {series.length > 1 && (
          <ul className="text-muted flex gap-4 text-xs" aria-label="Leyenda">
            {series.map((s) => (
              <li key={s.etiqueta} className="flex items-center gap-1.5">
                <span aria-hidden className={cn("size-2.5 rounded-sm", s.clase)} />
                {s.etiqueta}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-5 flex gap-3">
        <div
          aria-hidden
          className="text-muted flex h-40 flex-col justify-between text-xs tabular-nums"
        >
          <span>{max}</span>
          <span>0</span>
        </div>

        <div className="min-w-0 flex-1">
          <div
            role="img"
            aria-label={`${titulo}, últimos ${puntos.length} días. ${
              ultimo ? `Hoy: ${resumen(ultimo)}.` : ""
            } El detalle está en la tabla de abajo.`}
            className={cn(
              "border-ink-700/20 flex h-40 items-stretch border-b dark:border-white/20",
              separacion,
            )}
          >
            {puntos.map((p, i) => (
              <div
                key={p.fecha}
                title={`${formatDateOnly(p.fecha, DIA_LARGO)}: ${resumen(p)}`}
                className={cn(
                  "hover:bg-ink-700/6 flex min-w-0 flex-1 flex-col-reverse justify-start dark:hover:bg-white/8",
                  i === puntos.length - 1 && "bg-ink-700/4 dark:bg-white/6",
                )}
              >
                {p.valores.map((v, j) =>
                  v > 0 ? (
                    <div
                      key={series[j].etiqueta}
                      className={series[j].clase}
                      style={{ height: `${(v / max) * 100}%` }}
                    />
                  ) : null,
                )}
              </div>
            ))}
          </div>

          <div className="text-muted mt-1.5 flex justify-between text-xs" aria-hidden>
            <span>{formatDateOnly(puntos[0].fecha, DIA_CORTO)}</span>
            {puntos.length > 14 && <span>{formatDateOnly(medio.fecha, DIA_CORTO)}</span>}
            <span>hoy</span>
          </div>
        </div>
      </div>

      {sinDatos && <p className="text-muted mt-4 text-sm leading-relaxed">{textoVacio}</p>}

      <details className="mt-4">
        <summary className="text-muted hover:text-foreground cursor-pointer text-sm">
          Ver los datos en tabla
        </summary>
        <div className="mt-3 max-h-64 overflow-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{titulo}, por día</caption>
            <thead>
              <tr className="text-muted text-left">
                <th scope="col" className="py-1.5 font-medium">Día</th>
                {series.map((s) => (
                  <th key={s.etiqueta} scope="col" className="py-1.5 pl-4 text-right font-medium">
                    {s.etiqueta}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...puntos].reverse().map((p) => (
                <tr key={p.fecha} className="border-ink-700/8 border-t dark:border-white/8">
                  <td className="py-1.5">{formatDateOnly(p.fecha, DIA_LARGO)}</td>
                  {p.valores.map((v, j) => (
                    <td key={series[j].etiqueta} className="py-1.5 pl-4 text-right tabular-nums">
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Card>
  );
}

// ------------------------------------------------------ Estado de las parejas

const FILAS_ACTIVIDAD = [
  { clave: "al_dia", etiqueta: "Al día", ayuda: "Coincidieron hoy o ayer", barra: "bg-emerald-600/70" },
  { clave: "en_riesgo", etiqueta: "En riesgo", ayuda: "De 2 a 6 días sin coincidir", barra: "bg-amber-500/80" },
  { clave: "inactiva", etiqueta: "Sin actividad", ayuda: "7 días o más", barra: "bg-ink-700/35 dark:bg-white/35" },
] as const;

export function EstadoParejas({
  panorama,
  enlazar,
}: {
  panorama: PanoramaParejas;
  /** El rol de solo lectura no puede abrir el listado de parejas. */
  enlazar: boolean;
}) {
  const total = Math.max(panorama.activas, 1);
  const dias = (n: number) => `${n} ${n === 1 ? "día" : "días"}`;

  return (
    <Card flat className="p-5">
      <h2 className="text-base">Estado de las parejas</h2>
      <p className="text-muted mt-1 text-sm leading-relaxed">
        De las {panorama.activas} {panorama.activas === 1 ? "pareja activa" : "parejas activas"}, cuántas
        siguen coincidiendo.
      </p>

      {panorama.activas === 0 ? (
        <p className="text-muted mt-5 text-sm">Todavía no hay parejas vinculadas.</p>
      ) : (
        <>
          <ul className="mt-5 space-y-3">
            {FILAS_ACTIVIDAD.map((f) => {
              const n = panorama.actividad[f.clave];
              const cuerpo = (
                <>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
                    <span className="font-medium">
                      {f.etiqueta}
                      <span className="text-muted ml-2 text-xs font-normal">{f.ayuda}</span>
                    </span>
                    <span className="tabular-nums">
                      <strong>{n}</strong>
                      <span className="text-muted"> · {Math.round((n / total) * 100)}%</span>
                    </span>
                  </div>
                  <div
                    className="bg-ink-700/8 mt-1.5 h-2 overflow-hidden rounded-full dark:bg-white/10"
                    aria-hidden
                  >
                    <div
                      className={cn("h-full rounded-full", f.barra)}
                      style={{ width: `${(n / total) * 100}%` }}
                    />
                  </div>
                </>
              );

              return (
                <li key={f.clave}>
                  {enlazar && n > 0 ? (
                    <Link
                      href={`/admin/parejas?actividad=${f.clave}`}
                      className="hover:bg-ink-700/5 -mx-2 block cursor-pointer rounded-lg px-2 py-1 transition-colors duration-150 dark:hover:bg-white/6"
                    >
                      {cuerpo}
                    </Link>
                  ) : (
                    <div className="-mx-2 px-2 py-1">{cuerpo}</div>
                  )}
                </li>
              );
            })}
          </ul>

          <p className="text-muted mt-4 text-sm tabular-nums">
            Racha mediana {dias(panorama.rachaMediana)} · la más larga {dias(panorama.rachaMaxima)}
          </p>
        </>
      )}
    </Card>
  );
}
