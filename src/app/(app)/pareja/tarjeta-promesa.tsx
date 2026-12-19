import { Check, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import type { Promesa } from "./tipos";

/**
 * Una promesa tal como se lee: cita, versículo, contexto y testimonio. La
 * usan igual las propias y las que la pareja compartió; lo que cambia son
 * las piezas que se le enchufan (el formulario y las acciones del pie).
 */
export function TarjetaPromesa({
  promesa: p,
  formulario,
  estado,
  acciones,
}: {
  promesa: Promesa;
  /** Entre el testimonio y el pie: "¿Qué pasó?", la confirmación de compartir. */
  formulario?: React.ReactNode;
  /** Junto a la fecha y las etiquetas: p. ej. la insignia "Compartida". */
  estado?: React.ReactNode;
  /** Botones al final del pie. Las promesas ajenas no los llevan. */
  acciones?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="text-accent text-sm font-medium">{p.cita}</p>
        {p.cumplida ? (
          <Badge tone="success">
            <Check className="size-3" aria-hidden />
            Cumplida
          </Badge>
        ) : (
          <Badge tone="neutral">Esperando</Badge>
        )}
      </div>

      <blockquote className="mt-3 flex-1">
        <p className="font-display text-lg leading-relaxed">“{p.texto}”</p>
      </blockquote>

      {p.contexto && (
        <p className="text-muted mt-4 text-sm leading-relaxed">{p.contexto}</p>
      )}

      {p.cumplida && p.testimonio && (
        <div className="bg-honey-300/30 mt-4 rounded-2xl p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium tracking-wide uppercase">
            <Sparkles className="size-3" aria-hidden />
            Testimonio
          </p>
          <p className="mt-1.5 text-sm leading-relaxed">{p.testimonio}</p>
        </div>
      )}

      {formulario}

      <div className="border-ink-700/10 mt-4 flex flex-wrap items-center gap-2 border-t pt-4 dark:border-white/10">
        <span className="text-muted text-xs">
          {formatDate(p.createdAt, {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </span>
        {p.etiquetas.map((e) => (
          <Badge key={e} tone="neutral" className="text-[0.65rem]">
            {e}
          </Badge>
        ))}
        {estado}
        {acciones && (
          <div className="ml-auto flex flex-wrap items-center gap-1">
            {acciones}
          </div>
        )}
      </div>
    </Card>
  );
}
