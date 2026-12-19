"use client";

import { useState, useTransition } from "react";
import { AlertCircle, Lock, Plus, Sparkles, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BotonAlternar } from "@/components/ui/boton-alternar";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { EmptyState } from "@/components/ui/empty-state";
import { BuscarPasaje } from "@/components/buscar-pasaje";
import {
  compartirPromesa,
  crearPromesa,
  marcarPromesaCumplida,
} from "@/actions/app";
import { TarjetaPromesa } from "./tarjeta-promesa";
import type { Promesa } from "./tipos";

/** Botones del pie de cada tarjeta: con menos relleno caben dos en una fila en 390 px. */
const BOTON_PIE = "min-w-0 px-2.5";

/**
 * El banco de promesas de la persona, dentro del espacio de pareja. Son
 * privadas: solo las ve su autora o autor, salvo las que decida compartir con
 * su pareja una por una. `nombrePareja` solo llega si hay pareja activa; sin
 * ella no hay con quién compartir y el interruptor no aparece.
 */
export function BloquePromesas({
  promesas,
  total,
  cumplidas,
  nombrePareja,
}: {
  promesas: Promesa[];
  total: number;
  cumplidas: number;
  nombrePareja?: string;
}) {
  const [formulario, setFormulario] = useState(false);
  const [citaNueva, setCitaNueva] = useState("");
  const [textoNuevo, setTextoNuevo] = useState("");
  const [cumpliendo, setCumpliendo] = useState<string | null>(null);
  const [compartiendo, setCompartiendo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();

  const guardar = (datos: FormData) =>
    iniciar(async () => {
      setError(null);
      const etiquetas = String(datos.get("etiquetas") ?? "")
        .split(",")
        .map((e) => e.trim())
        .filter(Boolean);

      const r = await crearPromesa({
        cita: String(datos.get("cita") ?? ""),
        texto: String(datos.get("texto") ?? ""),
        contexto: String(datos.get("contexto") ?? "") || undefined,
        etiquetas,
      });

      if (r.ok) {
        setFormulario(false);
        setCitaNueva("");
        setTextoNuevo("");
      } else {
        setError(r.error);
      }
    });

  const cumplir = (id: string, datos: FormData) =>
    iniciar(async () => {
      setError(null);
      const r = await marcarPromesaCumplida(
        id,
        String(datos.get("testimonio") ?? "") || undefined,
      );
      if (r.ok) setCumpliendo(null);
      else setError(r.error);
    });

  const cambiarCompartida = (id: string, compartir: boolean) =>
    iniciar(async () => {
      setError(null);
      const r = await compartirPromesa(id, compartir);
      if (r.ok) setCompartiendo(null);
      else setError(r.error);
    });

  const encabezado = (
    <div>
      <div className="flex items-center gap-2">
        <Sparkles className="text-accent size-5 shrink-0" aria-hidden />
        <h2 className="truncate text-2xl">Tu banco de promesas</h2>
      </div>
      <p className="text-muted mt-1.5 text-sm leading-relaxed">
        Lo que Dios te ha dicho, con el contexto de cuándo lo recibiste.{" "}
        <span className="inline-flex items-center gap-1">
          <Lock className="size-3 shrink-0" aria-hidden />
          {nombrePareja
            ? `Privadas, salvo las que compartas con ${nombrePareja}.`
            : "Solo tú las ves."}
        </span>
      </p>
    </div>
  );

  if (promesas.length === 0 && !formulario) {
    return (
      <div className="space-y-4">
        {encabezado}
      <EmptyState
        icon={Sparkles}
        titulo="Todavía no has guardado ninguna promesa"
        descripcion="Empieza por el versículo que Dios usó contigo esta temporada. Anota también qué estabas atravesando: eso es lo que le da peso cuando lo relees dentro de un año."
        accion={
          <Button onClick={() => setFormulario(true)}>
            <Plus className="size-4" aria-hidden />
            Guardar la primera
          </Button>
        }
      />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {encabezado}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Card className="flex flex-wrap items-center gap-6 p-5">
          <div>
            <p className="font-display text-3xl">{total}</p>
            <p className="text-muted text-sm">guardadas</p>
          </div>
          <div className="bg-ink-700/10 h-10 w-px dark:bg-white/10" aria-hidden />
          <div>
            <p className="font-display text-3xl">{cumplidas}</p>
            <p className="text-muted text-sm">cumplidas</p>
          </div>
        </Card>

        <BotonAlternar
          abierto={formulario}
          onClick={() => setFormulario((v) => !v)}
          etiqueta="Nueva promesa"
        />
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 text-sm text-red-700 dark:text-red-400"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      {formulario && (
        <Card className="p-6">
          <form action={guardar} className="space-y-4">
            <Field htmlFor="cita" label="Cita bíblica">
              <Input
                id="cita"
                name="cita"
                required
                maxLength={80}
                value={citaNueva}
                onChange={(e) => setCitaNueva(e.target.value)}
                placeholder="Jeremías 29:11"
              />
            </Field>
            <BuscarPasaje
              referencia={citaNueva}
              uso="promesa"
              onEncontrado={(p) => {
                setCitaNueva(p.referencia);
                setTextoNuevo(p.texto);
              }}
            />
            <Field htmlFor="texto" label="Texto del versículo">
              <Textarea
                id="texto"
                name="texto"
                required
                maxLength={2000}
                className="min-h-24"
                value={textoNuevo}
                onChange={(e) => setTextoNuevo(e.target.value)}
              />
            </Field>
            <Field
              htmlFor="contexto"
              label="¿Qué estabas atravesando?"
              hint="Opcional, pero es lo que le da peso"
            >
              <Textarea
                id="contexto"
                name="contexto"
                maxLength={2000}
                className="min-h-24"
              />
            </Field>
            <Field
              htmlFor="etiquetas"
              label="Etiquetas"
              hint="Separadas por comas"
            >
              <Input
                id="etiquetas"
                name="etiquetas"
                placeholder="dirección, futuro"
              />
            </Field>
            <Button type="submit" loading={pendiente}>
              Guardar promesa
            </Button>
          </form>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {promesas.map((p) => (
          <TarjetaPromesa
            key={p.id}
            promesa={p}
            estado={
              p.compartida && nombrePareja ? (
                <Badge tone="info">
                  <Users className="size-3" aria-hidden />
                  Con {nombrePareja}
                </Badge>
              ) : null
            }
            formulario={
              <>
                {cumpliendo === p.id && (
                  <form
                    action={(datos) => cumplir(p.id, datos)}
                    className="border-ink-700/10 mt-4 border-t pt-4 dark:border-white/10"
                  >
                    <Field
                      htmlFor={`testimonio-${p.id}`}
                      label="¿Qué pasó?"
                      hint={
                        p.compartida && nombrePareja
                          ? `Opcional. ${nombrePareja} lo verá`
                          : "Opcional"
                      }
                    >
                      <Textarea
                        id={`testimonio-${p.id}`}
                        name="testimonio"
                        className="min-h-20"
                      />
                    </Field>
                    <div className="mt-3 flex gap-2">
                      <Button type="submit" size="sm" loading={pendiente}>
                        Marcar cumplida
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setCumpliendo(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </form>
                )}

                {compartiendo === p.id && nombrePareja && (
                  <div
                    role="group"
                    aria-label={`Compartir con ${nombrePareja}`}
                    className="border-ink-700/10 mt-4 border-t pt-4 dark:border-white/10"
                  >
                    <p className="text-sm leading-relaxed">
                      <strong className="font-medium">
                        ¿Compartir esta promesa con {nombrePareja}?
                      </strong>{" "}
                      Verá la cita, el versículo, lo que estabas atravesando y
                      el testimonio si lo escribes. Puedes dejar de compartirla
                      cuando quieras.
                    </p>
                    <div className="mt-3 flex gap-2">
                      <Button
                        size="sm"
                        loading={pendiente}
                        onClick={() => cambiarCompartida(p.id, true)}
                      >
                        Compartir
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setCompartiendo(null)}
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                )}
              </>
            }
            acciones={
              <>
                {nombrePareja &&
                  (p.compartida ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      className={BOTON_PIE}
                      disabled={pendiente}
                      onClick={() => cambiarCompartida(p.id, false)}
                    >
                      Dejar de compartir
                    </Button>
                  ) : (
                    compartiendo !== p.id && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className={BOTON_PIE}
                        onClick={() => {
                          setCumpliendo(null);
                          setCompartiendo(p.id);
                        }}
                      >
                        Compartir
                      </Button>
                    )
                  ))}
                {!p.cumplida && cumpliendo !== p.id && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className={BOTON_PIE}
                    onClick={() => {
                      setCompartiendo(null);
                      setCumpliendo(p.id);
                    }}
                  >
                    Marcar cumplida
                  </Button>
                )}
              </>
            }
          />
        ))}
      </div>
    </div>
  );
}
