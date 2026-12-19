import { EmptyState } from "@/components/ui/empty-state";
import { Sparkles } from "lucide-react";
import { TarjetaPromesa } from "./tarjeta-promesa";
import type { Promesa } from "./tipos";

/**
 * Las promesas que la pareja decidió compartir. Solo se leen: no hay acciones
 * y nada de lo que no compartió llega hasta aquí.
 */
export function BloquePromesasDePareja({
  nombrePareja,
  promesas,
}: {
  nombrePareja: string;
  promesas: Promesa[];
}) {
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2">
          <Sparkles className="text-accent size-5 shrink-0" aria-hidden />
          <h2 className="truncate text-2xl">Promesas de {nombrePareja}</h2>
        </div>
        <p className="text-muted mt-1.5 text-sm leading-relaxed">
          Lo que {nombrePareja} eligió compartir contigo, para que puedan orar
          juntos por ello.
        </p>
      </div>

      {promesas.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          titulo={`${nombrePareja} todavía no ha compartido promesas`}
          descripcion="Sus promesas son privadas. Cuando decida compartir alguna contigo, la verás aquí."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {promesas.map((p) => (
            <TarjetaPromesa key={p.id} promesa={p} />
          ))}
        </div>
      )}
    </div>
  );
}
