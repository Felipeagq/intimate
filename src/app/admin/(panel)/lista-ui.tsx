import Link from "next/link";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Piezas comunes de los listados del panel (Usuarios y Parejas).
 *
 * Todo es marcado de servidor: la búsqueda, los filtros, el orden y la página
 * viven en la URL. Así un listado filtrado se puede compartir o recargar, y no
 * hace falta JavaScript para usarlo.
 */

export type Parametros = Record<string, string | undefined>;

/** Texto de un parámetro de la URL; si viene repetido, el primero. */
export function textoDe(valor: string | string[] | undefined): string | undefined {
  const t = Array.isArray(valor) ? valor[0] : valor;
  return t?.trim() ? t.trim() : undefined;
}

/** El valor, si está entre los permitidos. */
export function unoDe<T extends string>(
  valor: string | string[] | undefined,
  permitidos: readonly T[],
): T | undefined {
  const t = textoDe(valor);
  return permitidos.find((p) => p === t);
}

export function paginaDe(valor: string | string[] | undefined): number {
  const n = Number(textoDe(valor));
  return Number.isInteger(n) && n > 0 ? n : 1;
}

/**
 * URL de la lista con algunos parámetros cambiados. Un cambio de filtro u
 * orden vuelve a la primera página, a menos que el cambio sea la página misma.
 */
export function enlace(
  base: string,
  actuales: Parametros,
  cambios: Parametros,
): string {
  const siguiente: Parametros = { ...actuales, ...cambios };
  if (!("pagina" in cambios)) delete siguiente.pagina;

  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(siguiente)) {
    if (v !== undefined && v !== "" && !(k === "pagina" && v === "1")) {
      params.set(k, v);
    }
  }
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

// ---------------------------------------------------------------- Buscador

export function Buscador({
  accion,
  valor,
  etiqueta,
  placeholder,
  conservar,
}: {
  accion: string;
  valor: string;
  etiqueta: string;
  placeholder: string;
  /** Los otros parámetros activos, para que buscar no quite los filtros. */
  conservar: Parametros;
}) {
  return (
    <form action={accion} method="get" role="search" className="relative min-w-0 flex-1">
      {Object.entries(conservar).map(
        ([k, v]) =>
          v !== undefined &&
          k !== "q" &&
          k !== "pagina" && <input key={k} type="hidden" name={k} value={v} />,
      )}
      <label htmlFor="buscar-lista" className="sr-only">
        {etiqueta}
      </label>
      <Search
        className="text-muted pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
        aria-hidden
      />
      <input
        id="buscar-lista"
        name="q"
        type="search"
        defaultValue={valor}
        placeholder={placeholder}
        autoComplete="off"
        className="border-ink-700/15 placeholder:text-muted focus-visible:ring-honey-500 h-10 w-full rounded-lg border bg-transparent pr-3 pl-9 text-sm outline-none focus-visible:ring-2 dark:border-white/15"
      />
    </form>
  );
}

// ------------------------------------------------------------------ Filtros

export type OpcionFiltro = {
  /** Valor del parámetro; `undefined` es "todas" (quita el filtro). */
  valor: string | undefined;
  etiqueta: string;
  cantidad?: number;
};

export function Filtro({
  titulo,
  opciones,
  actual,
  hrefDe,
}: {
  titulo: string;
  opciones: OpcionFiltro[];
  actual: string | undefined;
  hrefDe: (valor: string | undefined) => string;
}) {
  return (
    <nav aria-label={titulo} className="flex flex-wrap items-center gap-1.5">
      <span className="text-muted mr-1 text-xs">{titulo}</span>
      {opciones.map((o) => {
        const activa = o.valor === actual;
        return (
          <Link
            key={o.valor ?? "todas"}
            href={hrefDe(o.valor)}
            aria-current={activa ? "true" : undefined}
            className={cn(
              "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-sm transition-colors duration-150 pointer-coarse:h-10",
              activa
                ? "bg-ink-700 text-cream-50 dark:bg-cream-100 dark:text-ink-950 font-medium"
                : "bg-ink-700/8 hover:bg-ink-700/14 dark:bg-white/10 dark:hover:bg-white/16",
            )}
          >
            {o.etiqueta}
            {o.cantidad !== undefined && (
              <span className={cn("text-xs tabular-nums", activa ? "opacity-70" : "text-muted")}>
                {o.cantidad.toLocaleString("es")}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

// ------------------------------------------------------- Encabezado de tabla

export function EncabezadoOrdenable({
  etiqueta,
  clave,
  orden,
  dir,
  hrefDe,
  porDefecto,
}: {
  etiqueta: string;
  clave: string;
  orden: string | undefined;
  dir: "asc" | "desc" | undefined;
  hrefDe: (orden: string, dir: "asc" | "desc") => string;
  /** La columna por la que se ordena cuando no hay `orden` en la URL. */
  porDefecto?: boolean;
}) {
  const activa = orden === clave || (!orden && porDefecto);
  const sentido = activa ? (dir ?? "desc") : undefined;
  // Un segundo clic invierte el sentido; una columna nueva empieza en descendente
  // (lo más reciente o lo más alto primero), salvo el correo, que va de la A a la Z.
  const siguiente: "asc" | "desc" = activa
    ? sentido === "desc"
      ? "asc"
      : "desc"
    : clave === "correo"
      ? "asc"
      : "desc";
  const Flecha = sentido === "asc" ? ArrowUp : ArrowDown;

  return (
    <th
      scope="col"
      aria-sort={activa ? (sentido === "asc" ? "ascending" : "descending") : undefined}
      className="group px-4 py-2.5 font-medium whitespace-nowrap"
    >
      <Link
        href={hrefDe(clave, siguiente)}
        className={cn(
          "hover:text-foreground inline-flex cursor-pointer items-center gap-1 transition-colors duration-150",
          activa && "text-foreground",
        )}
      >
        {etiqueta}
        <Flecha
          className={cn("size-3.5", !activa && "opacity-0 group-hover:opacity-40")}
          aria-hidden
        />
      </Link>
    </th>
  );
}

// --------------------------------------------------------------- Paginación

export function Paginacion({
  pagina,
  porPagina,
  total,
  hrefDe,
}: {
  pagina: number;
  porPagina: number;
  total: number;
  hrefDe: (pagina: number) => string;
}) {
  const paginas = Math.max(Math.ceil(total / porPagina), 1);
  const desde = total === 0 ? 0 : (pagina - 1) * porPagina + 1;
  const hasta = Math.min(pagina * porPagina, total);

  const clase =
    "inline-flex size-9 items-center justify-center rounded-lg transition-colors duration-150 pointer-coarse:size-11";

  return (
    <div className="mt-3 flex items-center justify-between gap-4 text-sm">
      <p className="text-muted tabular-nums" aria-live="polite">
        {desde.toLocaleString("es")}–{hasta.toLocaleString("es")} de{" "}
        {total.toLocaleString("es")}
      </p>

      {paginas > 1 && (
        <nav aria-label="Páginas" className="flex items-center gap-1">
          {pagina > 1 ? (
            <Link
              href={hrefDe(pagina - 1)}
              aria-label="Página anterior"
              className={cn(clase, "bg-ink-700/8 hover:bg-ink-700/14 cursor-pointer dark:bg-white/10 dark:hover:bg-white/16")}
            >
              <ChevronLeft className="size-4" aria-hidden />
            </Link>
          ) : (
            <span aria-hidden className={cn(clase, "opacity-30")}>
              <ChevronLeft className="size-4" />
            </span>
          )}
          <span className="text-muted px-2 tabular-nums">
            {pagina} / {paginas}
          </span>
          {pagina < paginas ? (
            <Link
              href={hrefDe(pagina + 1)}
              aria-label="Página siguiente"
              className={cn(clase, "bg-ink-700/8 hover:bg-ink-700/14 cursor-pointer dark:bg-white/10 dark:hover:bg-white/16")}
            >
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          ) : (
            <span aria-hidden className={cn(clase, "opacity-30")}>
              <ChevronRight className="size-4" />
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
