"use client";

import { useState, useTransition } from "react";
import { AlertCircle, Check, Clock, HandHeart } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { FilaEstado } from "@/components/ui/fila-estado";
import { registrarOracion } from "@/actions/app";

function MensajeError({ mensaje, className }: { mensaje: string; className?: string }) {
  return (
    <p
      role="alert"
      className={`flex items-start gap-2 text-sm text-red-700 dark:text-red-400 ${className ?? ""}`}
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      {mensaje}
    </p>
  );
}

/**
 * "Hoy oré". Es una sola pieza con dos formas, porque Inicio y Oración
 * necesitan lo mismo y antes eran dos componentes casi iguales:
 *
 *  - `fila`: una línea dentro de la lista "Hoy" de Inicio, con un toque.
 *  - `tarjeta`: la de la pantalla de Oración, que además deja anotar minutos.
 */
export function RegistrarOracion({
  yaRegistrado,
  variante = "tarjeta",
}: {
  yaRegistrado: boolean;
  variante?: "fila" | "tarjeta";
}) {
  const [registrado, setRegistrado] = useState(yaRegistrado);
  const [conMinutos, setConMinutos] = useState(false);
  const [minutos, setMinutos] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();

  const registrar = (m?: number) =>
    iniciar(async () => {
      setError(null);
      const r = await registrarOracion(m);
      if (r.ok) {
        setRegistrado(true);
        setConMinutos(false);
      } else {
        setError(r.error);
      }
    });

  if (variante === "fila") {
    return (
      <div>
        <FilaEstado
          hecho={registrado}
          titulo="Oración"
          detalle={
            registrado
              ? "Hoy ya oraste. Cuenta para tu racha."
              : "Sin registrar hoy."
          }
          accion={
            !registrado && (
              <Button
                size="sm"
                variant="secondary"
                className="min-w-0"
                loading={pendiente}
                onClick={() => registrar()}
              >
                Registrar
              </Button>
            )
          }
        />
        {error && <MensajeError mensaje={error} className="px-3 pb-3" />}
      </div>
    );
  }

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex items-center gap-3">
          <span
            className={
              registrado
                ? "bg-honey-300 text-ink-700 flex size-11 shrink-0 items-center justify-center rounded-2xl"
                : "bg-ink-700/10 text-muted flex size-11 shrink-0 items-center justify-center rounded-2xl dark:bg-white/10"
            }
            aria-hidden
          >
            {registrado ? (
              <Check className="size-5" />
            ) : (
              <HandHeart className="size-5" />
            )}
          </span>
          <div>
            <p className="text-lg leading-snug font-medium">
              {registrado ? "Hoy ya oraste" : "Hoy oré"}
            </p>
            <p className="text-muted text-sm">
              {registrado
                ? "Puedes añadir los minutos si quieres medirlos."
                : "Un toque. Los minutos son opcionales."}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setConMinutos((v) => !v)}
            aria-expanded={conMinutos}
          >
            <Clock className="size-4" aria-hidden />
            Minutos
          </Button>
          {!registrado && (
            <Button size="sm" onClick={() => registrar()} loading={pendiente}>
              Registrar
            </Button>
          )}
        </div>
      </div>

      {conMinutos && (
        <form
          className="border-ink-700/10 mt-4 flex flex-wrap items-end gap-3 border-t pt-4 dark:border-white/10"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number(minutos);
            if (Number.isFinite(n) && n > 0) registrar(n);
          }}
        >
          <Field htmlFor="minutos" label="¿Cuántos minutos?" className="max-w-40">
            <Input
              id="minutos"
              type="number"
              min={1}
              max={600}
              value={minutos}
              onChange={(e) => setMinutos(e.target.value)}
              placeholder="20"
            />
          </Field>
          <Button type="submit" loading={pendiente} disabled={!minutos}>
            Guardar
          </Button>
        </form>
      )}

      {error && <MensajeError mensaje={error} className="mt-3" />}
    </Card>
  );
}
