/**
 * Genera una contraseña aleatoria para dársela a alguien del equipo.
 *
 * Usa el generador criptográfico del navegador. El alfabeto tiene 64
 * caracteres, que divide exacto los 256 valores de un byte: así cada carácter
 * sale con la misma probabilidad, sin el sesgo del módulo. Con 20 caracteres
 * son 120 bits de entropía.
 */
const ALFABETO =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

export function generarContrasena(largo = 20): string {
  const bytes = new Uint8Array(largo);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join("");
}
