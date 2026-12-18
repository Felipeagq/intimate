"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { COLUMNAS, type ColumnaId } from "@/lib/tablero";
import {
  actualizarTarea,
  eliminarTarea,
  moverTarea,
} from "@/actions/tareas";
import type { MiembroEquipo } from "@/server/modules/tareas";

type Datos = {
  id: string;
  titulo: string;
  descripcion: string;
  columna: ColumnaId;
  asignadoA: string | null;
};

export function EditorTarea({
  tarea,
  miembros,
  puedeOperar,
}: {
  tarea: Datos;
  miembros: MiembroEquipo[];
  puedeOperar: boolean;
}) {
  const router = useRouter();
  const [titulo, setTitulo] = useState(tarea.titulo);
  const [descripcion, setDescripcion] = useState(tarea.descripcion);
  const [columna, setColumna] = useState<ColumnaId>(tarea.columna);
  const [asignadoA, setAsignadoA] = useState(tarea.asignadoA ?? "");
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [guardando, guardar] = useTransition();
  const [eliminando, eliminar] = useTransition();

  const sinCambios =
    titulo === tarea.titulo &&
    descripcion === tarea.descripcion &&
    columna === tarea.columna &&
    asignadoA === (tarea.asignadoA ?? "");

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setGuardado(false);

    guardar(async () => {
      const r = await actualizarTarea(tarea.id, {
        titulo,
        descripcion,
        asignadoA: asignadoA || null,
      });
      if (!r.ok) {
        setError(r.error);
        return;
      }

      // Cambiar de columna pone la tarea arriba de la nueva.
      if (columna !== tarea.columna) {
        const m = await moverTarea(tarea.id, columna, 0);
        if (!m.ok) {
          setError(m.error);
          return;
        }
      }
      setGuardado(true);
      router.refresh();
    });
  };

  const borrar = () =>
    eliminar(async () => {
      setError(null);
      const r = await eliminarTarea(tarea.id);
      if (!r.ok) {
        setError(r.error);
        setConfirmando(false);
        return;
      }
      router.push("/admin/tareas");
    });

  return (
    <form onSubmit={enviar} className="space-y-4">
      <Field label="Título" htmlFor="tarea-titulo">
        <Input
          id="tarea-titulo"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          maxLength={120}
          required
          disabled={!puedeOperar}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Columna" htmlFor="tarea-columna">
          <Select
            id="tarea-columna"
            value={columna}
            onChange={(e) => setColumna(e.target.value as ColumnaId)}
            disabled={!puedeOperar}
          >
            {COLUMNAS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.titulo}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Asignada a" htmlFor="tarea-asignado">
          <Select
            id="tarea-asignado"
            value={asignadoA}
            onChange={(e) => setAsignadoA(e.target.value)}
            disabled={!puedeOperar}
          >
            <option value="">Sin asignar</option>
            {miembros.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Descripción" htmlFor="tarea-descripcion" hint="Opcional">
        <Textarea
          id="tarea-descripcion"
          value={descripcion}
          onChange={(e) => setDescripcion(e.target.value)}
          maxLength={5000}
          disabled={!puedeOperar}
          placeholder={puedeOperar ? "Qué hay que hacer y por qué." : "Sin descripción."}
        />
      </Field>

      <div aria-live="polite" className="text-sm [&:not(:empty)]:pt-1">
        {error && (
          <p
            role="alert"
            className="flex items-start gap-2 text-red-700 dark:text-red-400"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}
        {guardado && !error && (
          <p className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300">
            <Check className="size-4 shrink-0" aria-hidden />
            Cambios guardados.
          </p>
        )}
      </div>

      {puedeOperar && (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            loading={guardando}
            disabled={sinCambios || !titulo.trim()}
          >
            Guardar cambios
          </Button>

          {!confirmando ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirmando(true)}
            >
              <Trash2 aria-hidden />
              Eliminar tarea
            </Button>
          ) : (
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-sm">
                ¿Eliminar con sus comentarios e imágenes?
              </span>
              <Button
                type="button"
                variant="danger"
                size="sm"
                loading={eliminando}
                onClick={borrar}
              >
                Sí, eliminar
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setConfirmando(false)}
              >
                Cancelar
              </Button>
            </span>
          )}
        </div>
      )}
    </form>
  );
}
