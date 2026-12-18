import { PageHeader } from "@/components/ui/page-header";
import { puede, requerirAdmin } from "@/server/admin-session";
import { miembrosDelEquipo, tableroDeTareas } from "@/server/modules/tareas";
import { TableroTareas } from "./tablero";

export const metadata = { title: "Tareas" };

export default async function TareasPage() {
  // Verlo está abierto a los tres roles; cada acción vuelve a exigir el suyo.
  const sesion = await requerirAdmin();
  const [tablero, miembros] = await Promise.all([
    tableroDeTareas(),
    miembrosDelEquipo(),
  ]);
  const puedeOperar = puede(sesion.rol, "operar");

  return (
    <div>
      <PageHeader
        eyebrow="Equipo"
        title="Tareas"
        // Con permiso de operar no hace falta explicar nada; solo a quien mira.
        description={puedeOperar ? undefined : "Solo lectura: tu rol puede ver las tareas pero no cambiarlas."}
      />
      <TableroTareas
        inicial={tablero}
        miembros={miembros}
        puedeOperar={puedeOperar}
        miEmail={sesion.email}
        esAdmin={sesion.rol === "admin"}
      />
    </div>
  );
}
