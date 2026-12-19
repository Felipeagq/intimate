"use client";

import { useEffect } from "react";
import { Sparkles } from "lucide-react";
import { marcarPromesasVistas } from "@/actions/app";
import { TarjetaPromesa } from "./tarjeta-promesa";
import type { Promesa } from "./tipos";

/**
 * Las promesas que la pareja decidió compartir. Solo se leen: no hay acciones
 * y nada de lo que no compartió llega hasta aquí. Quien lo usa decide no
 * pintarlo cuando no hay ninguna, para no sumar una sección vacía.
 *
 * Al abrirse con promesas nuevas, las da por vistas: apaga el aviso de la
 * pestaña y de la navegación.
 */
export function BloquePromesasDePareja({
  nombrePareja,
  promesas,
  nuevas,
}: {
  nombrePareja: string;
  promesas: Promesa[];
  nuevas: number;
}) {
  useEffect(() => {
    if (nuevas > 0) void marcarPromesasVistas();
  }, [nuevas]);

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

      <div className="grid gap-4 sm:grid-cols-2">
        {promesas.map((p) => (
          <TarjetaPromesa key={p.id} promesa={p} />
        ))}
      </div>
    </div>
  );
}
