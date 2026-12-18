import { MarcoAdmin } from "@/components/admin-marco";
import { requerirAdmin } from "@/server/admin-session";
import { contarPendientes } from "@/server/modules/soporte";

export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Verificación real: sesión válida, segundo factor activo y rol conocido.
  const sesion = await requerirAdmin();

  // Mensajes nuevos en la bandeja, para el contador del menú. El rol lectura
  // no ve la bandeja, así que a ese rol ni se le consulta.
  const { nuevos } =
    sesion.rol === "lectura" ? { nuevos: 0 } : await contarPendientes();

  return (
    <MarcoAdmin
      rol={sesion.rol}
      nuevos={nuevos}
      nombre={sesion.nombre}
      email={sesion.email}
    >
      {children}
    </MarcoAdmin>
  );
}
