import { requerirAdmin, puede } from "@/server/admin-session";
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

  return (
    <TableroTareas
      inicial={tablero}
      miembros={miembros}
      puedeOperar={puede(sesion.rol, "operar")}
      miEmail={sesion.email}
      esAdmin={sesion.rol === "admin"}
    />
  );
}
