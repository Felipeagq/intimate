import { redirect } from "next/navigation";

/**
 * Oración ya no es un módulo propio: vive en Devocionales, debajo del
 * devocional de hoy. Esta ruta se conserva para que los enlaces y favoritos
 * viejos sigan funcionando.
 */
export default function OracionPage() {
  redirect("/devocional#oracion");
}
