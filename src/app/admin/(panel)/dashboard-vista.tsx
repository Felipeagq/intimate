import Link from "next/link";
import { MailWarning, ShieldAlert, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";
import { TarjetaMetrica } from "./tarjeta-metrica";
import { SelectorRango } from "./selector-rango";
import { PageHeader } from "@/components/ui/page-header";
import type {
  FilaCohorte,
  FilaModulo,
  Indicadores,
  PanoramaParejas,
  PasoEmbudo,
  PuntoDiario,
  Rango,
} from "@/server/modules/estadisticas";
import {
  DesgloseModulos,
  DistribucionRachas,
  Embudo,
  EstadoParejas,
  GraficoDiario,
  RetencionCohortes,
} from "./graficos";

export type DatosDashboard = {
  rango: Rango;
  /** Dos periodos de días: el actual y el anterior, para compararlos. */
  serie: PuntoDiario[];
  ind: Indicadores;
  panorama: PanoramaParejas;
  embudo: PasoEmbudo[];
  cohortes: FilaCohorte[];
  modulos: FilaModulo[];
  correosFallidos: number;
  reportesUrgentes: number;
  /** El rol de solo lectura no abre los listados ni la bandeja. */
  puedeVerListados: boolean;
};

/**
 * El dashboard, ya con sus datos. Está separado de la página para que la
 * página solo consulte y esta solo dibuje.
 */
export function VistaDashboard({
  rango,
  serie,
  ind,
  panorama,
  embudo,
  cohortes,
  modulos,
  correosFallidos,
  reportesUrgentes,
  puedeVerListados,
}: DatosDashboard) {
  const actual = serie.slice(-rango);
  const periodo = `últimos ${rango} días`;
  const nuevos = (n: number) => `${n > 0 ? "+" : ""}${n} en ${rango} días`;

  const tarjetas = [
    {
      label: "Parejas activas hoy",
      dato: ind.parejasActivasHoy,
      nota: "Los dos registraron oración",
      comparacion: "frente a ayer",
    },
    {
      label: "Parejas activas esta semana",
      dato: ind.parejasActivasSemana,
      nota: "Cada uno oró algún día de los últimos 7",
      comparacion: "frente a la semana anterior",
    },
    {
      label: "Media diaria de parejas activas",
      dato: ind.parejasActivasMedia,
      nota: periodo.charAt(0).toUpperCase() + periodo.slice(1),
      comparacion: `frente a los ${rango} días anteriores`,
    },
    {
      label: "Usuarios registrados",
      dato: { valor: ind.usuariosTotal, delta: null },
      nota: nuevos(ind.usuariosNuevos.valor),
    },
    {
      label: "Usuarios activos (7 días)",
      dato: ind.usuariosActivos7,
      comparacion: "frente a la semana anterior",
    },
    {
      label: "Parejas vinculadas",
      dato: { valor: ind.parejasVinculadas, delta: null },
      nota: `${nuevos(ind.parejasNuevas.valor)} · ${panorama.archivadas} archivadas`,
    },
    {
      label: "Devocionales de pareja",
      dato: ind.devocionales,
      nota: `${ind.devocionalesCompletados} completados · ${periodo}`,
      comparacion: `frente a los ${rango} días anteriores`,
    },
    {
      label: "Invitaciones aceptadas",
      dato: { valor: ind.aceptacionInvitaciones, delta: null },
      sufijo: "%",
      nota: `${ind.invitacionesEnviadas} enviadas`,
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Panel"
        title="Dashboard"
        description="Solo datos agregados. El panel no muestra devocionales, promesas, peticiones ni nada de lo que la gente escribe en la app. La única excepción son los mensajes que alguien le envía al equipo, en la Bandeja."
        action={<SelectorRango actual={rango} />}
      />

      {/* Un reporte de abuso sin atender es lo más grave que puede esperar en
          este panel, así que sale arriba de todo. */}
      {reportesUrgentes > 0 && (
        <Link
          href="/admin/bandeja"
          className="mb-4 flex cursor-pointer items-start gap-3 rounded-2xl bg-red-600/14 p-4 transition-colors duration-200 hover:bg-red-600/22"
        >
          <ShieldAlert
            className="mt-0.5 size-5 shrink-0 text-red-800 dark:text-red-300"
            aria-hidden
          />
          <span className="text-sm leading-relaxed">
            <strong className="font-medium">
              {reportesUrgentes}{" "}
              {reportesUrgentes === 1
                ? "reporte urgente sin resolver"
                : "reportes urgentes sin resolver"}
            </strong>
            . Alguien pidió ayuda o reportó un abuso. Abrir la bandeja →
          </span>
        </Link>
      )}

      {/* Un fallo de correo es silencioso para el usuario: no llega su código
          y no sabe por qué. Se avisa aquí para no depender de que alguien
          entre a mirar la pantalla de Sistema. */}
      {correosFallidos > 0 && (
        <Link
          href="/admin/sistema"
          className="mb-4 flex cursor-pointer items-start gap-3 rounded-2xl bg-amber-500/14 p-4 transition-colors duration-200 hover:bg-amber-500/22"
        >
          <MailWarning
            className="mt-0.5 size-5 shrink-0 text-amber-800 dark:text-amber-300"
            aria-hidden
          />
          <span className="text-sm leading-relaxed">
            <strong className="font-medium">
              {correosFallidos}{" "}
              {correosFallidos === 1
                ? "correo no se pudo enviar"
                : "correos no se pudieron enviar"}
            </strong>{" "}
            esta semana. Si son códigos de acceso, alguien se quedó sin poder
            entrar. Ver detalle →
          </span>
        </Link>
      )}

      {/* Dos por fila en teléfono; la primera ocupa el ancho completo. Si queda
          una suelta al final, también, para no dejar un hueco. En escritorio
          son cuatro columnas y no hace falta nada de eso. */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {tarjetas.map(({ label, dato, nota, sufijo, comparacion }, i) => {
          const esPrimera = i === 0;
          const quedaSuelta =
            i === tarjetas.length - 1 && (tarjetas.length - 1) % 2 === 1;

          return (
            <TarjetaMetrica
              key={label}
              label={label}
              dato={dato}
              nota={nota}
              sufijo={sufijo}
              comparacion={comparacion}
              destacada={esPrimera}
              className={
                esPrimera || quedaSuelta ? "col-span-2 lg:col-span-1" : undefined
              }
            />
          );
        })}
      </div>

      <div className="mt-4 space-y-4">
        <GraficoDiario
          titulo="Parejas activas por día"
          descripcion="Un día cuenta como activo cuando los dos registran oración. «Solo uno» es la pareja en la que apenas uno lo hizo."
          puntos={actual.map((p) => ({
            fecha: p.fecha,
            valores: [p.parejasAmbos, p.parejasUno],
          }))}
          series={[
            { etiqueta: "Los dos", clase: "bg-honey-500" },
            { etiqueta: "Solo uno", clase: "bg-honey-300/70" },
          ]}
          textoVacio="Ninguna pareja registró oración en este periodo."
        />

        <div className="grid gap-4 lg:grid-cols-2">
          <GraficoDiario
            titulo="Usuarios activos por día"
            descripcion="Personas que registraron oración ese día."
            puntos={actual.map((p) => ({ fecha: p.fecha, valores: [p.usuariosActivos] }))}
            series={[{ etiqueta: "Usuarios", clase: "bg-honey-500" }]}
            textoVacio="Nadie registró oración en este periodo."
          />
          <GraficoDiario
            titulo="Registros por día"
            descripcion="Cuentas nuevas."
            puntos={actual.map((p) => ({ fecha: p.fecha, valores: [p.registros] }))}
            series={[{ etiqueta: "Registros", clase: "bg-honey-500" }]}
            textoVacio="No hubo registros nuevos en este periodo."
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <EstadoParejas panorama={panorama} enlazar={puedeVerListados} />
          <DistribucionRachas buckets={panorama.rachas} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Embudo pasos={embudo} />
          <DesgloseModulos filas={modulos} />
        </div>

        <RetencionCohortes filas={cohortes} />
      </div>

      <Card flat className="mt-4 flex items-start gap-3 p-5">
        <ShieldCheck className="text-accent mt-0.5 size-5 shrink-0" aria-hidden />
        <p className="text-muted text-sm leading-relaxed">
          Estas cifras salen de contar registros, nunca de leerlos. El panel no
          tiene ninguna consulta que devuelva devocionales, promesas, peticiones
          ni afirmaciones.
        </p>
      </Card>
    </div>
  );
}
