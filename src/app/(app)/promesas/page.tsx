import { redirect } from "next/navigation";

/**
 * Promesas ya no es un módulo propio: vive dentro de Pareja. Esta ruta se
 * conserva para que los enlaces y favoritos viejos sigan funcionando.
 */
export default function PromesasPage() {
  redirect("/pareja?seccion=palabras&vista=promesas");
}
