import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Una fila de lista con un círculo de estado: lo que ya está hecho lleva el
 * visto en amarillo y lo que falta, un círculo punteado. Sirve para listas de
 * "lo de hoy" donde cada fila se entiende de un vistazo y tiene, a la derecha,
 * la acción que sigue.
 */
export function FilaEstado({
  hecho,
  titulo,
  detalle,
  accion,
  className,
}: {
  hecho: boolean;
  titulo: string;
  detalle: string;
  /** El botón o enlace de la derecha. */
  accion?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3 px-3 py-3", className)}>
      <span
        className={
          hecho
            ? "bg-honey-300 text-ink-700 flex size-10 shrink-0 items-center justify-center rounded-full"
            : "border-ink-700/25 text-muted flex size-10 shrink-0 items-center justify-center rounded-full border border-dashed dark:border-white/25"
        }
        aria-hidden
      >
        {hecho && <Check className="size-4" />}
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-base leading-snug font-medium">
          {titulo}
          <span className="sr-only">{hecho ? ": hecho" : ": pendiente"}</span>
        </p>
        <p className="text-muted mt-0.5 line-clamp-2 text-sm leading-snug">
          {detalle}
        </p>
      </div>

      {accion}
    </div>
  );
}
