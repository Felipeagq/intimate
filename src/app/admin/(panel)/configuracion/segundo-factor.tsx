"use client";

import { useState, useTransition } from "react";
import { AlertCircle, ShieldCheck, ShieldOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { cambiarSegundoFactor } from "@/actions/ajustes-panel";

/**
 * Interruptor del segundo factor del panel. El cambio vale para todo el equipo
 * y se aplica de inmediato: quien lo encienda y tenga cuentas sin configurar
 * verá que esas personas pasan por la configuración al entrar.
 */
export function SegundoFactor({
  obligatorio,
  conFactor,
  total,
}: {
  obligatorio: boolean;
  /** Cuántas cuentas del equipo ya lo tienen configurado. */
  conFactor: number;
  total: number;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();

  const cambiar = () =>
    iniciar(async () => {
      setError(null);
      const r = await cambiarSegundoFactor(!obligatorio);
      if (!r.ok) setError(r.error);
    });

  const sinConfigurar = total - conFactor;
  const Icono = obligatorio ? ShieldCheck : ShieldOff;

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <Icono
            className={cn(
              "mt-0.5 size-5 shrink-0",
              obligatorio ? "text-accent" : "text-muted",
            )}
            aria-hidden
          />
          <div className="min-w-0">
            <p id="mfa-etiqueta" className="font-medium">
              Exigir segundo factor
            </p>
            <p id="mfa-ayuda" className="text-muted mt-1 text-sm leading-relaxed">
              {obligatorio
                ? "Todo el equipo entra con contraseña y un código de su app de autenticación."
                : "Ahora basta la contraseña para entrar al panel."}
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={obligatorio}
          aria-labelledby="mfa-etiqueta"
          aria-describedby="mfa-ayuda"
          disabled={pendiente}
          onClick={cambiar}
          className={cn(
            "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200",
            "focus-visible:ring-honey-500 outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60",
            obligatorio ? "bg-honey-500" : "bg-ink-700/25 dark:bg-white/25",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform duration-200",
              obligatorio && "translate-x-5",
            )}
          />
        </button>
      </div>

      <p className="text-muted mt-3 text-sm tabular-nums">
        {conFactor} de {total} {total === 1 ? "cuenta lo tiene" : "cuentas lo tienen"} configurado.
        {!obligatorio && sinConfigurar > 0 && (
          <>
            {" "}
            Si lo enciendes,{" "}
            {sinConfigurar === 1
              ? "la cuenta que falta lo configurará"
              : `las ${sinConfigurar} cuentas que faltan lo configurarán`}{" "}
            al entrar.
          </>
        )}
      </p>

      {error && (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2 text-sm text-red-700 dark:text-red-400"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}
