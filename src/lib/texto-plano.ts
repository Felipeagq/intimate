/**
 * Quita de un texto guardado con el editor de antes los símbolos de formato
 * (negrita, cursiva, subrayado y títulos), para mostrarlo tal cual en un
 * cuadro de texto simple. Solo toca los pares que el editor escribía; un
 * guion bajo o un asterisco suelto se quedan como están.
 */
export function aTextoPlano(markdown: string): string {
  return markdown
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/\+\+([^+\n]+)\+\+/g, "$1")
    .replace(/(?<![*\w])\*([^*\n]+)\*(?![*\w])/g, "$1")
    .replace(/^#{1,3}\s+/gm, "");
}
