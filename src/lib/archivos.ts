/**
 * Qué se puede adjuntar a una tarea. Lo usan los dos lados: el navegador
 * decide cómo prepara cada archivo y el servidor vuelve a validarlo todo.
 *
 * Las imágenes se reducen y suben como JPEG. Los demás archivos suben tal
 * cual, solo de una lista corta de formatos de documento. Quedan fuera a
 * propósito los que un navegador puede ejecutar (HTML, SVG, JavaScript).
 */
export const TIPOS_IMAGEN = ["image/jpeg", "image/png", "image/webp"] as const;

export const TIPOS_ARCHIVO = {
  "application/pdf": "pdf",
  "text/plain": "txt",
  "text/csv": "csv",
  "application/zip": "zip",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
} as const;

export const MAX_IMAGEN = 3 * 1024 * 1024; // tras reducirla en el navegador
export const MAX_ARCHIVO = 10 * 1024 * 1024;

/** Valor para `accept` del selector de archivos. */
export const ACCEPT_ARCHIVOS = Object.values(TIPOS_ARCHIVO)
  .map((ext) => `.${ext}`)
  .join(",");

const TIPO_POR_EXTENSION = Object.fromEntries(
  Object.entries(TIPOS_ARCHIVO).map(([tipo, ext]) => [ext, tipo]),
) as Record<string, string>;

export function esTipoImagen(tipo: string) {
  return (TIPOS_IMAGEN as readonly string[]).includes(tipo);
}

export function esTipoArchivo(tipo: string) {
  return tipo in TIPOS_ARCHIVO;
}

/**
 * El tipo de un archivo de documento, o null si no se admite. Los navegadores
 * a veces no informan el tipo (un .csv en Windows, un .zip), así que si el
 * suyo no está en la lista se mira la extensión.
 */
export function tipoDeArchivo(nombre: string, tipoDelNavegador: string) {
  if (esTipoArchivo(tipoDelNavegador)) return tipoDelNavegador;
  const ext = nombre.toLowerCase().split(".").pop() ?? "";
  return TIPO_POR_EXTENSION[ext] ?? null;
}

export function formatearTamano(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}
