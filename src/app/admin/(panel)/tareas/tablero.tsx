"use client";

import {
  useCallback,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  GripVertical,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/page-header";
import { cn, formatDateOnly } from "@/lib/utils";
import {
  COLUMNAS,
  COLUMNAS_IDS,
  PRIORIDADES,
  colocar,
  estadoDeFecha,
  hoyLocal,
  tituloDeColumna,
  tituloDePrioridad,
  type ColumnaId,
  type EstadoFecha,
  type PrioridadId,
} from "@/lib/tablero";
import type { MiembroEquipo, Tablero, Tarjeta } from "@/server/modules/tareas";
import { apiReal, type ApiTareas } from "./api-tareas";
import { useArrastre } from "./arrastre";
import { ModalTarea } from "./modal-tarea";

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

/** Sin tildes ni mayúsculas, para que "revisión" encuentre "Revision". */
const normalizar = (s: string) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

const sinSuscripcion = () => () => {};

/**
 * El día de hoy en la zona de quien mira. En el servidor es null: no sabe esa
 * zona, y calcularlo allí daría fechas distintas a las del navegador.
 */
function useHoy() {
  return useSyncExternalStore(sinSuscripcion, hoyLocal, () => null);
}

type FiltroPersona = "todos" | "sin" | string;

const PUNTO_COLUMNA: Record<ColumnaId, string> = {
  por_hacer: "bg-slate-400",
  en_curso: "bg-sky-500",
  hecho: "bg-emerald-500",
};

/**
 * Tablero de tres columnas.
 *
 * Una tarea se abre en un modal al hacer clic. Se puede mover de dos maneras:
 * arrastrándola (ratón, dedo o lápiz) o con las flechas de la tarjeta
 * (teclado y lector de pantalla). El cambio se ve al instante y se guarda en
 * segundo plano; si falla, vuelve a como estaba.
 *
 * El modal vive en la URL (`?tarea=<id>`): se puede compartir el enlace, el
 * botón Atrás lo cierra y recargar la página lo conserva.
 */
export function TableroTareas({
  inicial,
  miembros,
  puedeOperar,
  miEmail,
  esAdmin,
  api = apiReal,
}: {
  inicial: Tablero;
  miembros: MiembroEquipo[];
  puedeOperar: boolean;
  miEmail: string;
  esAdmin: boolean;
  /** Solo para probar la pantalla sin servidor; en la app no se pasa. */
  api?: ApiTareas;
}) {
  // El servidor manda la verdad; el estado local solo adelanta el movimiento.
  const [previo, setPrevio] = useState(inicial);
  const [columnas, setColumnas] = useState(inicial);
  if (inicial !== previo) {
    setPrevio(inicial);
    setColumnas(inicial);
  }

  const [error, setError] = useState<string | null>(null);
  const [, iniciar] = useTransition();
  const hoy = useHoy();

  /* ------------------------------------------------------------- modal */

  const pathname = usePathname();
  const tareaAbierta = useSearchParams().get("tarea");
  const abiertaPorClic = useRef(false);

  const abrirTarea = (id: string) => {
    abiertaPorClic.current = true;
    window.history.pushState(null, "", `${pathname}?tarea=${encodeURIComponent(id)}`);
  };

  const cerrarTarea = useCallback(() => {
    if (abiertaPorClic.current) {
      // Se abrió desde el tablero: volver atrás no deja una entrada de más.
      abiertaPorClic.current = false;
      window.history.back();
    } else {
      // Se llegó con el enlace directo: no hay a dónde volver dentro del tablero.
      window.history.replaceState(null, "", pathname);
    }
  }, [pathname]);

  /* ----------------------------------------------------------- filtros */

  const [busqueda, setBusqueda] = useState("");
  const [persona, setPersona] = useState<FiltroPersona>("todos");
  const [prioridad, setPrioridad] = useState<PrioridadId | "todas">("todas");
  // En el móvil los filtros se pliegan tras un botón para dejar sitio a las tareas.
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);

  const filtrosActivos =
    (persona !== "todos" ? 1 : 0) + (prioridad !== "todas" ? 1 : 0);
  const hayFiltros = busqueda.trim() !== "" || filtrosActivos > 0;

  const limpiarFiltros = () => {
    setBusqueda("");
    setPersona("todos");
    setPrioridad("todas");
  };

  const consulta = normalizar(busqueda.trim());
  const coincide = (t: Tarjeta) =>
    (consulta === "" || normalizar(t.titulo).includes(consulta)) &&
    (persona === "todos" ||
      (persona === "sin" ? t.asignado === null : t.asignado?.id === persona)) &&
    (prioridad === "todas" || t.prioridad === prioridad);

  /* ------------------------------------------------------------- mover */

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
      try {
        await api.mover(id, columna, indice);
      } catch (e) {
        setError(e instanceof Error ? e.message : "No pudimos mover la tarea.");
        setColumnas(inicial);
      }
    });
  };

  /**
   * Con filtros activos solo se ven algunas tarjetas, pero el orden que se
   * guarda es el de la columna completa. Pasa un lugar entre las tarjetas
   * visibles ("antes de la tercera que veo") a su lugar real en la columna.
   */
  const indiceReal = (columna: ColumnaId, indiceVisible: number, id: string) => {
    const completas = columnas[columna].filter((t) => t.id !== id);
    const visibles = completas.filter(coincide);

    if (indiceVisible < visibles.length) {
      return completas.findIndex((t) => t.id === visibles[indiceVisible].id);
    }
    if (visibles.length > 0) {
      return completas.findIndex((t) => t.id === visibles[visibles.length - 1].id) + 1;
    }
    return completas.length;
  };

  const { arrastrando, destino, iniciar: iniciarArrastre } = useArrastre(
    (id, d) => mover(id, d.columna, indiceReal(d.columna, d.indice, id)),
  );

  return (
    <div>
      <PageHeader
        title="Tareas"
        description={
          puedeOperar
            ? undefined
            : "Solo lectura: tu rol puede ver las tareas pero no cambiarlas."
        }
        action={
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
              <Search
                className="text-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                aria-hidden
              />
              <Input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar…"
                aria-label="Buscar tareas por título"
                className="pl-10"
              />
            </div>

            <button
              type="button"
              onClick={() => setFiltrosAbiertos((v) => !v)}
              aria-expanded={filtrosAbiertos}
              aria-controls="filtros-tablero"
              className="hover:bg-ink-700/5 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-colors duration-150 sm:hidden dark:hover:bg-white/5"
            >
              <SlidersHorizontal className="size-4" aria-hidden />
              Filtros
              {filtrosActivos > 0 && (
                <span className="bg-ink-700 text-cream-100 dark:bg-honey-300 dark:text-ink-700 flex size-5 items-center justify-center rounded-full text-xs">
                  {filtrosActivos}
                  <span className="sr-only"> activos</span>
                </span>
              )}
            </button>
          </div>
        }
      />

      {error && (
        <p
          role="alert"
          className="mb-3 flex items-start gap-2 rounded-lg bg-red-600/12 px-4 py-3 text-sm text-red-900 dark:text-red-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      {/* ------------------------------------------------------- filtros */}
      <div
        className={cn(
          "mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 sm:mb-4",
          !filtrosAbiertos && !hayFiltros && "max-sm:hidden",
        )}
      >
        <div
          id="filtros-tablero"
          className={cn(
            "w-full flex-wrap items-center gap-x-4 gap-y-2 sm:flex sm:w-auto",
            filtrosAbiertos ? "flex" : "hidden",
          )}
        >
          <div
            role="group"
            aria-label="Filtrar por persona"
            className="flex flex-wrap items-center gap-1"
          >
            <ChipFiltro activo={persona === "todos"} alPulsar={() => setPersona("todos")}>
              Todos
            </ChipFiltro>
            {miembros.map((m) => (
              <ChipFiltro
                key={m.id}
                activo={persona === m.id}
                alPulsar={() => setPersona(persona === m.id ? "todos" : m.id)}
              >
                <InicialPersona nombre={m.nombre} />
                <NombreCorto nombre={m.nombre} todos={miembros} />
              </ChipFiltro>
            ))}
            <ChipFiltro
              activo={persona === "sin"}
              alPulsar={() => setPersona(persona === "sin" ? "todos" : "sin")}
            >
              Sin asignar
            </ChipFiltro>
          </div>

          <div
            role="group"
            aria-label="Filtrar por prioridad"
            className="bg-ink-700/6 inline-flex flex-wrap gap-0.5 rounded-lg p-0.5 dark:bg-white/6"
          >
            <ChipFiltro
              activo={prioridad === "todas"}
              alPulsar={() => setPrioridad("todas")}
              segmentado
            >
              Todas
            </ChipFiltro>
            {[...PRIORIDADES].reverse().map((p) => (
              <ChipFiltro
                key={p.id}
                activo={prioridad === p.id}
                alPulsar={() => setPrioridad(prioridad === p.id ? "todas" : p.id)}
                segmentado
              >
                <span className={cn("size-2 rounded-full", p.punto)} aria-hidden />
                {p.titulo}
              </ChipFiltro>
            ))}
          </div>
        </div>

        {hayFiltros && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="min-w-0 px-3"
            onClick={limpiarFiltros}
          >
            Quitar filtros
          </Button>
        )}
      </div>

      <div className="grid gap-3 lg:grid-cols-3 lg:items-start">
        {COLUMNAS.map(({ id: columna, titulo }, posicionColumna) => {
          const lista = columnas[columna];
          const visibles = lista.filter(coincide);
          const otras = visibles.filter((t) => t.id !== arrastrando);
          const sobreEsta = destino?.columna === columna;

          let vistas = 0;
          const marca = <div aria-hidden className="bg-honey-500 h-1 rounded-full" />;

          return (
            <section
              key={columna}
              data-columna={columna}
              aria-labelledby={`col-${columna}`}
              className={cn(
                "bg-ink-700/[0.03] rounded-xl border p-2 transition-colors duration-200 dark:bg-white/[0.03]",
                sobreEsta && "ring-honey-500 ring-2",
              )}
            >
              <header className="mb-2 flex items-center gap-2 px-1.5 pt-0.5">
                <span
                  aria-hidden
                  className={cn("size-2 shrink-0 rounded-full", PUNTO_COLUMNA[columna])}
                />
                <h2 id={`col-${columna}`} className="text-sm font-semibold">
                  {titulo}
                </h2>
                <span
                  className="text-muted text-xs tabular-nums"
                  aria-label={
                    visibles.length === lista.length
                      ? `${lista.length} tareas`
                      : `${visibles.length} de ${lista.length} tareas`
                  }
                >
                  {visibles.length === lista.length
                    ? lista.length
                    : `${visibles.length}/${lista.length}`}
                </span>
              </header>

              <ul className="min-h-12 space-y-1.5">
                {visibles.map((tarjeta) => {
                  const esLaArrastrada = tarjeta.id === arrastrando;
                  const antes =
                    !esLaArrastrada && sobreEsta && destino.indice === vistas;
                  if (!esLaArrastrada) vistas += 1;

                  return (
                    <li key={tarjeta.id}>
                      {antes && marca}
                      <TarjetaTarea
                        tarjeta={tarjeta}
                        indiceColumna={posicionColumna}
                        puedeOperar={puedeOperar}
                        atenuada={esLaArrastrada}
                        hoy={hoy}
                        href={`${pathname}?tarea=${encodeURIComponent(tarjeta.id)}`}
                        alAbrir={() => abrirTarea(tarjeta.id)}
                        alPulsar={(e) => iniciarArrastre(e, tarjeta.id)}
                        alMover={(hacia) => mover(tarjeta.id, hacia, 0)}
                      />
                    </li>
                  );
                })}
                {sobreEsta && destino.indice === otras.length && <li>{marca}</li>}
              </ul>

              {visibles.length === 0 && !sobreEsta && (
                <p className="text-muted px-1 pb-1 text-sm">
                  {lista.length === 0
                    ? "Sin tareas."
                    : "Ninguna coincide con los filtros."}
                </p>
              )}

              {puedeOperar && (
                <NuevaTarea
                  columna={columna}
                  api={api}
                  alFallar={setError}
                  alCrear={abrirTarea}
                />
              )}
            </section>
          );
        })}
      </div>

      {tareaAbierta && (
        <ModalTarea
          key={tareaAbierta}
          tareaId={tareaAbierta}
          miembros={miembros}
          puedeOperar={puedeOperar}
          miEmail={miEmail}
          esAdmin={esAdmin}
          api={api}
          alCerrar={cerrarTarea}
        />
      )}
    </div>
  );
}

/** Botón de filtro. `segmentado` es el estilo de píldora dentro de un grupo. */
function ChipFiltro({
  activo,
  alPulsar,
  segmentado = false,
  children,
}: {
  activo: boolean;
  alPulsar: () => void;
  segmentado?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={alPulsar}
      aria-pressed={activo}
      className={cn(
        // 36px con ratón, 44px al tacto.
        "inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-sm font-medium transition-colors duration-150 pointer-coarse:min-h-11 pointer-coarse:px-3",
        activo
          ? segmentado
            ? "bg-background text-foreground shadow-sm"
            : "bg-ink-700 text-cream-100 dark:bg-honey-300 dark:text-ink-700"
          : "text-muted hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

/**
 * Primer nombre, para que el filtro quepa en una línea. Si dos personas
 * comparten primer nombre se muestra completo; el nombre entero siempre está
 * disponible para quien usa un lector de pantalla.
 */
function NombreCorto({
  nombre,
  todos,
}: {
  nombre: string;
  todos: MiembroEquipo[];
}) {
  const primero = (n: string) => n.trim().split(/\s+/)[0] ?? n;
  const corto = primero(nombre);
  const repetido = todos.filter((m) => primero(m.nombre) === corto).length > 1;
  const visible = repetido ? nombre : corto;

  return (
    <>
      <span className="max-w-28 truncate" title={nombre}>
        {visible}
      </span>
      {visible !== nombre && (
        <span className="sr-only">{nombre.slice(visible.length)}</span>
      )}
    </>
  );
}

function InicialPersona({
  nombre,
  className,
}: {
  nombre: string;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "bg-honey-300 text-ink-700 flex size-6 shrink-0 items-center justify-center rounded-full text-[0.65rem] font-semibold",
        className,
      )}
    >
      {nombre.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

const ESTILO_FECHA: Record<EstadoFecha, string> = {
  vencida: "bg-red-600/12 text-red-900 dark:text-red-200",
  hoy: "bg-amber-500/18 text-amber-900 dark:text-amber-200",
  pronto: "bg-amber-500/12 text-amber-900 dark:text-amber-200",
  normal: "bg-ink-700/8 text-muted dark:bg-white/10",
};

const TEXTO_FECHA: Record<EstadoFecha, string> = {
  vencida: "vencida",
  hoy: "vence hoy",
  pronto: "vence pronto",
  normal: "",
};

/**
 * Tarjeta compacta: el título con la inicial de quien la lleva, y debajo una
 * sola fila con prioridad, fecha, contadores y los botones de mover.
 */
function TarjetaTarea({
  tarjeta,
  indiceColumna,
  puedeOperar,
  atenuada,
  hoy,
  href,
  alAbrir,
  alPulsar,
  alMover,
}: {
  tarjeta: Tarjeta;
  indiceColumna: number;
  puedeOperar: boolean;
  atenuada: boolean;
  hoy: string | null;
  href: string;
  alAbrir: () => void;
  alPulsar: (e: React.PointerEvent<HTMLElement>) => void;
  alMover: (columna: ColumnaId) => void;
}) {
  const anterior = COLUMNAS_IDS[indiceColumna - 1];
  const siguiente = COLUMNAS_IDS[indiceColumna + 1];
  const prioridad = PRIORIDADES.find((p) => p.id === tarjeta.prioridad)!;

  // Una tarea hecha ya no vence: no se pinta de alarma.
  const estado: EstadoFecha | null =
    tarjeta.fechaLimite && hoy
      ? tarjeta.columna === "hecho"
        ? "normal"
        : estadoDeFecha(tarjeta.fechaLimite, hoy)
      : tarjeta.fechaLimite
        ? "normal"
        : null;

  return (
    <article
      data-tarjeta={tarjeta.id}
      onPointerDown={puedeOperar ? alPulsar : undefined}
      className={cn(
        "panel flex transition-opacity duration-200 select-none",
        puedeOperar && "pointer-fine:cursor-grab",
        atenuada && "opacity-40",
      )}
    >
      {/* El asa solo se ve al tacto: con ratón se arrastra de cualquier punto.
          Es una franja de lado a lado de la tarjeta para que sea fácil de acertar. */}
      {puedeOperar && (
        <span
          data-asa
          aria-hidden
          className="text-muted hidden w-7 shrink-0 cursor-grab touch-none items-center justify-center pointer-coarse:flex"
        >
          <GripVertical className="size-4" />
        </span>
      )}

      <div className={cn("min-w-0 flex-1 p-2.5", puedeOperar && "pointer-coarse:pl-0")}>
        <div className="flex items-start gap-2">
          <a
            href={href}
            // Sin esto el navegador arrastra el enlace por su cuenta y cancela
            // el arrastre de la tarjeta.
            draggable={false}
            onClick={(e) => {
              // Con Ctrl, ⌘ o Mayús se deja al navegador abrir el enlace aparte.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              alAbrir();
            }}
            className="min-w-0 flex-1 cursor-pointer text-sm leading-snug font-medium break-words hover:underline"
          >
            {tarjeta.titulo}
          </a>
          {tarjeta.asignado && (
            <span title={`Asignada a ${tarjeta.asignado.nombre}`}>
              <InicialPersona nombre={tarjeta.asignado.nombre} />
              <span className="sr-only">Asignada a {tarjeta.asignado.nombre}</span>
            </span>
          )}
        </div>

        <div className="text-muted mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span className="text-foreground inline-flex items-center gap-1.5 rounded-md border px-1.5 py-0.5 font-medium">
            <span className={cn("size-1.5 rounded-full", prioridad.punto)} aria-hidden />
            <span className="sr-only">Prioridad </span>
            {tituloDePrioridad(tarjeta.prioridad)}
          </span>

          {tarjeta.fechaLimite && estado && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-medium",
                ESTILO_FECHA[estado],
              )}
            >
              <CalendarDays className="size-3.5" aria-hidden />
              <span className="sr-only">Fecha límite </span>
              {formatDateOnly(tarjeta.fechaLimite, { day: "numeric", month: "short" })}
              {TEXTO_FECHA[estado] && (
                <span className="sr-only"> ({TEXTO_FECHA[estado]})</span>
              )}
            </span>
          )}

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
                {tarjeta.adjuntos === 1 ? " archivo" : " archivos"}
              </span>
            </span>
          )}

          {puedeOperar && (
            <div className="-my-1 -mr-1 ml-auto flex shrink-0 items-center">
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
      </div>
    </article>
  );
}

/**
 * Con una sola columna por fila (móvil) mover es subir o bajar; con tres
 * columnas lado a lado (escritorio) es ir a izquierda o derecha. Con ratón el
 * botón es pequeño (28px) porque se arrastra; al tacto mide 44px.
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
      className="text-muted hover:text-foreground flex size-7 cursor-pointer items-center justify-center rounded-md transition-colors duration-150 hover:bg-ink-700/8 pointer-coarse:size-11 dark:hover:bg-white/10"
    >
      <span className="lg:hidden">{grande}</span>
      <span className="hidden lg:inline">{ancha}</span>
    </button>
  );
}

/**
 * Añadir rápido: se escribe el título y se crea. La tarea recién creada se abre
 * en el modal para completarla (prioridad, fecha, imágenes…) sin tener que
 * buscarla en el tablero y hacer clic.
 */
function NuevaTarea({
  columna,
  api,
  alFallar,
  alCrear,
}: {
  columna: ColumnaId;
  api: ApiTareas;
  alFallar: (mensaje: string | null) => void;
  alCrear: (id: string) => void;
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
        className="mt-1 w-full justify-start"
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
      try {
        const id = await api.crear(titulo, columna);
        cerrar();
        alCrear(id);
      } catch (e) {
        alFallar(e instanceof Error ? e.message : "No pudimos crear la tarea.");
      }
    });
  };

  return (
    <form
      onSubmit={enviar}
      className="mt-1.5 space-y-2"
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
          Crear y abrir
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={cerrar}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
