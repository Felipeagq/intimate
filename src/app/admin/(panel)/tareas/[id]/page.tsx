import { redirect } from "next/navigation";

/**
 * Las tareas ya no tienen página propia: se abren en un modal sobre el
 * tablero. Esta ruta queda solo para que los enlaces anteriores sigan
 * funcionando.
 */
export default async function TareaRedirige({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/admin/tareas?tarea=${encodeURIComponent(id)}`);
}
