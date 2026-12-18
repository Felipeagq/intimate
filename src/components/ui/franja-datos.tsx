import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type DatoFranja = {
  valor: number | string;
  etiqueta: string;
  /** Texto pequeño junto al número: "días". */
  unidad?: string;
  icono?: LucideIcon;
};

/**
 * Unas pocas cifras en una sola línea, sin tarjeta: el resumen que se mira de
 * pasada (rachas, días juntos). Una tarjeta con icono encima de cada número
 * costaba el doble de alto para la misma información.
 */
export function FranjaDatos({
  datos,
  className,
}: {
  datos: DatoFranja[];
  className?: string;
}) {
  return (
    <ul
      className={cn(
        "divide-ink-700/10 flex divide-x dark:divide-white/10",
        className,
      )}
    >
      {datos.map(({ valor, etiqueta, unidad, icono: Icono }) => (
        <li key={etiqueta} className="min-w-0 flex-1 px-3 text-center">
          <p className="font-display flex items-baseline justify-center gap-1.5 text-2xl leading-none">
            {Icono && (
              <Icono
                className="text-accent size-4 shrink-0 self-center"
                aria-hidden
              />
            )}
            {valor}
            {unidad && (
              <span className="text-muted font-sans text-xs">{unidad}</span>
            )}
          </p>
          <p className="text-muted mt-1 text-xs leading-tight">{etiqueta}</p>
        </li>
      ))}
    </ul>
  );
}
