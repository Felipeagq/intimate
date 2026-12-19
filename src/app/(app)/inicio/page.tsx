import { InicioView } from "./inicio-view";
import { contextoApp, rachaCompartida } from "@/server/session";
import { obtenerMetricas } from "@/server/modules/oracion";
import { promesaDelDiaDeLosDos } from "@/server/modules/promesas";
import { devocionalDeParejaHoy } from "@/server/modules/devocional";
import { checkinDeLaSemana } from "@/server/modules/checkin";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Inicio" };

export default async function InicioPage() {
  const ctx = await contextoApp();
  const pareja = ctx.pareja;

  // Todo lo que pinta Inicio es independiente entre sí: se pide a la vez, no
  // una cosa tras otra.
  const [metricas, promesa, devocionalPareja, checkin, racha] =
    await Promise.all([
      obtenerMetricas(ctx.userId, ctx.zona),
      promesaDelDiaDeLosDos(ctx.userId, ctx.zona, pareja?.parejaNombre ?? null),
      pareja
        ? devocionalDeParejaHoy(
            ctx.userId,
            pareja.coupleId,
            pareja.parejaId,
            ctx.zona,
          )
        : null,
      pareja
        ? checkinDeLaSemana(
            ctx.userId,
            pareja.coupleId,
            pareja.parejaId,
            ctx.zona,
          )
        : null,
      pareja ? rachaCompartida(pareja.coupleId, ctx.zona) : 0,
    ]);

  return (
    <InicioView
      datos={{
        nombre: ctx.nombre,
        fecha: formatDate(new Date(), {
          weekday: "long",
          day: "numeric",
          month: "long",
          timeZone: ctx.zona,
        }),
        nombrePareja: pareja?.parejaNombre ?? null,
        devocionalPareja: devocionalPareja && {
          titulo: devocionalPareja.titulo,
          pasaje: devocionalPareja.pasaje,
          yoRespondi: devocionalPareja.yoRespondi,
          parejaRespondio: devocionalPareja.parejaRespondio,
        },
        oracionHoy: metricas.hoyRegistrado,
        // Una vez revelado el check-in ya no pide nada: sale de la lista.
        checkin:
          checkin && !checkin.revelado
            ? {
                preguntas: checkin.preguntas.length,
                yoRespondi: checkin.yoRespondi,
              }
            : null,
        rachaPareja: racha,
        constanciaDelMes: metricas.constanciaDelMes,
        promesa: promesa && {
          texto: promesa.texto,
          cita: promesa.cita,
          deNombre: promesa.deNombre,
          guardada: promesa.contexto
            ? `${promesa.deNombre ? `${promesa.deNombre} la guardó` : "La guardaste"} el ${formatDate(promesa.createdAt)}: ${promesa.contexto}`
            : null,
        },
      }}
    />
  );
}
