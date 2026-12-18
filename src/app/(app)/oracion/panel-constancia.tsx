import { CalendarCheck, ChevronDown, Clock, Flame, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";
import { diasConRegistro, MapaCalor } from "./mapa-calor";

export type MetricasConstancia = {
  racha: number;
  masLarga: number;
  constanciaDelMes: number;
  minutosEstaSemana: number;
  mapaCalor: { fecha: string; nivel: number }[];
};

/**
 * Las cifras de constancia y el mapa de cuatro meses, juntos y al final de la
 * pantalla de Oración: lo que se vuelve a abrir cada día son las peticiones, y
 * esto es para mirarlo de vez en cuando. El mapa va plegado.
 */
export function PanelConstancia({ metricas }: { metricas: MetricasConstancia }) {
  const conRegistro = diasConRegistro(metricas.mapaCalor);

  const cifras = [
    {
      icono: Flame,
      etiqueta: "Racha actual",
      valor: metricas.racha,
      unidad: metricas.racha === 1 ? "día" : "días",
      destacada: true,
    },
    {
      icono: Trophy,
      etiqueta: "Racha más larga",
      valor: metricas.masLarga,
      unidad: metricas.masLarga === 1 ? "día" : "días",
    },
    {
      icono: CalendarCheck,
      etiqueta: "Constancia del mes",
      valor: `${metricas.constanciaDelMes}%`,
    },
    {
      icono: Clock,
      etiqueta: "Minutos esta semana",
      valor: metricas.minutosEstaSemana,
      unidad: "min",
    },
  ];

  return (
    <Card className="p-3 sm:p-4">
      <h2 className="px-1.5 pt-1 pb-2 text-xl">Tu constancia</h2>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {cifras.map((m) => (
          <div
            key={m.etiqueta}
            className={
              m.destacada
                ? "bg-honey-300/25 rounded-2xl p-3 dark:bg-white/8"
                : "bg-ink-700/6 rounded-2xl p-3 dark:bg-white/6"
            }
          >
            <dt className="text-muted flex items-center gap-1.5 text-xs leading-tight">
              <m.icono
                className={m.destacada ? "text-accent size-4" : "size-4"}
                aria-hidden
              />
              {m.etiqueta}
            </dt>
            <dd className="mt-1.5 flex items-baseline gap-1">
              <span className="font-display text-3xl leading-none">
                {m.valor}
              </span>
              {m.unidad && (
                <span className="text-muted text-xs">{m.unidad}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>

      <details className="group mt-1">
        <summary className="text-muted hover:text-foreground flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-1.5 text-sm font-medium transition-colors duration-200 [&::-webkit-details-marker]:hidden">
          <span>
            Últimos cuatro meses
            <span className="block text-xs font-normal">
              {conRegistro === 0
                ? "Sin registros todavía"
                : `${conRegistro} ${conRegistro === 1 ? "día" : "días"} con registro`}
            </span>
          </span>
          <ChevronDown
            className="size-4 shrink-0 transition-transform duration-200 group-open:rotate-180"
            aria-hidden
          />
        </summary>
        <div className="px-1.5 pb-1">
          <MapaCalor
            dias={metricas.mapaCalor}
            constancia={metricas.constanciaDelMes}
          />
        </div>
      </details>
    </Card>
  );
}
