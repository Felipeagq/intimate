/**
 * Columnas del tablero de tareas y la regla de orden dentro de ellas.
 *
 * Vive en `lib` y no en el servidor porque la usan los dos lados: el
 * navegador la aplica al soltar una tarjeta para que el cambio se vea al
 * instante, y el servidor la aplica para guardarlo. Con una sola regla no
 * pueden discrepar.
 */
export const COLUMNAS = [
  { id: "por_hacer", titulo: "Por hacer" },
  { id: "en_curso", titulo: "En curso" },
  { id: "hecho", titulo: "Hecho" },
] as const;

export type ColumnaId = (typeof COLUMNAS)[number]["id"];

export const COLUMNAS_IDS = COLUMNAS.map((c) => c.id) as [
  ColumnaId,
  ...ColumnaId[],
];

export function esColumna(valor: string): valor is ColumnaId {
  return (COLUMNAS_IDS as readonly string[]).includes(valor);
}

export function tituloDeColumna(id: ColumnaId) {
  return COLUMNAS.find((c) => c.id === id)!.titulo;
}

/**
 * Pone `id` en la posición `indice` de la lista, quitándolo antes de donde
 * estuviera. El índice cuenta sobre la lista SIN la tarjeta que se mueve, que
 * es lo que el usuario ve al arrastrarla: "antes de la tarjeta número N".
 * Un índice fuera de rango se recorta al principio o al final.
 */
export function colocar<T>(lista: readonly T[], id: T, indice: number): T[] {
  const resto = lista.filter((x) => x !== id);
  const i = Math.max(0, Math.min(Math.trunc(indice) || 0, resto.length));
  return [...resto.slice(0, i), id, ...resto.slice(i)];
}

/** Prioridades, de menor a mayor. El punto de color es el del tablero. */
export const PRIORIDADES = [
  { id: "baja", titulo: "Baja", punto: "bg-slate-500" },
  { id: "media", titulo: "Media", punto: "bg-sky-600" },
  { id: "alta", titulo: "Alta", punto: "bg-amber-600" },
  { id: "urgente", titulo: "Urgente", punto: "bg-red-600" },
] as const;

export type PrioridadId = (typeof PRIORIDADES)[number]["id"];

export const PRIORIDADES_IDS = PRIORIDADES.map((p) => p.id) as [
  PrioridadId,
  ...PrioridadId[],
];

export function esPrioridad(valor: string): valor is PrioridadId {
  return (PRIORIDADES_IDS as readonly string[]).includes(valor);
}

export function tituloDePrioridad(id: PrioridadId) {
  return PRIORIDADES.find((p) => p.id === id)!.titulo;
}

/* ---------------------------------------------------------------- fechas */

const dosDigitos = (n: number) => String(n).padStart(2, "0");

/**
 * "AAAA-MM-DD" del día de hoy en la zona del navegador. Solo tiene sentido en
 * el cliente: el servidor no sabe en qué zona está quien mira el tablero.
 */
export function hoyLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}-${dosDigitos(d.getDate())}`;
}

/** Días de `hoy` a `fecha` (ambas "AAAA-MM-DD"). Negativo = ya pasó. */
export function diasHasta(fecha: string, hoy: string): number {
  const dia = (f: string) => {
    const [a, m, d] = f.split("-").map(Number);
    return Date.UTC(a, m - 1, d);
  };
  return Math.round((dia(fecha) - dia(hoy)) / 86_400_000);
}

export type EstadoFecha = "vencida" | "hoy" | "pronto" | "normal";

/** Qué tan urgente es una fecha límite, para colorearla en la tarjeta. */
export function estadoDeFecha(fecha: string, hoy: string): EstadoFecha {
  const dias = diasHasta(fecha, hoy);
  if (dias < 0) return "vencida";
  if (dias === 0) return "hoy";
  if (dias <= 3) return "pronto";
  return "normal";
}
