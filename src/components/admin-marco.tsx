import { AdminMenuMovil } from "@/components/admin-menu-movil";
import { BarraLateralAdmin } from "@/components/admin-sidebar";
import type { Rol } from "@/server/auth-admin";

/**
 * Marco del panel: barra lateral (escritorio) o barra superior con cajón
 * (teléfono), y el contenido a un ancho cómodo. `admin-ui` activa los estilos
 * minimalistas de globals.css para todo lo que haya dentro.
 */
export function MarcoAdmin({
  rol,
  nuevos,
  nombre,
  email,
  children,
}: {
  rol: Rol;
  nuevos: number;
  nombre: string;
  email: string;
  children: React.ReactNode;
}) {
  return (
    <div className="admin-ui bg-background text-foreground flex min-h-dvh text-sm">
      <BarraLateralAdmin rol={rol} nuevos={nuevos} nombre={nombre} email={email} />

      <div className="min-w-0 flex-1">
        <AdminMenuMovil rol={rol} nombre={nombre} email={email} nuevos={nuevos} />

        <div className="mx-auto w-full max-w-[96rem] px-4 pt-5 pb-10 sm:px-6 md:pt-8 lg:px-10">
          <main>{children}</main>
        </div>
      </div>
    </div>
  );
}
