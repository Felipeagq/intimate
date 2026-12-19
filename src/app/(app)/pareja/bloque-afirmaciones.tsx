"use client";

import { useState } from "react";
import { Heart, MessageCircleHeart, Quote } from "lucide-react";
import { Card } from "@/components/ui/card";
import { BotonAlternar } from "@/components/ui/boton-alternar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { TextoEnriquecido } from "@/components/texto-enriquecido";
import { cn, formatDate } from "@/lib/utils";
import { alternarFavorita, enviarAfirmacion } from "@/actions/app";
import type { Afirmacion, Correr } from "./tipos";

export function BloqueAfirmaciones({
  afirmaciones,
  nombrePareja,
  pendiente,
  correr,
}: {
  afirmaciones: Afirmacion[];
  nombrePareja: string;
  pendiente: boolean;
  correr: Correr;
}) {
  const [formulario, setFormulario] = useState(false);
  const [mensaje, setMensaje] = useState("");

  // Las de los dos en una sola lista. Las favoritas (solo se marcan las que
  // te escribieron) van primero; el resto conserva el orden en que llegan.
  const lista = [...afirmaciones].sort(
    (a, b) => Number(b.favorita) - Number(a.favorita),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <MessageCircleHeart className="text-accent size-5 shrink-0" aria-hidden />
          <h2 className="text-2xl leading-tight">Palabras de afirmación</h2>
        </div>
        <BotonAlternar
          abierto={formulario}
          onClick={() => setFormulario((v) => !v)}
          etiqueta="Escribir"
        />
      </div>

      {formulario && (
        <Card className="p-5 sm:p-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (mensaje.trim().length < 2) return;
              correr(async () => {
                const r = await enviarAfirmacion(mensaje);
                if (r.ok) {
                  setMensaje("");
                  setFormulario(false);
                }
                return r;
              });
            }}
          >
            <p id="etiqueta-afirmacion" className="mb-2 text-sm font-medium">
              Para {nombrePareja}
            </p>
            <Textarea
              aria-labelledby="etiqueta-afirmacion"
              maxLength={1000}
              value={mensaje}
              placeholder="Algo concreto que admiras, agradeces o viste esta semana…"
              onChange={(e) => setMensaje(e.target.value)}
            />
            <Button
              type="submit"
              className="mt-4"
              loading={pendiente}
              disabled={mensaje.trim().length < 2}
            >
              Enviar
            </Button>
          </form>
        </Card>
      )}

      {lista.length === 0 ? (
        <Card className="p-8 text-center">
          <MessageCircleHeart className="text-muted mx-auto size-6" aria-hidden />
          <p className="mt-3 font-medium">
            Todavía no hay palabras de afirmación
          </p>
          <p className="text-muted mx-auto mt-2 max-w-sm text-sm leading-relaxed">
            Decir en voz alta lo que uno ve en el otro cuesta poco y pesa mucho.
          </p>
          {!formulario && (
            <Button className="mt-5" onClick={() => setFormulario(true)}>
              Escribir la primera
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {lista.map((a) => (
            <Card
              key={a.id}
              className={cn(
                "flex flex-col p-5",
                a.favorita && "ring-honey-500/50 bg-honey-300/10 ring-1",
              )}
            >
              <Quote
                className="text-accent size-5 shrink-0 opacity-70"
                aria-hidden
              />
              <TextoEnriquecido className="mt-2 flex-1" markdown={a.mensaje} />

              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-muted text-xs">
                  <span className="text-foreground font-medium">
                    {a.mia ? "Tú" : nombrePareja}
                  </span>{" "}
                  · {formatDate(a.createdAt)}
                </p>
                {!a.mia && (
                  <button
                    type="button"
                    disabled={pendiente}
                    onClick={() => correr(() => alternarFavorita(a.id))}
                    aria-label={
                      a.favorita ? "Quitar de favoritas" : "Marcar como favorita"
                    }
                    aria-pressed={a.favorita}
                    className="-m-2.5 flex size-11 cursor-pointer items-center justify-center"
                  >
                    <Heart
                      className={
                        a.favorita
                          ? "text-accent size-5 fill-current"
                          : "text-muted size-5"
                      }
                      aria-hidden
                    />
                  </button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
