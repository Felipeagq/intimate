import { and, count, eq, notExists, sql } from "drizzle-orm";
import { db } from "../db/client";
import {
  agreementConfirmations,
  checkinResponses,
  coupleAgreements,
  devotionalResponses,
  devotionals,
  weeklyCheckins,
} from "../db/schema-app";
import { fechaLocal, inicioDeSemana } from "./fecha";
import { contarPromesasNuevasDeLaPareja } from "./promesas";

export type AvisosNavegacion = {
  /** La pareja ya eligió el pasaje de hoy y esta persona aún no escribió. */
  devocional: boolean;
  /** Check-in sin responder, acuerdos por confirmar y promesas nuevas de la pareja. */
  pareja: number;
};

export const SIN_AVISOS: AvisosNavegacion = { devocional: false, pareja: 0 };

/**
 * Lo que está esperando a esta persona, para marcarlo en la navegación.
 *
 * Son cuatro consultas pequeñas y en paralelo: aquí no hace falta traer los
 * textos, solo saber si hay algo pendiente. Los criterios son los mismos que
 * usa el espacio de pareja para sus globos (`PanelPareja`), para que la
 * marca de afuera y la de adentro nunca se contradigan.
 *
 * El llamador ya comprobó que la persona es miembro de la pareja.
 */
export async function avisosDeNavegacion(
  userId: string,
  coupleId: string,
  zona: string,
  promesasVistasEn: Date | null,
): Promise<AvisosNavegacion> {
  const hoy = fechaLocal(zona);
  const semana = inicioDeSemana(hoy);

  const [devocionalHoy, checkinSemana, acuerdos, promesasNuevas] = await Promise.all([
    db
      .select({ respuesta: devotionalResponses.id })
      .from(devotionals)
      .leftJoin(
        devotionalResponses,
        and(
          eq(devotionalResponses.devotionalId, devotionals.id),
          eq(devotionalResponses.autorId, userId),
        ),
      )
      .where(
        and(
          eq(devotionals.coupleId, coupleId),
          eq(devotionals.scope, "pareja"),
          eq(devotionals.fechaLocal, hoy),
        ),
      )
      .limit(1),

    db
      .select({ respuesta: checkinResponses.id })
      .from(weeklyCheckins)
      .leftJoin(
        checkinResponses,
        and(
          eq(checkinResponses.checkinId, weeklyCheckins.id),
          eq(checkinResponses.autorId, userId),
        ),
      )
      .where(
        and(
          eq(weeklyCheckins.coupleId, coupleId),
          eq(weeklyCheckins.semanaInicio, semana),
        ),
      )
      .limit(1),

    // Un acuerdo está "por confirmar" para esta persona si no lo confirmó.
    db
      .select({ n: count() })
      .from(coupleAgreements)
      .where(
        and(
          eq(coupleAgreements.coupleId, coupleId),
          notExists(
            db
              .select({ uno: sql`1` })
              .from(agreementConfirmations)
              .where(
                and(
                  eq(agreementConfirmations.agreementId, coupleAgreements.id),
                  eq(agreementConfirmations.userId, userId),
                ),
              ),
          ),
        ),
      ),

    contarPromesasNuevasDeLaPareja(userId, promesasVistasEn),
  ]);

  // Sin fila de check-in todavía, nadie respondió: también está pendiente.
  const checkinPendiente = checkinSemana.length === 0 || !checkinSemana[0].respuesta;

  return {
    devocional: devocionalHoy.length > 0 && !devocionalHoy[0].respuesta,
    pareja: (checkinPendiente ? 1 : 0) + (acuerdos[0]?.n ?? 0) + promesasNuevas,
  };
}
