import { AppShell } from "@/components/app-shell";
import { DetectarZona } from "@/components/detectar-zona";
import { contextoApp, rachaCompartida } from "@/server/session";
import { avisosDeNavegacion, SIN_AVISOS } from "@/server/modules/avisos";
import { leerPromesasVistas } from "@/server/promesas-vistas";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await contextoApp();

  // La racha y los pendientes son independientes: se piden a la vez.
  const [racha, avisos] = ctx.pareja
    ? await Promise.all([
        rachaCompartida(ctx.pareja.coupleId, ctx.zona),
        leerPromesasVistas(ctx.userId).then((vistas) =>
          avisosDeNavegacion(ctx.userId, ctx.pareja!.coupleId, ctx.zona, vistas),
        ),
      ])
    : [0, SIN_AVISOS];

  return (
    <>
      <AppShell
        nombre={ctx.nombre}
        fotoUrl={ctx.fotoUrl}
        pareja={
          ctx.pareja
            ? { nombre: ctx.pareja.parejaNombre, fotoUrl: ctx.parejaFotoUrl }
            : null
        }
        racha={racha}
        avisos={avisos}
      >
        {children}
      </AppShell>
      <DetectarZona confirmada={ctx.zonaConfirmada} />
    </>
  );
}
