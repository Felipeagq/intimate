"use client";

import { User, Users } from "lucide-react";
import { cn } from "@/lib/utils";

type Tono = "neutral" | "honey" | "success" | "warning";
export type EstadoTipo = { texto: string; tono: Tono };

export type Tipo = "personal" | "pareja";

const OPCIONES = {
  personal: {
    titulo: "Personal",
    ayuda: "A solas con Dios",
    icono: User,
  },
  pareja: {
    titulo: "En pareja",
    ayuda: "Un pasaje, dos respuestas",
    icono: Users,
  },
} as const;

/**
 * La marca de estado de cada opción, para verla sin ocupar una segunda línea.
 * Lo que te toca a ti va lleno; lo que espera a tu pareja, vacío; lo ya hecho,
 * en verde. El texto completo lo lee quien usa lector y se ve desde `sm`.
 */
function Marca({ tono }: { tono: Tono }) {
  if (tono === "neutral") return null;
  return (
    <span
      aria-hidden
      className={cn(
        "size-2.5 shrink-0 rounded-full",
        tono === "honey" && "bg-amber-600",
        tono === "warning" && "ring-2 ring-amber-600 ring-inset",
        tono === "success" && "bg-emerald-600",
      )}
    />
  );
}

/**
 * Elegir entre devocional personal y de pareja: un control segmentado de una
 * sola línea. Antes eran dos tarjetas de 64 px con una explicación cada una.
 */
export function SelectorTipo({
  valor,
  onCambiar,
  orden = ["personal", "pareja"],
  estados,
  className,
}: {
  valor: Tipo;
  onCambiar: (tipo: Tipo) => void;
  orden?: Tipo[];
  /** Si se pasa, cada opción marca en qué punto va hoy. */
  estados?: Record<Tipo, EstadoTipo>;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Tipo de devocional"
      className={cn("glass grid max-w-md grid-cols-2 gap-1 p-1 sm:max-w-xl", className)}
    >
      {orden.map((tipo) => {
        const { titulo, ayuda, icono: Icono } = OPCIONES[tipo];
        const activo = valor === tipo;
        const estado = estados?.[tipo];
        return (
          <button
            key={tipo}
            type="button"
            role="radio"
            aria-checked={activo}
            onClick={() => onCambiar(tipo)}
            className={cn(
              "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl px-3 text-sm font-medium transition-colors duration-200",
              activo
                ? "bg-honey-300 text-ink-700"
                : "text-muted hover:text-foreground",
            )}
          >
            <Icono className="size-4 shrink-0" aria-hidden />
            <span>{titulo}</span>
            {estado ? (
              <>
                <Marca tono={estado.tono} />
                <span className="sr-only">: {estado.texto}</span>
                <span
                  className={cn(
                    "hidden min-w-0 truncate text-xs font-normal sm:inline",
                    activo ? "text-ink-700/80" : "text-muted",
                  )}
                >
                  {estado.texto}
                </span>
              </>
            ) : (
              <span
                className={cn(
                  "hidden min-w-0 truncate text-xs font-normal sm:inline",
                  activo ? "text-ink-700/80" : "text-muted",
                )}
              >
                {ayuda}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
