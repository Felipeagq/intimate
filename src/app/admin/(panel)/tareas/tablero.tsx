"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  MessageSquare,
  Paperclip,
  Plus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import {
  COLUMNAS,
  COLUMNAS_IDS,
  colocar,
  tituloDeColumna,
  type ColumnaId,
} from "@/lib/tablero";
import { crearTarea, moverTarea } from "@/actions/tareas";
import type { Tablero, Tarjeta } from "@/server/modules/tareas";

type Destino = { columna: ColumnaId; indice: number };

/** El tablero como quedaría tras mover `id`. Misma regla que el servidor. */
function aplicarMovimiento(
  tablero: Tablero,
  id: string,
  columna: ColumnaId,
  indice: number,
): Tablero {
  const tarjeta = COLUMNAS_IDS.flatMap((c) => tablero[c]).find(
    (t) => t.id === id,
  );
  if (!tarjeta) return tablero;

  const siguiente = Object.fromEntries(
    COLUMNAS_IDS.map((c) => [c, tablero[c].filter((t) => t.id !== id)]),
  ) as Tablero;
  siguiente[columna] = colocar(siguiente[columna], { ...tarjeta, columna }, indice);
  return siguiente;
}

/**
 * Tablero de tres columnas.
 *
 * Se puede mover una tarjeta de dos maneras: arrastrándola (ratón) o con los
 * botones de flecha de la tarjeta (teclado, lector de pantalla y táctil, donde
 * el arrastre nativo no funciona). El cambio se ve al instante y se guarda en
 * segundo plano; si falla, vuelve a como estaba y avisa.
 */
export function TableroTareas({
  inicial,
  puedeOperar,
}: {
  inicial: Tablero;
  puedeOperar: boolean;
}) {
  // El servidor manda la verdad; el estado local solo adelanta el movimiento.
  const [previo, setPrevio] = useState(inicial);
  const [columnas, setColumnas] = useState(inicial);
  if (inicial !== previo) {
    setPrevio(inicial);
    setColumnas(inicial);
  }

  const [error, setError] = useState<string | null>(null);
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [destino, setDestino] = useState<Destino | null>(null);
  const [, iniciar] = useTransition();

  const mover = (id: string, columna: ColumnaId, indice: number) => {
    const actual = COLUMNAS_IDS.flatMap((c) => columnas[c]).find(
      (t) => t.id === id,
    );
    if (!actual) return;

    // Soltarla donde ya estaba no es un cambio: ni se guarda ni se audita.
    const idsDestino = columnas[columna].map((t) => t.id);
    const igual =
      actual.columna === columna &&
      colocar(idsDestino, id, indice).join() === idsDestino.join();
    if (igual) return;

    setError(null);
    setColumnas((previa) => aplicarMovimiento(previa, id, columna, indice));

    iniciar(async () => {
      const r = await moverTarea(id, columna, indice);
      if (!r.ok) {
        setError(r.error);
        setColumnas(inicial);
      }
    });
  };

  const indiceAlSoltar = (zona: HTMLElement, y: number, id: string) => {
    const otras = Array.from(
      zona.querySelectorAll<HTMLElement>("[data-tarjeta]"),
    ).filter((el) => el.dataset.tarjeta !== id);

    let indice = 0;
    for (const el of otras) {
      const caja = el.getBoundingClientRect();
      if (y > caja.top + caja.height / 2) indice += 1;
      else break;
    }
    return indice;
  };

  const terminarArrastre = () => {
    setArrastrando(null);
    setDestino(null);
  };

  return (
    <div>
      {error && (
        <p
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-2xl bg-red-600/12 px-4 py-3 text-sm text-red-900 dark:text-red-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-3 lg:items-start">
        {COLUMNAS.map(({ id: columna, titulo }, posicionColumna) => {
          const lista = columnas[columna];
          const otras = lista.filter((t) => t.id !== arrastrando);
          const sobreEsta = destino?.columna === columna;

          let vistas = 0;
          const marca = (
            <div
              aria-hidden
              className="bg-honey-500 h-1 rounded-full"
            />
          );

          return (
            <section
              key={columna}
              aria-labelledby={`col-${columna}`}
              className={cn(
                "rounded-3xl bg-ink-700/5 p-3 transition-colors duration-200 dark:bg-white/5",
                sobreEsta && "ring-honey-500 ring-2",
              )}
              onDragOver={(e) => {
                if (!arrastrando) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                const indice = indiceAlSoltar(e.currentTarget, e.clientY, arrastrando);
                if (destino?.columna !== columna || destino.indice !== indice) {
                  setDestino({ columna, indice });
                }
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setDestino((d) => (d?.columna === columna ? null : d));
                }
              }}
              onDrop={(e) => {
                if (!arrastrando) return;
                e.preventDefault();
                const indice = indiceAlSoltar(e.currentTarget, e.clientY, arrastrando);
                mover(arrastrando, columna, indice);
                terminarArrastre();
              }}
            >
              <header className="mb-3 flex items-center justify-between gap-2 px-1">
                <h2 id={`col-${columna}`} className="text-lg">
                  {titulo}
                </h2>
                <Badge tone="neutral" aria-label={`${lista.length} tareas`}>
                  {lista.length}
                </Badge>
              </header>

              <ul className="min-h-16 space-y-2">
                {lista.map((tarjeta) => {
                  const esLaArrastrada = tarjeta.id === arrastrando;
                  const antes =
                    !esLaArrastrada &&
                    sobreEsta &&
                    destino.indice === vistas;
                  if (!esLaArrastrada) vistas += 1;

                  return (
                    <li key={tarjeta.id}>
                      {antes && marca}
                      <TarjetaTarea
                        tarjeta={tarjeta}
                        indiceColumna={posicionColumna}
                        puedeOperar={puedeOperar}
                        atenuada={esLaArrastrada}
                        alArrastrar={() => setArrastrando(tarjeta.id)}
                        alTerminar={terminarArrastre}
                        alMover={(hacia) => mover(tarjeta.id, hacia, 0)}
                      />
                    </li>
                  );
                })}
                {sobreEsta && destino.indice === otras.length && (
                  <li>{marca}</li>
                )}
              </ul>

              {lista.length === 0 && !sobreEsta && (
                <p className="text-muted px-1 pb-2 text-sm">Sin tareas.</p>
              )}

              {puedeOperar && (
                <NuevaTarea columna={columna} alFallar={setError} />
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function Inicial({ nombre }: { nombre: string }) {
  return (
    <span
      title={`Asignada a ${nombre}`}
      className="bg-honey-300 text-ink-700 flex size-6 shrink-0 items-center justify-center rounded-full text-[0.65rem] font-semibold"
    >
      <span aria-hidden>{nombre.trim().charAt(0).toUpperCase() || "?"}</span>
      <span className="sr-only">Asignada a {nombre}</span>
    </span>
  );
}

function TarjetaTarea({
  tarjeta,
  indiceColumna,
  puedeOperar,
  atenuada,
  alArrastrar,
  alTerminar,
  alMover,
}: {
  tarjeta: Tarjeta;
  indiceColumna: number;
  puedeOperar: boolean;
  atenuada: boolean;
  alArrastrar: () => void;
  alTerminar: () => void;
  alMover: (columna: ColumnaId) => void;
}) {
  const anterior = COLUMNAS_IDS[indiceColumna - 1];
  const siguiente = COLUMNAS_IDS[indiceColumna + 1];

  return (
    <article
      data-tarjeta={tarjeta.id}
      draggable={puedeOperar}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", tarjeta.id);
        alArrastrar();
      }}
      onDragEnd={alTerminar}
      className={cn(
        "panel p-3 transition-opacity duration-200",
        puedeOperar && "lg:cursor-grab",
        atenuada && "opacity-40",
      )}
    >
      <Link
        href={`/admin/tareas/${tarjeta.id}`}
        className="block cursor-pointer text-sm leading-snug font-medium break-words hover:underline"
      >
        {tarjeta.titulo}
      </Link>

      <div className="mt-2 flex items-center gap-3">
        <div className="text-muted flex flex-1 flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          {tarjeta.asignado && <Inicial nombre={tarjeta.asignado.nombre} />}
          {tarjeta.comentarios > 0 && (
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="size-3.5" aria-hidden />
              {tarjeta.comentarios}
              <span className="sr-only">
                {tarjeta.comentarios === 1 ? " comentario" : " comentarios"}
              </span>
            </span>
          )}
          {tarjeta.adjuntos > 0 && (
            <span className="inline-flex items-center gap-1">
              <Paperclip className="size-3.5" aria-hidden />
              {tarjeta.adjuntos}
              <span className="sr-only">
                {tarjeta.adjuntos === 1 ? " imagen" : " imágenes"}
              </span>
            </span>
          )}
        </div>

        {puedeOperar && (
          <div className="flex shrink-0 items-center gap-1">
            {anterior && (
              <BotonMover
                etiqueta={`Mover a ${tituloDeColumna(anterior)}`}
                alPulsar={() => alMover(anterior)}
                grande={<ArrowUp className="size-4" aria-hidden />}
                ancha={<ArrowLeft className="size-4" aria-hidden />}
              />
            )}
            {siguiente && (
              <BotonMover
                etiqueta={`Mover a ${tituloDeColumna(siguiente)}`}
                alPulsar={() => alMover(siguiente)}
                grande={<ArrowDown className="size-4" aria-hidden />}
                ancha={<ArrowRight className="size-4" aria-hidden />}
              />
            )}
          </div>
        )}
      </div>
    </article>
  );
}

/**
 * Con una sola columna visible por fila (móvil) mover es subir o bajar; con
 * tres columnas lado a lado (escritorio) es ir a izquierda o derecha.
 */
function BotonMover({
  etiqueta,
  alPulsar,
  grande,
  ancha,
}: {
  etiqueta: string;
  alPulsar: () => void;
  grande: React.ReactNode;
  ancha: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={alPulsar}
      aria-label={etiqueta}
      title={etiqueta}
      className="text-muted hover:text-foreground flex size-11 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 hover:bg-ink-700/8 lg:size-9 dark:hover:bg-white/10"
    >
      <span className="lg:hidden">{grande}</span>
      <span className="hidden lg:inline">{ancha}</span>
    </button>
  );
}

function NuevaTarea({
  columna,
  alFallar,
}: {
  columna: ColumnaId;
  alFallar: (mensaje: string | null) => void;
}) {
  const [abierta, setAbierta] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [pendiente, iniciar] = useTransition();
  const campo = useRef<HTMLInputElement>(null);

  if (!abierta) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-2 w-full justify-start"
        onClick={() => setAbierta(true)}
      >
        <Plus aria-hidden />
        Añadir tarea
      </Button>
    );
  }

  const cerrar = () => {
    setAbierta(false);
    setTitulo("");
  };

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) return;
    alFallar(null);

    iniciar(async () => {
      const r = await crearTarea(titulo, columna);
      if (!r.ok) {
        alFallar(r.error);
        return;
      }
      // Se queda abierto para cargar varias seguidas.
      setTitulo("");
      campo.current?.focus();
    });
  };

  return (
    <form
      onSubmit={enviar}
      className="mt-2 space-y-2"
      onKeyDown={(e) => {
        if (e.key === "Escape") cerrar();
      }}
    >
      <Input
        ref={campo}
        autoFocus
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
        placeholder="¿Qué hay que hacer?"
        aria-label={`Título de la nueva tarea en ${tituloDeColumna(columna)}`}
        maxLength={120}
        disabled={pendiente}
      />
      <div className="flex gap-2">
        <Button
          type="submit"
          size="sm"
          loading={pendiente}
          disabled={!titulo.trim()}
        >
          Añadir
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={cerrar}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
