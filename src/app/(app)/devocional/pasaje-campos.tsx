"use client";

import { useRef, useState, useTransition } from "react";
import { Check, Loader2, Pencil, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/field";
import { buscarPasaje } from "@/actions/biblia";

/**
 * El pasaje y su texto, para los formularios de devocional. No lleva tarjeta:
 * el formulario que lo usa la pone, para que pasaje, aviso y botón queden en
 * una sola en vez de repartirse en tres.
 *
 * El texto se trae solo al salir del campo del pasaje, siempre que todavía no
 * haya texto: si la persona ya escribió o editó algo, no se le pisa. Los
 * campos llevan `name` para que el formulario los lea con FormData.
 */
export function CamposPasaje({ placeholder }: { placeholder: string }) {
  const [pasaje, setPasaje] = useState("");
  const [texto, setTexto] = useState("");
  const [editando, setEditando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [traduccion, setTraduccion] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();
  // Última cita consultada: evita repetir la misma petición al volver al campo.
  const consultada = useRef("");

  // `forzar` es el botón: lo pidió la persona, así que se vuelve a consultar
  // aunque la cita sea la misma y se reemplaza el texto que hubiera.
  const traer = (referencia: string, forzar = false) => {
    const limpia = referencia.trim();
    if (!limpia || (!forzar && limpia === consultada.current)) return;
    consultada.current = limpia;

    iniciar(async () => {
      setError(null);
      const r = await buscarPasaje(limpia, "devocional");
      if (r.ok) {
        setPasaje(r.referencia);
        setTexto(r.texto);
        setTraduccion(r.traduccion);
      } else {
        // Se permite reintentar con la misma cita.
        consultada.current = "";
        setError(r.error);
      }
    });
  };

  return (
    <div>
      <h2 className="text-lg">Pasaje</h2>
      <p className="text-muted mb-3 text-sm leading-relaxed">
        ¿Qué vas a leer hoy? Escribe la cita y busca el texto.
      </p>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="pasaje"
          name="pasaje"
          aria-label="Cita del pasaje"
          required
          maxLength={120}
          value={pasaje}
          onChange={(e) => setPasaje(e.target.value)}
          onBlur={(e) => {
            // Solo se trae solo si aún no hay texto que proteger.
            if (!texto.trim()) traer(e.target.value);
          }}
          onKeyDown={(e) => {
            // Enter busca el texto en lugar de enviar el formulario entero.
            if (e.key === "Enter") {
              e.preventDefault();
              traer(pasaje, true);
            }
          }}
          placeholder={placeholder}
          className="sm:flex-1"
        />
        <Button
          type="button"
          variant="secondary"
          loading={pendiente}
          disabled={!pasaje.trim()}
          onClick={() => traer(pasaje, true)}
        >
          <Search className="size-4" aria-hidden />
          Buscar texto
        </Button>
      </div>
      <input type="hidden" name="texto" value={texto} />

      <div aria-live="polite" className="text-xs [&:not(:empty)]:mt-2">
        {pendiente ? (
          <p className="text-muted flex items-center gap-1.5">
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
            Buscando el texto…
          </p>
        ) : traduccion && texto && !editando ? (
          <p className="text-muted flex items-center gap-1.5">
            <Check
              className="size-3.5 text-emerald-700 dark:text-emerald-400"
              aria-hidden
            />
            {traduccion} · dominio público
          </p>
        ) : null}
      </div>
      {error && (
        <p role="alert" className="mt-1 text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}

      {editando ? (
        <Textarea
          aria-label="Texto del pasaje"
          className="mt-3 min-h-28"
          maxLength={4000}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Escribe aquí el texto del pasaje"
        />
      ) : (
        texto && (
          <blockquote className="border-honey-500 mt-3 border-l-2 pl-4">
            <p className="font-display text-lg leading-relaxed">{texto}</p>
          </blockquote>
        )
      )}

      <button
        type="button"
        onClick={() => setEditando((e) => !e)}
        className="text-accent mt-2 inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-medium underline"
      >
        <Pencil className="size-3.5" aria-hidden />
        {editando ? "Listo" : texto ? "Editar el texto" : "Escribir el texto a mano"}
      </button>
    </div>
  );
}
