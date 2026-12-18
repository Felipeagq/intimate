import { OracionView } from "./oracion-view";
import { contextoApp } from "@/server/session";
import { listarPeticiones, obtenerMetricas } from "@/server/modules/oracion";

export const metadata = { title: "Oración" };

export default async function OracionPage() {
  const ctx = await contextoApp();

  const [metricas, peticiones] = await Promise.all([
    obtenerMetricas(ctx.userId, ctx.zona),
    listarPeticiones(ctx.userId, ctx.pareja?.coupleId),
  ]);

  return (
    <OracionView
      hoyRegistrado={metricas.hoyRegistrado}
      metricas={metricas}
      nombrePareja={ctx.pareja?.parejaNombre ?? null}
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
