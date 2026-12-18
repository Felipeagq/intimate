"use client";

import { useState, useTransition } from "react";
import { Ban, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cambiarEstadoCuenta } from "@/actions/admin";

type Estado = "activa" | "suspendida" | "eliminación pendiente";

/**
 * Suspender, reactivar o marcar para eliminación desde la fila. El servidor
 * vuelve a comprobar el rol y deja el evento en auditoría; esto solo evita ir a
 * la ficha para lo más frecuente.
 */
export function AccionesFila({
  id,
  email,
  estado,
}: {
  id: string;
  email: string;
  estado: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();

  const cambiar = (nuevo: Estado) =>
    iniciar(async () => {
      setError(null);
      const r = await cambiarEstadoCuenta(id, nuevo);
      if (!r.ok) setError(r.error);
    });

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex justify-end gap-1">
        {estado === "activa" ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={pendiente}
            onClick={() => cambiar("suspendida")}
            aria-label={`Suspender ${email}`}
            title="Suspender"
          >
            <Ban className="size-4" aria-hidden />
          </Button>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            disabled={pendiente}
            onClick={() => cambiar("activa")}
            aria-label={`Reactivar ${email}`}
            title="Reactivar"
          >
            <RotateCcw className="size-4" aria-hidden />
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          disabled={pendiente}
          onClick={() => cambiar("eliminación pendiente")}
          aria-label={`Marcar ${email} para eliminación`}
          title="Marcar para eliminación"
        >
          <Trash2 className="size-4" aria-hidden />
        </Button>
      </div>
      {error && (
        <p role="alert" className="max-w-48 text-right text-xs text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
