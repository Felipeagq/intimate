"use client";

import { useState, useTransition } from "react";
import { AlertCircle, Trash2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { agregarComentario, eliminarComentario } from "@/actions/tareas";

type Comentario = {
  id: string;
  autor: string;
  autorNombre: string;
  contenido: string;
  fecha: string;
};

export function Comentarios({
  tareaId,
  comentarios,
  miEmail,
  esAdmin,
  puedeOperar,
}: {
  tareaId: string;
  comentarios: Comentario[];
  miEmail: string;
  esAdmin: boolean;
  puedeOperar: boolean;
}) {
  const [texto, setTexto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, enviar] = useTransition();
  const [borrando, borrar] = useTransition();

  const publicar = () => {
    if (!texto.trim()) return;
    setError(null);

    enviar(async () => {
      const r = await agregarComentario(tareaId, texto);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setTexto("");
    });
  };

  const quitar = (id: string) =>
    borrar(async () => {
      setError(null);
      const r = await eliminarComentario(id, tareaId);
      if (!r.ok) setError(r.error);
    });

  return (
    <div>
      {comentarios.length === 0 ? (
        <p className="text-muted text-sm">Aún no hay comentarios.</p>
      ) : (
        <ul className="space-y-5">
          {comentarios.map((c) => (
            <li key={c.id} className="flex gap-3">
              <Avatar url={null} nombre={c.autorNombre} tamano="sm" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                  <span className="font-medium">{c.autorNombre}</span>
                  <span className="text-muted text-xs">{c.fecha}</span>
                </p>
                <p className="mt-1 text-sm leading-relaxed break-words whitespace-pre-wrap">
                  {c.contenido}
                </p>
              </div>
              {puedeOperar && (c.autor === miEmail || esAdmin) && (
                <button
                  type="button"
                  onClick={() => quitar(c.id)}
                  disabled={borrando}
                  aria-label={`Borrar el comentario de ${c.autorNombre}`}
                  className="text-muted hover:text-foreground flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 hover:bg-ink-700/8 disabled:opacity-55 dark:hover:bg-white/10"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {puedeOperar && (
        <form
          className="mt-6 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            publicar();
          }}
        >
          <label htmlFor="tarea-comentario" className="sr-only">
            Escribir un comentario
          </label>
          <Textarea
            id="tarea-comentario"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              // Ctrl o Cmd + Enter publica, como en cualquier hilo de comentarios.
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                publicar();
              }
            }}
            maxLength={2000}
            placeholder="Escribe un comentario…"
            className="min-h-24"
          />
          <Button type="submit" loading={enviando} disabled={!texto.trim()}>
            Comentar
          </Button>
        </form>
      )}

      <div aria-live="polite" className="text-sm [&:not(:empty)]:mt-3">
        {error && (
          <p
            role="alert"
            className="flex items-start gap-2 text-red-700 dark:text-red-400"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
