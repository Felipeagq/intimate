import Link from "next/link";
import { Flame } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AvatarPareja } from "@/components/ui/avatar";
import { cn, formatDate, formatDateOnly } from "@/lib/utils";
import type { ParejaPanel } from "@/server/modules/admin";
import { ETIQUETA_ACTIVIDAD } from "@/server/modules/estadisticas";

/** Una pareja lista para dibujar: las fotos ya son enlaces temporales firmados. */
export type ParejaTarjeta = Omit<ParejaPanel, "a" | "b"> & {
  a: { id: string; email: string; fotoUrl: string | null };
  b: { id: string; email: string; fotoUrl: string | null };
};

const TONO_ACTIVIDAD = {
  al_dia: "success",
  en_riesgo: "warning",
  inactiva: "neutral",
} as const;

const dias = (n: number) => `${n} ${n === 1 ? "día" : "días"}`;
const FECHA = { day: "numeric", month: "short", year: "numeric" } as const;

/**
 * Una tarjeta por pareja: las dos fotos, los dos correos (cada uno lleva a su
 * cuenta), el estado y tres cifras. Sin tabla, porque una pareja es una cosa y
 * no una fila de columnas sueltas, y en el teléfono se lee de corrido.
 */
export function TarjetasParejas({ filas }: { filas: ParejaTarjeta[] }) {
  return (
    <ul className="mt-4 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
      {filas.map((p) => {
        const activa = p.estado === "activa";

        return (
          <li key={p.id}>
            <Card
              flat
              className={cn("flex h-full flex-col gap-4 p-4 sm:p-5", !activa && "opacity-80")}
            >
              <div className="flex items-start justify-between gap-3">
                <AvatarPareja
                  unoUrl={p.a.fotoUrl}
                  unoNombre={p.a.email}
                  dosUrl={p.b.fotoUrl}
                  dosNombre={p.b.email}
                  tamano="lg"
                />
                {p.actividad ? (
                  <Badge tone={TONO_ACTIVIDAD[p.actividad]}>
                    {ETIQUETA_ACTIVIDAD[p.actividad]}
                  </Badge>
                ) : (
                  <Badge>Archivada</Badge>
                )}
              </div>

              <div className="min-w-0 space-y-0.5">
                {[p.a, p.b].map((m) => (
                  <Link
                    key={m.id}
                    href={`/admin/usuarios/${m.id}`}
                    className="hover:text-accent block cursor-pointer truncate font-medium transition-colors duration-200"
                  >
                    {m.email}
                  </Link>
                ))}
              </div>

              <dl className="border-ink-700/10 mt-auto grid grid-cols-3 gap-3 border-t pt-4 dark:border-white/10">
                <div>
                  <dt className="text-muted text-xs">Racha</dt>
                  <dd className="mt-0.5 flex items-center gap-1 font-medium tabular-nums">
                    {activa && p.racha > 0 && (
                      <Flame className="text-honey-500 size-3.5" aria-hidden />
                    )}
                    {activa ? dias(p.racha) : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted text-xs">Días juntos</dt>
                  <dd className="mt-0.5 font-medium tabular-nums">{p.diasJuntos}</dd>
                </div>
                <div>
                  <dt className="text-muted text-xs">Última vez</dt>
                  <dd className="mt-0.5 font-medium">
                    {p.ultimoDia
                      ? formatDateOnly(p.ultimoDia, { day: "numeric", month: "short" })
                      : "nunca"}
                  </dd>
                </div>
              </dl>

              <p className="text-muted -mt-1 text-xs">
                Vinculada el {formatDate(p.vinculadaEn, FECHA)}
                {p.archivadaEn && <> · archivada el {formatDate(p.archivadaEn, FECHA)}</>}
                {p.vinculacionesPrevias > 0 && (
                  <>
                    {" "}
                    · {p.vinculacionesPrevias === 1
                      ? "se vinculó una vez antes"
                      : `se vinculó ${p.vinculacionesPrevias} veces antes`}
                  </>
                )}
              </p>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
