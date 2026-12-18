import { cn, formatDate } from "@/lib/utils";

const NIVELES = [
  { clase: "bg-ink-700/8 dark:bg-white/8", texto: "sin registro" },
  {
    clase: "bg-ink-700/15 dark:bg-white/15 ring-1 ring-dashed ring-ink-700/30",
    texto: "día de gracia",
  },
  { clase: "bg-honey-300", texto: "oraste" },
  { clase: "bg-honey-500", texto: "devocional completo" },
];

/** Cuántos días de los últimos cuatro meses tienen oración registrada. */
export function diasConRegistro(dias: { nivel: number }[]) {
  return dias.filter((d) => d.nivel >= 2).length;
}

/**
 * Los últimos cuatro meses día por día. No lleva tarjeta ni título propios:
 * la pantalla de Oración lo pone plegado dentro de "Tu constancia".
 */
export function MapaCalor({
  dias,
  constancia,
}: {
  dias: { fecha: string; nivel: number }[];
  constancia: number;
}) {
  const conRegistro = diasConRegistro(dias);

  return (
    <div>
      {conRegistro === 0 && (
        <p className="text-muted text-sm leading-relaxed">
          En cuanto registres tu primera oración, el mapa empieza a llenarse.
        </p>
      )}

      <div
        className="mt-3 grid grid-flow-col gap-1 overflow-x-auto pb-2"
        style={{ gridTemplateRows: "repeat(7, minmax(0, 1fr))" }}
        role="img"
        aria-label={`Mapa de constancia: ${constancia}% del mes con oración registrada.`}
      >
        {dias.map((d) => (
          <span
            key={d.fecha}
            title={`${formatDate(d.fecha)} · ${NIVELES[d.nivel].texto}`}
            className={cn("size-3.5 rounded-[4px]", NIVELES[d.nivel].clase)}
          />
        ))}
      </div>

      <ul className="text-muted mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
        {NIVELES.map((n) => (
          <li key={n.texto} className="flex items-center gap-1.5">
            <span className={cn("size-3 rounded-[4px]", n.clase)} aria-hidden />
            {n.texto}
          </li>
        ))}
      </ul>
    </div>
  );
}
