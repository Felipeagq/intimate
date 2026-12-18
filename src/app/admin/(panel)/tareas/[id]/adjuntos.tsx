"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ImagePlus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { reducirImagen } from "@/lib/reducir-imagen";
import {
  confirmarAdjunto,
  pedirPermisoAdjunto,
  quitarAdjunto,
} from "@/actions/tareas";

type Adjunto = { id: string; nombre: string; url: string | null; detalle: string };

export function Adjuntos({
  tareaId,
  adjuntos,
  puedeOperar,
  maximo,
}: {
  tareaId: string;
  adjuntos: Adjunto[];
  puedeOperar: boolean;
  maximo: number;
}) {
  const router = useRouter();
  const entrada = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [progreso, setProgreso] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const [quitando, quitar] = useTransition();

  const subir = async (archivos: File[]) => {
    setError(null);
    const cupo = maximo - adjuntos.length;
    const elegidos = archivos.slice(0, Math.max(cupo, 0));
    const fallos: string[] = [];

    if (archivos.length > elegidos.length) {
      fallos.push(`Solo caben ${maximo} imágenes por tarea.`);
    }

    for (const [i, archivo] of elegidos.entries()) {
      setProgreso(
        elegidos.length > 1
          ? `Subiendo ${i + 1} de ${elegidos.length}…`
          : "Subiendo…",
      );

      try {
        if (!archivo.type.startsWith("image/")) {
          throw new Error(`«${archivo.name}» no es una imagen.`);
        }

        const blob = await reducirImagen(archivo);

        const permiso = await pedirPermisoAdjunto(tareaId, "image/jpeg", blob.size);
        if (!permiso.ok) throw new Error(permiso.error);

        // La imagen va directa al bucket; no pasa por el servidor de la app.
        const subida = await fetch(permiso.datos.url, {
          method: "PUT",
          headers: { "Content-Type": "image/jpeg" },
          body: blob,
        });
        if (!subida.ok) {
          throw new Error(
            `El almacenamiento rechazó la subida (${subida.status}). Puede faltar la configuración CORS del bucket.`,
          );
        }

        const guardada = await confirmarAdjunto(tareaId, {
          clave: permiso.datos.clave,
          nombre: archivo.name,
          tipo: "image/jpeg",
          tamano: blob.size,
        });
        if (!guardada.ok) throw new Error(guardada.error);
      } catch (e) {
        fallos.push(
          e instanceof Error ? e.message : `No pudimos subir «${archivo.name}».`,
        );
      }
    }

    setProgreso(null);
    if (fallos.length) setError(fallos.join(" "));
    if (entrada.current) entrada.current.value = "";
    router.refresh();
  };

  const quitarImagen = (id: string) =>
    quitar(async () => {
      setError(null);
      const r = await quitarAdjunto(id, tareaId);
      setConfirmando(null);
      if (!r.ok) setError(r.error);
    });

  const lleno = adjuntos.length >= maximo;
  const subiendo = progreso !== null;

  return (
    <div>
      {adjuntos.length === 0 ? (
        <p className="text-muted text-sm">
          {puedeOperar
            ? "Aún no hay imágenes. Añade capturas o fotos que ayuden a entender la tarea."
            : "Esta tarea no tiene imágenes."}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {adjuntos.map((a) => (
            <li key={a.id} className="relative">
              {a.url ? (
                <a
                  href={a.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block cursor-pointer overflow-hidden rounded-2xl"
                  title={a.nombre}
                >
                  {/* La URL está firmada y caduca: un <img> directo, no next/image. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={a.url}
                    alt={a.nombre}
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                  <span className="sr-only">(se abre en una pestaña nueva)</span>
                </a>
              ) : (
                <div className="text-muted bg-ink-700/5 flex aspect-square items-center justify-center rounded-2xl p-3 text-center text-xs dark:bg-white/5">
                  No se pudo cargar «{a.nombre}»
                </div>
              )}

              <p className="text-muted mt-1 line-clamp-2 text-xs [overflow-wrap:anywhere]">
                {a.detalle}
              </p>

              {puedeOperar &&
                (confirmando === a.id ? (
                  <div className="absolute inset-x-1.5 top-1.5 flex gap-1.5 rounded-2xl bg-black/70 p-1.5">
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      className="min-w-0 flex-1 px-2"
                      loading={quitando}
                      onClick={() => quitarImagen(a.id)}
                    >
                      Quitar
                    </Button>
                    <button
                      type="button"
                      onClick={() => setConfirmando(null)}
                      aria-label="Cancelar"
                      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-white hover:bg-white/15"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmando(a.id)}
                    aria-label={`Quitar la imagen ${a.nombre}`}
                    className="absolute top-1.5 right-1.5 flex size-10 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white transition-colors duration-200 hover:bg-black/75"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                ))}
            </li>
          ))}
        </ul>
      )}

      {puedeOperar && (
        <div className="mt-4">
          <input
            ref={entrada}
            id="tarea-imagenes"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            onChange={(e) => {
              const archivos = Array.from(e.target.files ?? []);
              if (archivos.length) void subir(archivos);
            }}
          />
          <Button
            type="button"
            variant="secondary"
            loading={subiendo}
            disabled={lleno}
            onClick={() => entrada.current?.click()}
          >
            <ImagePlus aria-hidden />
            {subiendo ? progreso : lleno ? "Máximo alcanzado" : "Añadir imágenes"}
          </Button>
          <p className="text-muted mt-2 text-xs">
            JPG, PNG o WebP. Se reducen antes de subir. {adjuntos.length} de{" "}
            {maximo}.
          </p>
        </div>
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
