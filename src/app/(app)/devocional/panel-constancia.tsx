import { ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { diasConRegistro, MapaCalor } from "./mapa-calor";

export type RachaPareja = { actual: number; masLarga: number };

export type MetricasConstancia = {
  constanciaDelMes: number;
  minutosEstaSemana: number;
  mapaCalor: { fecha: string; nivel: number }[];
};

/**
 * Las cifras de constancia y el mapa de cuatro meses, juntos y al final de la
 * pantalla de Devocionales: lo que se vuelve a abrir cada día son las peticiones, y
 * esto es para mirarlo de vez en cuando. El mapa va plegado.
 */
export function PanelConstancia({
  metricas,
  racha,
}: {
  metricas: MetricasConstancia;
  racha: RachaPareja | null;
}) {
  const conRegistro = diasConRegistro(metricas.mapaCalor);

  // La racha es solo de la pareja: sin pareja quedan las cifras personales.
  const cifras = [
    ...(racha
      ? [
          {
            etiqueta: "Racha de pareja",
            valor: racha.actual,
            unidad: racha.actual === 1 ? "día" : "días",
          },
          {
            etiqueta: "Mejor racha",
            valor: racha.masLarga,
            unidad: racha.masLarga === 1 ? "día" : "días",
          },
        ]
      : []),
    { etiqueta: "Este mes", valor: `${metricas.constanciaDelMes}%` },
    { etiqueta: "Esta semana", valor: metricas.minutosEstaSemana, unidad: "min" },
  ];

  return (
    <Card className="p-4 sm:p-5">
      <h2 className="text-xl">Tu constancia</h2>

      <dl
        className={`mt-3 grid gap-2 ${racha ? "grid-cols-4" : "grid-cols-2"}`}
      >
        {cifras.map((m) => (
          <div key={m.etiqueta} className="min-w-0">
            <dd className="flex flex-wrap items-baseline gap-x-1">
              <span className="font-display text-2xl leading-none sm:text-3xl">
                {m.valor}
              </span>
              {m.unidad && (
                <span className="text-muted text-[0.7rem]">{m.unidad}</span>
              )}
            </dd>
            <dt className="text-muted mt-1 text-xs leading-tight">
              {m.etiqueta}
            </dt>
          </div>
        ))}
      </dl>

      {racha && (
        <p className="text-muted mt-3 text-xs">
          Suma el día en que los dos oran. Un día de gracia por semana no rompe
          la racha.
        </p>
      )}

      <details className="group mt-1">
        <summary className="text-muted hover:text-foreground flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium transition-colors duration-200 [&::-webkit-details-marker]:hidden">
          <span>
            Últimos cuatro meses
            <span className="text-xs font-normal">
              {" · "}
              {conRegistro === 0
                ? "sin registros"
                : `${conRegistro} ${conRegistro === 1 ? "día" : "días"}`}
            </span>
          </span>
          <ChevronDown
            className="size-4 shrink-0 transition-transform duration-200 group-open:rotate-180"
            aria-hidden
          />
        </summary>
        <div className="pb-1">
          <MapaCalor
            dias={metricas.mapaCalor}
            constancia={metricas.constanciaDelMes}
          />
        </div>
      </details>
    </Card>
  );
}
