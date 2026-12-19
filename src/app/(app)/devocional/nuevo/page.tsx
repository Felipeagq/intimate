import { redirect } from "next/navigation";

/**
 * Ya no hay que elegir qué tipo de devocional crear: solo existe el de pareja
 * y se elige el pasaje en la propia pantalla de Devocionales. Se conserva la
 * ruta para los enlaces viejos.
 */
export default function NuevoDevocionalPage() {
  redirect("/devocional");
}
