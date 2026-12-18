import Link from "next/link";
import { Settings } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { BottomNav, Sidebar } from "@/components/app-nav";
import { Card } from "@/components/ui/card";
import { AvatarPareja } from "@/components/ui/avatar";
import { BarraSuperior, CabeceraProvider } from "@/components/cabecera-app";
import type { AvisosNavegacion } from "@/server/modules/avisos";

/**
 * El marco de toda la app: barra lateral en escritorio, barra inferior y
 * cabecera en el móvil. Recibe datos ya resueltos y no consulta nada, así que
 * el layout lo alimenta con la sesión real y se puede pintar igual con datos
 * de ejemplo.
 */
export function AppShell({
  children,
  nombre,
  fotoUrl,
  pareja,
  racha,
  avisos,
}: {
  children: React.ReactNode;
  nombre: string;
  fotoUrl: string | null;
  pareja: { nombre: string; fotoUrl: string | null } | null;
  racha: number;
  avisos: AvisosNavegacion;
}) {
  return (
    <CabeceraProvider cuenta={{ nombre, fotoUrl }}>
      <div className="mx-auto flex min-h-dvh max-w-6xl gap-6 px-3 sm:px-4">
        <aside className="hidden w-60 shrink-0 py-6 lg:block">
          <div className="sticky top-6 space-y-6">
            <Link href="/inicio" className="block cursor-pointer px-2">
              <Logo />
            </Link>
            <Sidebar avisos={avisos} />

            {/* La invitación a la pareja vive en Inicio, que es donde se mira
                primero: repetirla aquí la dejaba dos veces en la misma pantalla. */}
            {pareja && (
              <Card className="p-4">
                <AvatarPareja
                  unoUrl={fotoUrl}
                  unoNombre={nombre}
                  dosUrl={pareja.fotoUrl}
                  dosNombre={pareja.nombre}
                  tamano="sm"
                  className="mb-3"
                />
                <p className="text-muted text-xs">Racha de pareja</p>
                <p className="font-display mt-1 text-3xl">
                  {racha}
                  <span className="text-muted ml-1.5 text-sm">
                    {racha === 1 ? "día" : "días"}
                  </span>
                </p>
                <p className="text-muted mt-2 text-xs leading-relaxed">
                  {racha === 0
                    ? "Empieza hoy: cuenta los días en que los dos oran."
                    : "Días en que los dos estuvieron."}
                </p>
              </Card>
            )}

            <Link
              href="/ajustes"
              className="text-muted hover:text-foreground flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl px-4 text-sm font-medium transition-colors duration-200"
            >
              <Settings className="size-5" aria-hidden />
              Ajustes
            </Link>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <BarraSuperior />

          {/* pt-4: ya no hay barra fija arriba en reposo. pb-28 reserva el alto
              de la barra inferior flotante en el móvil. */}
          <main className="pt-4 pb-28 lg:py-6 lg:pb-12">{children}</main>
        </div>

        <BottomNav avisos={avisos} />
      </div>
    </CabeceraProvider>
  );
}
