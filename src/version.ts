/**
 * Versión de Intimate: el único lugar donde se cambia.
 *
 * Se muestra al pie del acceso al panel y de su barra lateral. Para publicar
 * una versión nueva basta con editar `VERSION`; el resto de la app la lee de
 * aquí. Se sigue el formato MAYOR.MENOR.PARCHE:
 *   - MAYOR: un cambio que rompe cómo se usaba algo.
 *   - MENOR: una función nueva.
 *   - PARCHE: una corrección.
 */
export const VERSION = "0.1.0";

/** Cómo se escribe en pantalla: "v0.1.0". */
export const VERSION_ETIQUETA = `v${VERSION}`;
