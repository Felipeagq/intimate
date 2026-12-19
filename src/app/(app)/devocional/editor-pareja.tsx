"use client";

import { useState, useTransition } from "react";
import { Check, Lock, Plus, Save } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/field";
import { TextoEnriquecido } from "@/components/texto-enriquecido";
import { aTextoPlano } from "@/lib/texto-plano";
import { Mensaje } from "./mensaje";
import { CamposPasaje } from "./pasaje-campos";
import {
  crearDevocionalDePareja,
  guardarRespuestaDevocional,
} from "@/actions/app";

export type DevocionalPareja = {
  id: string;
  fechaLocal: string;
  pasaje: string;
  titulo: string | null;
  textoPasaje: string | null;
  elegidoPorMi: boolean;
  miRespuesta: string | null;
  respuestaPareja: string | null;
  yoRespondi: boolean;
  parejaRespondio: boolean;
  revelado: boolean;
};

/**
 * Elegir el pasaje del día. Cualquiera de los dos puede proponerlo, y solo
 * cabe uno por día: el servidor rechaza el segundo con un mensaje.
 *
 * Todo va en una tarjeta: el pasaje, una línea de aviso y el botón. El título
 * es opcional y queda plegado hasta que alguien lo pide.
 */
export function FormularioPasajePareja({
  alCrear,
}: {
  /** Si se pasa, la pantalla navega al devocional creado. */
  alCrear?: (id: string) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [conTitulo, setConTitulo] = useState(false);
  const [pendiente, iniciar] = useTransition();

  const crear = (datos: FormData) =>
    iniciar(async () => {
      setError(null);
      const r = await crearDevocionalDePareja({
        pasaje: String(datos.get("pasaje") ?? ""),
        titulo: String(datos.get("titulo") ?? "") || undefined,
        textoPasaje: String(datos.get("texto") ?? "") || undefined,
      });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      if (alCrear && r.datos) alCrear(r.datos.id);
    });

  return (
    <form action={crear} className="max-w-xl">
      <Card className="space-y-3 p-5 sm:p-6">
        <CamposPasaje placeholder="Eclesiastés 4:9-12" />

        {conTitulo ? (
          <Input
            id="titulo"
            name="titulo"
            aria-label="Título"
            maxLength={120}
            placeholder="Título (opcional)"
            autoFocus
          />
        ) : (
          <button
            type="button"
            onClick={() => setConTitulo(true)}
            className="text-accent inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-medium underline"
          >
            <Plus className="size-3.5" aria-hidden />
            Añadir un título
          </button>
        )}

        <p className="text-muted flex items-center gap-1.5 text-xs">
          <Lock className="size-3 shrink-0" aria-hidden />
          Las respuestas se revelan cuando los dos escriban.
        </p>

        <div>
          <Button type="submit" loading={pendiente} className="w-full sm:w-auto">
            Empezar
          </Button>
          <Mensaje error={error} />
        </div>
      </Card>
    </form>
  );
}

/**
 * Un devocional de pareja ya creado: el pasaje, lo que escribí yo y —solo
 * cuando los dos escribieron— lo que escribió el otro. El texto de la pareja
 * ni siquiera llega al navegador antes del revelado.
 */
export function DevocionalParejaDetalle({
  devocional,
  nombrePareja,
  esDeHoy = true,
}: {
  devocional: DevocionalPareja;
  nombrePareja: string;
  esDeHoy?: boolean;
}) {
  const [respuesta, setRespuesta] = useState(
    aTextoPlano(devocional.miRespuesta ?? ""),
  );
  const [guardado, setGuardado] = useState(devocional.yoRespondi);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();

  const guardar = () =>
    iniciar(async () => {
      setError(null);
      const r = await guardarRespuestaDevocional(devocional.id, respuesta);
      if (r.ok) setGuardado(true);
      else setError(r.error);
    });

  return (
    <div className="space-y-4">
      <Card className="p-5 sm:p-6">
        <h2 className="text-2xl leading-tight">
          {devocional.titulo ?? devocional.pasaje}
        </h2>
        {devocional.titulo && (
          <p className="text-accent mt-1 text-sm font-medium">
            {devocional.pasaje}
          </p>
        )}

        {devocional.textoPasaje && (
          <blockquote className="border-honey-500 mt-4 border-l-2 pl-4">
            <p className="font-display text-lg leading-relaxed">
              {devocional.textoPasaje}
            </p>
          </blockquote>
        )}

        <Textarea
          aria-label="Lo que Dios te dijo"
          className="mt-5 min-h-32"
          maxLength={4000}
          value={respuesta}
          placeholder="Lo que Dios te dijo. Una frase honesta basta."
          onChange={(e) => {
            setRespuesta(e.target.value);
            setGuardado(false);
          }}
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Button
            onClick={guardar}
            loading={pendiente}
            disabled={!respuesta.trim() || guardado}
          >
            {guardado ? (
              <Check className="size-4" aria-hidden />
            ) : (
              <Save className="size-4" aria-hidden />
            )}
            {guardado ? "Guardado" : "Guardar"}
          </Button>

          {!devocional.revelado && (
            <p className="text-muted flex items-center gap-1.5 text-xs">
              <Lock className="size-3 shrink-0" aria-hidden />
              Se revela cuando los dos escriban
            </p>
          )}
        </div>

        {!esDeHoy && (
          <p className="text-muted mt-3 text-xs">
            De otro día: no cuenta para la racha de hoy.
          </p>
        )}

        <Mensaje error={error} />
      </Card>

      {devocional.revelado && (
        <Card className="p-5 sm:p-6">
          <p className="text-sm font-medium">{nombrePareja}</p>
          <TextoEnriquecido
            className="mt-2"
            markdown={devocional.respuestaPareja ?? ""}
          />
        </Card>
      )}
    </div>
  );
}
