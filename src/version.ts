import { version } from "../package.json";

/**
 * Versión de Intimate: se lee de `package.json`, que es el único lugar donde
 * se cambia (a mano o con `pnpm version patch|minor|major`). Este archivo es
 * por donde la app la consume; no se edita.
 *
 * Se muestra al pie del acceso al panel y de su barra lateral. Se sigue el
 * formato MAYOR.MENOR.PARCHE:
 *   - MAYOR: un cambio que rompe cómo se usaba algo.
 *   - MENOR: una función nueva.
 *   - PARCHE: una corrección.
 *
 * Se importa solo `version` para que el resto de `package.json` (scripts y
 * dependencias) no viaje al navegador.
 */
export const VERSION: string = version;

/** Cómo se escribe en pantalla: "v0.1.0". */
export const VERSION_ETIQUETA = `v${VERSION}`;
