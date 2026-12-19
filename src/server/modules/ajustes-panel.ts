import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { panelSettings } from "../db/schema-sistema";

/**
 * Ajustes del panel guardados en la base de datos.
 *
 * Se leen en casi cada petición al panel (la puerta de entrada necesita saber
 * si exige el segundo factor), así que el valor se guarda en memoria unos
 * segundos. Quien lo cambia lo actualiza al instante en su propia instancia; en
 * las demás tarda, como mucho, lo que dura la caché.
 */

const CLAVE_SEGUNDO_FACTOR = "mfa_obligatorio";
const VIGENCIA_CACHE_MS = 10_000;
const VIGENCIA_FALLO_MS = 5_000;

let cache: { valor: boolean; hasta: number } | null = null;

/**
 * Si el equipo del panel debe usar segundo factor. Apagado mientras nadie lo
 * encienda: sin fila en la tabla, basta la contraseña.
 *
 * Si la base no responde (o la tabla aún no existe), se usa el último valor
 * conocido y, sin él, apagado.
 * No se lanza el error: esto está en el camino de cada página, y un fallo aquí
 * dejaría el panel entero sin poder abrirse. Si la base está caída, de todos
 * modos tampoco hay sesiones que validar.
 */
export async function mfaAdminObligatorio(): Promise<boolean> {
  if (cache && cache.hasta > Date.now()) return cache.valor;

  try {
    const [fila] = await db
      .select({ valor: panelSettings.valor })
      .from(panelSettings)
      .where(eq(panelSettings.clave, CLAVE_SEGUNDO_FACTOR));

    const valor = fila?.valor === "true";
    cache = { valor, hasta: Date.now() + VIGENCIA_CACHE_MS };
    return valor;
  } catch (error) {
    console.error("No se pudo leer el ajuste del segundo factor:", error);
    // Se conserva el valor anterior unos segundos para no repetir la consulta
    // fallida (y el aviso) en cada petición.
    const valor = cache?.valor ?? false;
    cache = { valor, hasta: Date.now() + VIGENCIA_FALLO_MS };
    return valor;
  }
}

export async function guardarMfaAdminObligatorio(obligatorio: boolean) {
  const valor = obligatorio ? "true" : "false";

  await db
    .insert(panelSettings)
    .values({ clave: CLAVE_SEGUNDO_FACTOR, valor })
    .onConflictDoUpdate({
      target: panelSettings.clave,
      set: { valor, updatedAt: new Date() },
    });

  cache = { valor: obligatorio, hasta: Date.now() + VIGENCIA_CACHE_MS };
}
