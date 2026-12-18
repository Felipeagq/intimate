import Link from "next/link";
import { cn } from "@/lib/utils";
import { RANGOS, type Rango } from "@/server/modules/estadisticas";

/**
 * Periodo del dashboard: 7, 30 o 90 días. Son enlaces, no un estado de
 * cliente: el periodo queda en la URL y la página se puede recargar o compartir.
 */
export function SelectorRango({ actual }: { actual: Rango }) {
  return (
    <nav
      aria-label="Periodo"
      className="bg-ink-700/8 inline-flex rounded-lg p-0.5 dark:bg-white/10"
    >
      {RANGOS.map((r) => (
        <Link
          key={r}
          href={r === 30 ? "/admin" : `/admin?rango=${r}`}
          aria-current={r === actual ? "true" : undefined}
          className={cn(
            "inline-flex h-8 cursor-pointer items-center rounded-md px-3 text-sm whitespace-nowrap transition-colors duration-150 pointer-coarse:h-10",
            r === actual
              ? "bg-background font-medium shadow-sm"
              : "text-muted hover:text-foreground",
          )}
        >
          {r} días
        </Link>
      ))}
    </nav>
  );
}
