import { InicioView } from "./inicio-view";
import { contextoApp, rachaCompartida } from "@/server/session";
import { obtenerMetricas } from "@/server/modules/oracion";
import { promesaDelDia } from "@/server/modules/promesas";
import {
  devocionalDeParejaHoy,
  devocionalPersonalAbierto,
} from "@/server/modules/devocional";
import { checkinDeLaSemana } from "@/server/modules/checkin";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Inicio" };

export default async function InicioPage() {
  const ctx = await contextoApp();
  const pareja = ctx.pareja;

  // Todo lo que pinta Inicio es independiente entre sí: se pide a la vez, no
  // una cosa tras otra.
  const [metricas, promesa, devocionalPareja, personal, checkin, racha] =
    await Promise.all([
      obtenerMetricas(ctx.userId, ctx.zona),
      promesaDelDia(ctx.userId, ctx.zona),
      pareja
        ? devocionalDeParejaHoy(
            ctx.userId,
            pareja.coupleId,
            pareja.parejaId,
            ctx.zona,
          )
        : null,
      pareja ? null : devocionalPersonalAbierto(ctx.userId, ctx.zona),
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
        devocionalPersonal: personal && {
          pasaje: personal.pasaje,
          completado: personal.completado,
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
        rachaPersonal: metricas.racha,
        constanciaDelMes: metricas.constanciaDelMes,
        promesa: promesa && {
          texto: promesa.texto,
          cita: promesa.cita,
          guardada: promesa.contexto
            ? `La guardaste el ${formatDate(promesa.createdAt)}: ${promesa.contexto}`
            : null,
        },
      }}
    />
  );
}
