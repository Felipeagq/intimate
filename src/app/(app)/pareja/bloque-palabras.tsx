"use client";

import { cn } from "@/lib/utils";
import { BloqueAfirmaciones } from "./bloque-afirmaciones";
import { BloquePromesas } from "./bloque-promesas";
import { BloquePromesasDePareja } from "./bloque-promesas-de-pareja";
import type { Afirmacion, Correr, Promesa, VistaPalabras } from "./tipos";

/**
 * "Palabras y promesas": lo que se dicen los dos y lo que Dios le ha dicho a
 * cada uno. Un selector pequeño alterna entre Palabras, las promesas propias
 * y las que la pareja compartió; es deliberadamente más discreto que las
 * pestañas de afuera y que las de adentro de Palabras, para que no se lea
 * como un tercer nivel de pestañas.
 */
export function BloquePalabras({
  vista,
  alCambiar,
  afirmaciones,
  nombrePareja,
  promesas,
  totalPromesas,
  promesasCumplidas,
  promesasDeLaPareja,
  pendiente,
  correr,
}: {
  vista: VistaPalabras;
  alCambiar: (vista: VistaPalabras) => void;
  afirmaciones: Afirmacion[];
  nombrePareja: string;
  promesas: Promesa[];
  totalPromesas: number;
  promesasCumplidas: number;
  promesasDeLaPareja: Promesa[];
  pendiente: boolean;
  correr: Correr;
}) {
  const opciones: { id: VistaPalabras; etiqueta: string; cuenta?: number }[] = [
    { id: "palabras", etiqueta: "Palabras" },
    { id: "promesas", etiqueta: "Mis promesas" },
    {
      id: "de-pareja",
      etiqueta: `De ${nombrePareja}`,
      cuenta: promesasDeLaPareja.length,
    },
  ];

  return (
    <div className="space-y-4">
      <div
        role="group"
        aria-label="Qué ver"
        className="bg-ink-700/6 inline-flex max-w-full rounded-xl p-0.5 dark:bg-white/8"
      >
        {opciones.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={vista === o.id}
            onClick={() => alCambiar(o.id)}
            className={cn(
              "inline-flex min-h-10 min-w-0 cursor-pointer items-center gap-1.5 rounded-[0.6rem] px-3.5 text-sm font-medium transition-colors duration-200 sm:px-4",
              vista === o.id
                ? "bg-background text-foreground shadow-sm"
                : "text-muted hover:text-foreground",
            )}
          >
            <span className="truncate">{o.etiqueta}</span>
            {o.cuenta ? (
              <span className="text-muted text-xs tabular-nums">{o.cuenta}</span>
            ) : null}
          </button>
        ))}
      </div>

      {vista === "palabras" ? (
        <BloqueAfirmaciones
          afirmaciones={afirmaciones}
          nombrePareja={nombrePareja}
          pendiente={pendiente}
          correr={correr}
        />
      ) : vista === "promesas" ? (
        <BloquePromesas
          promesas={promesas}
          total={totalPromesas}
          cumplidas={promesasCumplidas}
          nombrePareja={nombrePareja}
        />
      ) : (
        <BloquePromesasDePareja
          nombrePareja={nombrePareja}
          promesas={promesasDeLaPareja}
        />
      )}
    </div>
  );
}
