import Link from "next/link";
import { UserPlus } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { AvatarPareja } from "@/components/ui/avatar";
import { PanelPareja } from "./panel-pareja";
import { BloquePromesas } from "./bloque-promesas";
import { contextoApp, rachaCompartida } from "@/server/session";
import { checkinDeLaSemana, avancePlan } from "@/server/modules/checkin";
import { listarAcuerdos, listarAfirmaciones } from "@/server/modules/acuerdos";
import {
  contarPromesas,
  listarPromesas,
  listarPromesasDeLaPareja,
} from "@/server/modules/promesas";
import { PLANTILLAS_ACUERDO } from "@/content/plan-noviazgo";
import { formatDate } from "@/lib/utils";
import { fechaLocal, proximoHito } from "@/server/modules/fecha";
import type { Promesa, Seccion, VistaPalabras } from "./tipos";

export const metadata = { title: "Pareja" };

const SECCIONES: Seccion[] = ["resumen", "checkin", "plan", "acuerdos", "palabras"];

export default async function ParejaPage({
  searchParams,
}: {
  searchParams: Promise<{ seccion?: string; vista?: string }>;
}) {
  const ctx = await contextoApp();
  const { seccion, vista } = await searchParams;
  const seccionInicial = SECCIONES.find((s) => s === seccion) ?? "resumen";
  // "De {nombre}" solo existe con pareja; sin ella cae en las promesas propias.
  const vistaInicial: VistaPalabras =
    vista === "promesas" || (vista === "de-pareja" && !ctx.pareja)
      ? "promesas"
      : vista === "de-pareja"
        ? "de-pareja"
        : "palabras";

  // Las promesas son de cada persona y no dependen de la pareja: se piden
  // antes de saber si la hay, porque quien aún no se vincula también las ve.
  const [listaPromesas, conteoPromesas, deLaPareja] = await Promise.all([
    listarPromesas(ctx.userId),
    contarPromesas(ctx.userId),
    ctx.pareja ? listarPromesasDeLaPareja(ctx.userId) : Promise.resolve([]),
  ]);
  const promesas: Promesa[] = listaPromesas.map((p) => ({
    id: p.id,
    cita: p.cita,
    texto: p.texto,
    contexto: p.contexto,
    etiquetas: p.etiquetas,
    cumplida: p.cumplida,
    cumplidaEn: p.cumplidaEn?.toISOString() ?? null,
    testimonio: p.testimonio,
    createdAt: p.createdAt.toISOString(),
    // Cuenta como compartida solo si es con la pareja de ahora: una marca de
    // una pareja anterior ya no le da acceso a nadie.
    compartida: !!p.coupleId && p.coupleId === ctx.pareja?.coupleId,
  }));
  const promesasDeLaPareja: Promesa[] = deLaPareja.map((p) => ({
    id: p.id,
    cita: p.cita,
    texto: p.texto,
    contexto: p.contexto,
    etiquetas: p.etiquetas,
    cumplida: p.cumplida,
    cumplidaEn: p.cumplidaEn?.toISOString() ?? null,
    testimonio: p.testimonio,
    createdAt: p.createdAt.toISOString(),
  }));

  if (!ctx.pareja) {
    return (
      <div className="space-y-4">
        <PageHeader eyebrow="Espacio de pareja" title="Todavía están los dos por juntarse" />

        <Card className="flex items-start gap-4 p-5 sm:p-6">
          <span className="bg-honey-300/40 text-ink-700 dark:text-honey-300 flex size-11 shrink-0 items-center justify-center rounded-xl dark:bg-white/10">
            <UserPlus className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg">Invita a tu pareja</h2>
            <p className="text-muted mt-1 text-sm leading-relaxed">
              Aquí vivirán el check-in semanal, los acuerdos que ambos confirman,
              las palabras de afirmación y el plan para conocerse a fondo. Se abre
              cuando acepte la invitación. Mientras tanto, tus promesas están aquí
              abajo.
            </p>
            <Link href="/vincular" className={buttonStyles({ size: "sm", className: "mt-4" })}>
              Generar código
            </Link>
          </div>
        </Card>

        <BloquePromesas
          promesas={promesas}
          total={conteoPromesas.total}
          cumplidas={conteoPromesas.cumplidas}
        />
      </div>
    );
  }

  const hito = proximoHito(
    fechaLocal(ctx.zona, ctx.pareja.vinculadaEn),
    fechaLocal(ctx.zona),
  );

  const [checkin, plan, acuerdos, afirmaciones, racha] = await Promise.all([
    checkinDeLaSemana(
      ctx.userId,
      ctx.pareja.coupleId,
      ctx.pareja.parejaId,
      ctx.zona,
    ),
    avancePlan(ctx.userId, ctx.pareja.coupleId),
    listarAcuerdos(ctx.userId, ctx.pareja.coupleId),
    listarAfirmaciones(ctx.userId, ctx.pareja.coupleId),
    rachaCompartida(ctx.pareja.coupleId, ctx.zona),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="Espacio de pareja"
        title={`${ctx.nombre} y ${ctx.pareja.parejaNombre}`}
        description={`Vinculados desde el ${formatDate(ctx.pareja.vinculadaEn, {
          day: "numeric",
          month: "long",
          year: "numeric",
        })}`}
        leading={
          <AvatarPareja
            unoUrl={ctx.fotoUrl}
            unoNombre={ctx.nombre}
            dosUrl={ctx.parejaFotoUrl}
            dosNombre={ctx.pareja.parejaNombre}
            tamano="md"
            anillo="fino"
            className="shrink-0"
          />
        }
      />

      <PanelPareja
        miId={ctx.userId}
        nombrePareja={ctx.pareja.parejaNombre}
        checkin={{
          semanaInicio: checkin.semanaInicio,
          preguntas: [...checkin.preguntas],
          misRespuestas: checkin.misRespuestas,
          respuestasPareja: checkin.respuestasPareja,
          yoRespondi: checkin.yoRespondi,
          parejaRespondio: checkin.parejaRespondio,
          revelado: checkin.revelado,
        }}
        plan={{
          semana: plan.semana,
          totalSemanas: plan.totalSemanas,
          temaActual: plan.temaActual,
          completados: plan.completados.map((t) => t.titulo),
          siguientes: plan.siguientes.map((t) => t.titulo),
        }}
        acuerdos={acuerdos.map((a) => ({
          id: a.id,
          titulo: a.titulo,
          descripcion: a.descripcion,
          estado: a.estado,
          proximaRevision: a.proximaRevision,
          confirmadoPorMi: a.confirmadoPorMi,
          confirmadoPorAmbos: a.confirmadoPorAmbos,
        }))}
        plantillas={PLANTILLAS_ACUERDO}
        racha={racha}
        diasJuntos={ctx.pareja.diasJuntos}
        hito={{ dias: hito.dias, etiqueta: hito.etiqueta }}
        seccionInicial={seccionInicial}
        vistaInicial={vistaInicial}
        promesas={promesas}
        totalPromesas={conteoPromesas.total}
        promesasCumplidas={conteoPromesas.cumplidas}
        promesasDeLaPareja={promesasDeLaPareja}
        afirmaciones={afirmaciones.map((a) => ({
          id: a.id,
          mensaje: a.mensaje,
          favorita: a.favorita,
          mia: a.deId === ctx.userId,
          createdAt: a.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
