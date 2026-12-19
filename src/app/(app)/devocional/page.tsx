import { DevocionalView } from "./devocional-view";
import { contextoApp, resumenRachaCompartida } from "@/server/session";
import { formatDate } from "@/lib/utils";
import { devocionalDeParejaHoy } from "@/server/modules/devocional";
import { listarPeticiones, obtenerMetricas } from "@/server/modules/oracion";

export const metadata = { title: "Devocionales" };

export default async function DevocionalPage() {
  const ctx = await contextoApp();

  // Devocional de hoy, métricas, peticiones y racha no dependen entre sí.
  const [devocionalPareja, metricas, peticiones, racha] = await Promise.all([
    ctx.pareja
      ? devocionalDeParejaHoy(
          ctx.userId,
          ctx.pareja.coupleId,
          ctx.pareja.parejaId,
          ctx.zona,
        )
      : null,
    obtenerMetricas(ctx.userId, ctx.zona),
    listarPeticiones(ctx.userId, ctx.pareja?.coupleId),
    ctx.pareja ? resumenRachaCompartida(ctx.pareja.coupleId, ctx.zona) : null,
  ]);

  return (
    <DevocionalView
      tienePareja={Boolean(ctx.pareja)}
      nombrePareja={ctx.pareja?.parejaNombre ?? null}
      devocionalPareja={devocionalPareja}
      fecha={formatDate(new Date(), {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: ctx.zona,
      })}
      hoyRegistrado={metricas.hoyRegistrado}
      metricas={metricas}
      racha={racha}
      propias={peticiones.propias.map((p) => ({
        id: p.id,
        titulo: p.titulo,
        detalle: p.detalle,
        estado: p.estado,
        compartida: p.compartida,
        createdAt: p.createdAt.toISOString(),
        respondidaEn: p.respondidaEn?.toISOString() ?? null,
        nota: p.nota,
      }))}
      compartidas={peticiones.compartidas.map((p) => ({
        id: p.id,
        titulo: p.titulo,
        detalle: p.detalle,
        estado: p.estado,
        createdAt: p.createdAt.toISOString(),
      }))}
    />
  );
}
