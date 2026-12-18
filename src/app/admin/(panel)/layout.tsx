import Link from "next/link";
import { AdminNav } from "@/components/admin-nav";
import { AdminMenuMovil } from "@/components/admin-menu-movil";
import { LogoMark } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { CerrarSesionAdmin } from "@/components/cerrar-sesion-admin";
import { requerirAdmin } from "@/server/admin-session";
import { mfaAdminObligatorio } from "@/server/env";
import { contarPendientes } from "@/server/modules/soporte";

const tonoRol = { admin: "honey", soporte: "info", lectura: "neutral" } as const;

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
    <div className="mx-auto flex min-h-dvh max-w-7xl gap-6 px-3 sm:px-4">
      <aside className="hidden w-60 shrink-0 py-6 md:block">
        <div className="sticky top-6 space-y-6">
          <Link
            href="/admin"
            className="flex cursor-pointer items-center gap-2.5 px-2"
          >
            <LogoMark className="size-7" />
            <span className="font-display text-lg">Intimate</span>
            <Badge tone="neutral" className="text-[0.6rem]">
              Panel
            </Badge>
          </Link>

          <AdminNav rol={sesion.rol} nuevos={nuevos} />

          <div className="panel p-4">
            <p className="text-muted text-xs">Sesión</p>
            <p className="mt-1 truncate text-sm font-medium">{sesion.email}</p>
            <Badge tone={tonoRol[sesion.rol]} className="mt-2">
              {sesion.rol}
            </Badge>
            <CerrarSesionAdmin />
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1 pb-6 md:py-6">
        <AdminMenuMovil rol={sesion.rol} email={sesion.email} nuevos={nuevos} />
        {!mfaAdminObligatorio && (
          <p
            role="status"
            className="mb-4 rounded-2xl bg-amber-600/12 px-4 py-3 text-sm text-amber-900 dark:text-amber-200"
          >
            El segundo factor está desactivado (ADMIN_MFA_OBLIGATORIO=false):
            ahora basta la contraseña para entrar al panel.
          </p>
        )}
        <main>{children}</main>
      </div>
    </div>
  );
}
