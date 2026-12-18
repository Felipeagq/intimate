"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  Columns3,
  ExternalLink,
  FileText,
  Flag,
  ImagePlus,
  Link2,
  Loader2,
  Paperclip,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/field";
import { ACCEPT_ARCHIVOS } from "@/lib/archivos";
import { cn } from "@/lib/utils";
import { COLUMNAS, PRIORIDADES, type ColumnaId, type PrioridadId } from "@/lib/tablero";
import type { DetalleTareaVista } from "@/actions/tareas";
import type { MiembroEquipo } from "@/server/modules/tareas";
import { apiReal, type ApiTareas } from "./api-tareas";

/** Los campos que se editan y se guardan juntos con el botón Guardar. */
type Borrador = {
  titulo: string;
  descripcion: string;
  prioridad: PrioridadId;
  asignadoA: string;
  columna: ColumnaId;
  fechaLimite: string;
  enlaceDiseno: string;
};

function borradorDe(d: DetalleTareaVista): Borrador {
  return {
    titulo: d.titulo,
    descripcion: d.descripcion,
    prioridad: d.prioridad,
    asignadoA: d.asignadoA ?? "",
    columna: d.columna,
    fechaLimite: d.fechaLimite ?? "",
    enlaceDiseno: d.enlaceDiseno ?? "",
  };
}

const mensajeDe = (e: unknown, porDefecto: string) =>
  e instanceof Error ? e.message : porDefecto;

const extensionDe = (tipo: string) =>
  tipo === "image/png" ? "png" : tipo === "image/webp" ? "webp" : "jpg";

function esEnlaceWeb(valor: string) {
  try {
    const u = new URL(valor);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/** Una propiedad de la tarea: etiqueta con icono a la izquierda, control a la derecha. */
function Fila({
  icono: Icono,
  etiqueta,
  htmlFor,
  children,
}: {
  icono: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  etiqueta: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:items-center sm:gap-3">
      <label
        htmlFor={htmlFor}
        className="text-muted flex items-center gap-2 text-sm"
      >
        <Icono className="size-4 shrink-0" aria-hidden />
        {etiqueta}
      </label>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/**
 * Una tarea en un modal sobre el tablero, en lugar de una página aparte.
 *
 * Los campos (título, descripción, prioridad…) se editan y se guardan juntos.
 * Las imágenes, los archivos y los comentarios se aplican en el momento, como
 * en cualquier hilo: no esperan al botón Guardar.
 *
 * Las imágenes también se pueden pegar desde el portapapeles (Ctrl o ⌘ + V)
 * con el modal abierto: una captura de pantalla pegada se sube sola.
 */
export function ModalTarea({
  tareaId,
  miembros,
  puedeOperar,
  miEmail,
  esAdmin,
  api = apiReal,
  alCerrar,
}: {
  tareaId: string;
  miembros: MiembroEquipo[];
  puedeOperar: boolean;
  miEmail: string;
  esAdmin: boolean;
  api?: ApiTareas;
  alCerrar: () => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const pulsadoFuera = useRef(false);
  const selectorImagenes = useRef<HTMLInputElement>(null);
  const selectorArchivos = useRef<HTMLInputElement>(null);
  const cola = useRef<Promise<void>>(Promise.resolve());

  // undefined = cargando · null = la tarea ya no existe
  const [detalle, setDetalle] = useState<DetalleTareaVista | null | undefined>(undefined);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [borrador, setBorrador] = useState<Borrador | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [confirmandoBorrar, setConfirmandoBorrar] = useState(false);
  const [confirmandoSalir, setConfirmandoSalir] = useState(false);

  const [subiendo, setSubiendo] = useState(0);
  const [errorAdjuntos, setErrorAdjuntos] = useState<string | null>(null);
  const [confirmandoQuitar, setConfirmandoQuitar] = useState<string | null>(null);

  // Al montarse se abre como diálogo modal nativo: el navegador atrapa el
  // foco, deja inerte lo de atrás y cierra con Escape.
  useEffect(() => {
    const el = dialogo.current;
    if (el && !el.open) el.showModal();

    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = anterior;
    };
  }, []);

  useEffect(() => {
    let vivo = true;
    api
      .cargar(tareaId)
      .then((d) => {
        if (!vivo) return;
        setDetalle(d);
        if (d) setBorrador(borradorDe(d));
      })
      .catch((e) => vivo && setErrorCarga(mensajeDe(e, "No pudimos abrir la tarea.")));
    return () => {
      vivo = false;
    };
  }, [api, tareaId]);

  // Refresca lo que se aplica al instante (imágenes, archivos, comentarios)
  // sin tocar lo que la persona lleva escrito en los campos.
  const recargar = useCallback(async () => {
    try {
      setDetalle(await api.cargar(tareaId));
    } catch (e) {
      setErrorAdjuntos(mensajeDe(e, "No pudimos actualizar la tarea."));
    }
  }, [api, tareaId]);

  const hayCambios = Boolean(
    detalle &&
      borrador &&
      JSON.stringify(borrador) !== JSON.stringify(borradorDe(detalle)),
  );

  const solicitarCierre = () => {
    if (hayCambios) setConfirmandoSalir(true);
    else alCerrar();
  };

  const cambiar = <K extends keyof Borrador>(campo: K, valor: Borrador[K]) =>
    setBorrador((b) => (b ? { ...b, [campo]: valor } : b));

  /* ------------------------------------------------------------- guardar */

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detalle || !borrador) return;

    const enlace = borrador.enlaceDiseno.trim();
    if (enlace && !esEnlaceWeb(enlace)) {
      setError("El enlace de diseño debe empezar por http:// o https://");
      return;
    }

    setError(null);
    setGuardando(true);
    try {
      await api.guardar(
        detalle.id,
        {
          titulo: borrador.titulo,
          descripcion: borrador.descripcion,
          asignadoA: borrador.asignadoA || null,
          prioridad: borrador.prioridad,
          fechaLimite: borrador.fechaLimite || null,
          enlaceDiseno: enlace || null,
        },
        borrador.columna !== detalle.columna ? borrador.columna : null,
      );
      alCerrar();
    } catch (err) {
      setError(mensajeDe(err, "No pudimos guardar los cambios."));
      setGuardando(false);
    }
  };

  const eliminar = async () => {
    if (!detalle) return;
    setEliminando(true);
    setError(null);
    try {
      await api.eliminar(detalle.id);
      alCerrar();
    } catch (err) {
      setError(mensajeDe(err, "No pudimos eliminar la tarea."));
      setEliminando(false);
      setConfirmandoBorrar(false);
    }
  };

  /* ------------------------------------------------------------ adjuntos */

  // Las subidas van de una en una: pegar tres capturas seguidas no se pisa y
  // el servidor puede comprobar el tope de archivos en orden.
  const subirArchivos = useCallback(
    (archivos: File[]) => {
      if (archivos.length === 0) return;
      setErrorAdjuntos(null);
      setSubiendo((n) => n + archivos.length);

      for (const archivo of archivos) {
        cola.current = cola.current.then(async () => {
          try {
            await api.subir(tareaId, archivo);
            await recargar();
          } catch (err) {
            const mensaje = mensajeDe(err, `No pudimos subir «${archivo.name}».`);
            setErrorAdjuntos((previo) => (previo ? `${previo} ${mensaje}` : mensaje));
          } finally {
            setSubiendo((n) => n - 1);
          }
        });
      }
    },
    [api, tareaId, recargar],
  );

  const listo = Boolean(detalle);

  // Pegar desde el portapapeles. Se escucha en todo el documento mientras el
  // modal está abierto, no solo en un campo: una captura se puede pegar con el
  // foco en cualquier parte del modal.
  useEffect(() => {
    if (!puedeOperar || !listo) return;

    const alPegar = (e: ClipboardEvent) => {
      const imagenes = Array.from(e.clipboardData?.files ?? []).filter((f) =>
        f.type.startsWith("image/"),
      );
      if (imagenes.length === 0) return;

      // Texto e imagen a la vez (al copiar desde Word o una web): gana el
      // texto, que es lo que se espera al pegar dentro de un campo.
      if (e.clipboardData?.getData("text/plain")?.trim()) return;

      e.preventDefault();
      const hora = new Date().toTimeString().slice(0, 8).replaceAll(":", ".");
      subirArchivos(
        imagenes.map(
          (f, i) =>
            new File(
              [f],
              `Captura ${hora}${imagenes.length > 1 ? ` (${i + 1})` : ""}.${extensionDe(f.type)}`,
              { type: f.type },
            ),
        ),
      );
    };

    document.addEventListener("paste", alPegar);
    return () => document.removeEventListener("paste", alPegar);
  }, [puedeOperar, listo, subirArchivos]);

  const quitar = async (id: string) => {
    setErrorAdjuntos(null);
    try {
      await api.quitarAdjunto(id, tareaId);
      setConfirmandoQuitar(null);
      await recargar();
    } catch (err) {
      setConfirmandoQuitar(null);
      setErrorAdjuntos(mensajeDe(err, "No pudimos quitar el archivo."));
    }
  };

  /* ---------------------------------------------------------- comentarios */

  const [comentario, setComentario] = useState("");
  const [errorComentario, setErrorComentario] = useState<string | null>(null);
  const [comentando, setComentando] = useState(false);

  const publicar = async () => {
    if (!comentario.trim() || comentando) return;
    setErrorComentario(null);
    setComentando(true);
    try {
      await api.comentar(tareaId, comentario);
      setComentario("");
      await recargar();
    } catch (err) {
      setErrorComentario(mensajeDe(err, "No pudimos publicar el comentario."));
    } finally {
      setComentando(false);
    }
  };

  const borrarComentario = async (id: string) => {
    setErrorComentario(null);
    try {
      await api.borrarComentario(id, tareaId);
      await recargar();
    } catch (err) {
      setErrorComentario(mensajeDe(err, "No pudimos borrar el comentario."));
    }
  };

  /* --------------------------------------------------------------- vista */

  const botonCerrar = (
    <button
      type="button"
      onClick={solicitarCierre}
      aria-label="Cerrar"
      className="text-muted hover:text-foreground flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 hover:bg-ink-700/8 dark:hover:bg-white/10"
    >
      <X className="size-5" aria-hidden />
    </button>
  );

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="modal-tarea-titulo"
      aria-busy={detalle === undefined}
      onKeyDown={(e) => {
        // Escape se atiende aquí y no con el cierre nativo: el navegador solo
        // deja cancelar ese cierre una vez entre interacciones, y con cambios
        // sin guardar siempre hay que poder avisar.
        if (e.key === "Escape") {
          e.preventDefault();
          solicitarCierre();
        }
      }}
      onCancel={(e) => {
        // El gesto "atrás" del móvil también llega como cierre nativo.
        e.preventDefault();
        solicitarCierre();
      }}
      // Si algo lo cierra igualmente, el tablero tiene que enterarse: de lo
      // contrario quedaría "abierto" en la URL pero invisible.
      onClose={alCerrar}
      onMouseDown={(e) => {
        pulsadoFuera.current = e.target === dialogo.current;
      }}
      onClick={(e) => {
        // Solo cuenta como "clic fuera" si empezó y terminó sobre el fondo:
        // seleccionar texto y soltar fuera del modal no debe cerrarlo.
        if (e.target === dialogo.current && pulsadoFuera.current) solicitarCierre();
      }}
      className="bg-background text-foreground m-auto w-[calc(100%-1.5rem)] max-w-2xl overflow-hidden rounded-2xl border border-[var(--glass-border)] p-0 shadow-2xl backdrop:bg-black/45 backdrop:backdrop-blur-sm"
    >
      <div className="flex max-h-[92dvh] flex-col">
        {detalle === undefined && !errorCarga && (
          <div className="p-8">
            <h2 id="modal-tarea-titulo" className="sr-only">
              Cargando la tarea
            </h2>
            <div className="space-y-4" role="status" aria-label="Cargando la tarea">
              <div className="bg-ink-700/10 h-8 w-2/3 animate-pulse rounded-xl dark:bg-white/10" />
              <div className="bg-ink-700/5 h-24 animate-pulse rounded-2xl dark:bg-white/5" />
              <div className="bg-ink-700/5 h-40 animate-pulse rounded-2xl dark:bg-white/5" />
            </div>
          </div>
        )}

        {(errorCarga || detalle === null) && (
          <div className="p-8">
            <div className="flex items-start justify-between gap-3">
              <h2 id="modal-tarea-titulo" className="text-xl">
                {errorCarga ? "No pudimos abrir la tarea" : "Esa tarea ya no existe"}
              </h2>
              {botonCerrar}
            </div>
            <p className="text-muted mt-2 text-sm leading-relaxed">
              {errorCarga ??
                "Puede que alguien la haya eliminado, o que el enlace esté mal."}
            </p>
          </div>
        )}

        {detalle && borrador && (
          <>
            <header className="flex items-start gap-3 border-b border-[var(--glass-border)] px-5 py-4">
              <div className="min-w-0 flex-1">
                <label htmlFor="tarea-titulo" className="sr-only">
                  Título de la tarea
                </label>
                <input
                  id="tarea-titulo"
                  form="formulario-tarea"
                  value={borrador.titulo}
                  onChange={(e) => cambiar("titulo", e.target.value)}
                  maxLength={120}
                  required
                  disabled={!puedeOperar}
                  placeholder="Título de la tarea"
                  className="font-display placeholder:text-muted/60 focus-visible:ring-honey-500 w-full rounded-lg bg-transparent text-xl leading-snug outline-none focus-visible:ring-2"
                />
                <p id="modal-tarea-titulo" className="text-muted mt-1 text-xs">
                  Creada por {detalle.creadoPor} · {detalle.creada}
                </p>
              </div>
              {botonCerrar}
            </header>

            <div className="flex-1 space-y-7 overflow-y-auto px-5 py-5">
              <form id="formulario-tarea" onSubmit={guardar} className="space-y-4">
                <div>
                  <label htmlFor="tarea-descripcion" className="sr-only">
                    Descripción
                  </label>
                  <Textarea
                    id="tarea-descripcion"
                    value={borrador.descripcion}
                    onChange={(e) => cambiar("descripcion", e.target.value)}
                    maxLength={5000}
                    disabled={!puedeOperar}
                    placeholder={
                      puedeOperar
                        ? "Añade una descripción… (puedes pegar imágenes con Ctrl o ⌘ + V)"
                        : "Sin descripción."
                    }
                    className="min-h-28"
                  />
                </div>

                <div className="border-ink-700/10 space-y-3.5 border-t pt-5 dark:border-white/10">
                  <Fila icono={Flag} etiqueta="Prioridad">
                    <div
                      role="radiogroup"
                      aria-label="Prioridad"
                      className="bg-ink-700/8 inline-flex flex-wrap gap-1 rounded-full p-1 dark:bg-white/8"
                    >
                      {PRIORIDADES.map((p) => {
                        const activa = borrador.prioridad === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            role="radio"
                            aria-checked={activa}
                            disabled={!puedeOperar}
                            onClick={() => cambiar("prioridad", p.id)}
                            className={cn(
                              "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors duration-200 disabled:cursor-default",
                              activa
                                ? "bg-background text-foreground shadow-sm"
                                : "text-muted hover:text-foreground",
                            )}
                          >
                            <span className={cn("size-2 rounded-full", p.punto)} aria-hidden />
                            {p.titulo}
                          </button>
                        );
                      })}
                    </div>
                  </Fila>

                  <Fila icono={Users} etiqueta="Asignada a" htmlFor="tarea-asignado">
                    <Select
                      id="tarea-asignado"
                      value={borrador.asignadoA}
                      onChange={(e) => cambiar("asignadoA", e.target.value)}
                      disabled={!puedeOperar}
                    >
                      <option value="">Sin asignar</option>
                      {miembros.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nombre}
                        </option>
                      ))}
                    </Select>
                  </Fila>

                  <Fila icono={Columns3} etiqueta="Columna" htmlFor="tarea-columna">
                    <Select
                      id="tarea-columna"
                      value={borrador.columna}
                      onChange={(e) => cambiar("columna", e.target.value as ColumnaId)}
                      disabled={!puedeOperar}
                    >
                      {COLUMNAS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.titulo}
                        </option>
                      ))}
                    </Select>
                  </Fila>

                  <Fila icono={CalendarDays} etiqueta="Fecha límite" htmlFor="tarea-fecha">
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        id="tarea-fecha"
                        type="date"
                        value={borrador.fechaLimite}
                        onChange={(e) => cambiar("fechaLimite", e.target.value)}
                        disabled={!puedeOperar}
                        className="w-auto"
                      />
                      {puedeOperar && borrador.fechaLimite && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => cambiar("fechaLimite", "")}
                        >
                          Quitar fecha
                        </Button>
                      )}
                    </div>
                  </Fila>

                  <Fila icono={Link2} etiqueta="Diseño" htmlFor="tarea-diseno">
                    <div className="flex items-center gap-2">
                      <Input
                        id="tarea-diseno"
                        type="url"
                        inputMode="url"
                        value={borrador.enlaceDiseno}
                        onChange={(e) => cambiar("enlaceDiseno", e.target.value)}
                        disabled={!puedeOperar}
                        placeholder="https://figma.com/…"
                        maxLength={500}
                      />
                      {esEnlaceWeb(borrador.enlaceDiseno.trim()) && (
                        <a
                          href={borrador.enlaceDiseno.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Abrir el enlace de diseño en una pestaña nueva"
                          className="text-muted hover:text-foreground flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 hover:bg-ink-700/8 dark:hover:bg-white/10"
                        >
                          <ExternalLink className="size-4" aria-hidden />
                        </a>
                      )}
                    </div>
                  </Fila>
                </div>
              </form>

              {/* ------------------------------------------------ Imágenes */}
              <section aria-labelledby="modal-imagenes" className="border-ink-700/10 border-t pt-5 dark:border-white/10">
                <h3 id="modal-imagenes" className="mb-3 text-base font-medium">
                  Imágenes{" "}
                  <span className="text-muted text-sm font-normal">
                    ({detalle.imagenes.length})
                  </span>
                </h3>

                {(detalle.imagenes.length > 0 || subiendo > 0) && (
                  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {detalle.imagenes.map((a) => (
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
                          (confirmandoQuitar === a.id ? (
                            <div className="absolute inset-x-1.5 top-1.5 flex gap-1.5 rounded-2xl bg-black/70 p-1.5">
                              <Button
                                type="button"
                                variant="danger"
                                size="sm"
                                className="min-w-0 flex-1 px-2"
                                onClick={() => quitar(a.id)}
                              >
                                Quitar
                              </Button>
                              <button
                                type="button"
                                onClick={() => setConfirmandoQuitar(null)}
                                aria-label="Cancelar"
                                className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-white hover:bg-white/15"
                              >
                                <X className="size-4" aria-hidden />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmandoQuitar(a.id)}
                              aria-label={`Quitar la imagen ${a.nombre}`}
                              className="absolute top-1.5 right-1.5 flex size-10 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white transition-colors duration-200 hover:bg-black/75"
                            >
                              <Trash2 className="size-4" aria-hidden />
                            </button>
                          ))}
                      </li>
                    ))}
                    {Array.from({ length: subiendo }, (_, i) => (
                      <li key={`subiendo-${i}`} aria-hidden>
                        <div className="bg-ink-700/8 text-muted flex aspect-square animate-pulse items-center justify-center rounded-2xl dark:bg-white/8">
                          <Loader2 className="size-6 animate-spin" />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {puedeOperar ? (
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <input
                      ref={selectorImagenes}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      className="sr-only"
                      tabIndex={-1}
                      onChange={(e) => {
                        subirArchivos(Array.from(e.target.files ?? []));
                        e.target.value = "";
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => selectorImagenes.current?.click()}
                    >
                      <ImagePlus aria-hidden />
                      Agregar imagen
                    </Button>
                    <p className="text-muted text-xs leading-relaxed">
                      O pega una captura con Ctrl + V (⌘ + V en Mac). Se reducen antes de subir.
                    </p>
                  </div>
                ) : (
                  detalle.imagenes.length === 0 && (
                    <p className="text-muted text-sm">Esta tarea no tiene imágenes.</p>
                  )
                )}
              </section>

              {/* ------------------------------------------------ Archivos */}
              <section aria-labelledby="modal-archivos">
                <h3 id="modal-archivos" className="mb-3 text-base font-medium">
                  Archivos{" "}
                  <span className="text-muted text-sm font-normal">
                    ({detalle.archivos.length})
                  </span>
                </h3>

                {detalle.archivos.length > 0 && (
                  <ul className="space-y-2">
                    {detalle.archivos.map((a) => (
                      <li
                        key={a.id}
                        className="bg-ink-700/5 flex items-center gap-3 rounded-2xl px-3 py-2 dark:bg-white/5"
                      >
                        <FileText className="text-muted size-5 shrink-0" aria-hidden />
                        <div className="min-w-0 flex-1">
                          {a.url ? (
                            <a
                              href={a.url}
                              className="block cursor-pointer truncate text-sm font-medium hover:underline"
                              title={`Descargar ${a.nombre}`}
                            >
                              {a.nombre}
                            </a>
                          ) : (
                            <span className="block truncate text-sm font-medium">
                              {a.nombre}
                            </span>
                          )}
                          <p className="text-muted truncate text-xs">
                            {a.tamano} · {a.detalle}
                          </p>
                        </div>

                        {puedeOperar &&
                          (confirmandoQuitar === a.id ? (
                            <span className="flex items-center gap-1.5">
                              <Button
                                type="button"
                                variant="danger"
                                size="sm"
                                className="min-w-0 px-3"
                                onClick={() => quitar(a.id)}
                              >
                                Quitar
                              </Button>
                              <button
                                type="button"
                                onClick={() => setConfirmandoQuitar(null)}
                                aria-label="Cancelar"
                                className="text-muted hover:text-foreground flex size-11 cursor-pointer items-center justify-center rounded-full"
                              >
                                <X className="size-4" aria-hidden />
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmandoQuitar(a.id)}
                              aria-label={`Quitar el archivo ${a.nombre}`}
                              className="text-muted hover:text-foreground flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 hover:bg-ink-700/8 dark:hover:bg-white/10"
                            >
                              <Trash2 className="size-4" aria-hidden />
                            </button>
                          ))}
                      </li>
                    ))}
                  </ul>
                )}

                {puedeOperar ? (
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <input
                      ref={selectorArchivos}
                      type="file"
                      accept={ACCEPT_ARCHIVOS}
                      multiple
                      className="sr-only"
                      tabIndex={-1}
                      onChange={(e) => {
                        subirArchivos(Array.from(e.target.files ?? []));
                        e.target.value = "";
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => selectorArchivos.current?.click()}
                    >
                      <Paperclip aria-hidden />
                      Adjuntar archivo
                    </Button>
                    <p className="text-muted text-xs leading-relaxed">
                      PDF, Word, Excel, PowerPoint, CSV, texto o ZIP. Hasta 10 MB.
                    </p>
                  </div>
                ) : (
                  detalle.archivos.length === 0 && (
                    <p className="text-muted text-sm">Esta tarea no tiene archivos.</p>
                  )
                )}

                <div aria-live="polite" className="text-sm [&:not(:empty)]:mt-3">
                  {errorAdjuntos && (
                    <p
                      role="alert"
                      className="flex items-start gap-2 text-red-700 dark:text-red-400"
                    >
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                      {errorAdjuntos}
                    </p>
                  )}
                </div>
              </section>

              {/* --------------------------------------------- Comentarios */}
              <section
                aria-labelledby="modal-comentarios"
                className="border-ink-700/10 border-t pt-5 dark:border-white/10"
              >
                <h3 id="modal-comentarios" className="mb-4 text-base font-medium">
                  Comentarios{" "}
                  <span className="text-muted text-sm font-normal">
                    ({detalle.comentarios.length})
                  </span>
                </h3>

                {detalle.comentarios.length === 0 ? (
                  <p className="text-muted text-sm">Aún no hay comentarios.</p>
                ) : (
                  <ul className="space-y-5">
                    {detalle.comentarios.map((c) => (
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
                            onClick={() => borrarComentario(c.id)}
                            aria-label={`Borrar el comentario de ${c.autorNombre}`}
                            className="text-muted hover:text-foreground flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 hover:bg-ink-700/8 dark:hover:bg-white/10"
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
                    className="mt-5 space-y-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void publicar();
                    }}
                  >
                    <label htmlFor="tarea-comentario" className="sr-only">
                      Escribir un comentario
                    </label>
                    <Textarea
                      id="tarea-comentario"
                      value={comentario}
                      onChange={(e) => setComentario(e.target.value)}
                      onKeyDown={(e) => {
                        // Ctrl o Cmd + Enter publica, como en cualquier hilo.
                        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                          e.preventDefault();
                          void publicar();
                        }
                      }}
                      maxLength={2000}
                      placeholder="Escribe un comentario…"
                      className="min-h-24"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      loading={comentando}
                      disabled={!comentario.trim()}
                    >
                      Comentar
                    </Button>
                  </form>
                )}

                <div aria-live="polite" className="text-sm [&:not(:empty)]:mt-3">
                  {errorComentario && (
                    <p
                      role="alert"
                      className="flex items-start gap-2 text-red-700 dark:text-red-400"
                    >
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
                      {errorComentario}
                    </p>
                  )}
                </div>
              </section>
            </div>

            <footer className="border-t border-[var(--glass-border)] px-5 py-3">
              <div aria-live="polite" className="text-sm [&:not(:empty)]:mb-3">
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

              {confirmandoSalir ? (
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-sm">Hay cambios sin guardar. ¿Descartarlos?</p>
                  <span className="ml-auto flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setConfirmandoSalir(false)}
                    >
                      Seguir editando
                    </Button>
                    <Button type="button" size="sm" variant="danger" onClick={alCerrar}>
                      Descartar
                    </Button>
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3">
                  {puedeOperar &&
                    (confirmandoBorrar ? (
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm">¿Eliminar con sus comentarios y archivos?</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="danger"
                          loading={eliminando}
                          onClick={eliminar}
                        >
                          Sí, eliminar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmandoBorrar(false)}
                        >
                          No
                        </Button>
                      </span>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmandoBorrar(true)}
                      >
                        <Trash2 aria-hidden />
                        Eliminar
                      </Button>
                    ))}

                  <span className="ml-auto flex items-center gap-2">
                    {hayCambios && (
                      <span className="text-muted hidden text-xs sm:inline">
                        Cambios sin guardar
                      </span>
                    )}
                    <Button type="button" size="sm" variant="ghost" onClick={solicitarCierre}>
                      {puedeOperar ? "Cancelar" : "Cerrar"}
                    </Button>
                    {puedeOperar && (
                      <Button
                        type="submit"
                        form="formulario-tarea"
                        size="sm"
                        loading={guardando}
                        disabled={!hayCambios || !borrador.titulo.trim()}
                      >
                        Guardar cambios
                      </Button>
                    )}
                  </span>
                </div>
              )}
            </footer>
          </>
        )}
      </div>
    </dialog>
  );
}
