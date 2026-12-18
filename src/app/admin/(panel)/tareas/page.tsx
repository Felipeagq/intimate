import { PageHeader } from "@/components/ui/page-header";
import { puede, requerirAdmin } from "@/server/admin-session";
import { tableroDeTareas } from "@/server/modules/tareas";
import { TableroTareas } from "./tablero";

export const metadata = { title: "Tareas" };

export default async function TareasPage() {
  // Verlo está abierto a los tres roles; cada acción vuelve a exigir el suyo.
  const sesion = await requerirAdmin();
  const tablero = await tableroDeTareas();
  const puedeOperar = puede(sesion.rol, "operar");

  return (
    <div>
      <PageHeader
        eyebrow="Equipo"
        title="Tareas"
        description={
          puedeOperar
            ? "Arrastra una tarea a otra columna, o usa las flechas de la tarjeta. Entra en una para añadir imágenes y comentarios."
            : "Solo lectura: tu rol puede ver las tareas pero no cambiarlas."
        }
      />
      <TableroTareas inicial={tablero} puedeOperar={puedeOperar} />
    </div>
  );
}
