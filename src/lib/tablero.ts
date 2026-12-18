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
