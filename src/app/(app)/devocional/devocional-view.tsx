import Link from "next/link";
import { BookOpen, HandHeart, List } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import {
  DevocionalParejaDetalle,
  FormularioPasajePareja,
  type DevocionalPareja,
} from "./editor-pareja";
import {
  PanelConstancia,
  type MetricasConstancia,
  type RachaPareja,
} from "./panel-constancia";
import { PanelPeticiones } from "./panel-peticiones";
import { RegistrarOracion } from "./registrar-oracion";

type Tono = "neutral" | "honey" | "success" | "warning";

/** Separa las dos mitades de la pantalla sin añadir pestañas. */
const SECCION = "border-ink-700/10 border-t pt-8 dark:border-white/10";

/**
 * Devocionales: el devocional de hoy y la oración, en una sola pantalla.
 *
 * El devocional solo se hace en pareja. Escribir la respuesta de hoy ya cuenta
 * como oración del día (lo resuelve el servidor), y la oración suelta, las
 * peticiones y la constancia viven debajo, para quien ora fuera del devocional
 * o aún no tiene pareja. No hay pestañas: se recorre hacia abajo. Poco texto:
 * lo que la pantalla ya muestra no se explica.
 */
export function DevocionalView({
  tienePareja,
  nombrePareja,
  devocionalPareja,
  fecha,
  hoyRegistrado,
  metricas,
  racha,
  propias,
  compartidas,
}: {
  tienePareja: boolean;
  nombrePareja: string | null;
  devocionalPareja: DevocionalPareja | null;
  /** Hoy, ya formateado en la zona de la persona: se calcula en el servidor. */
  fecha: string;
  hoyRegistrado: boolean;
  metricas: MetricasConstancia;
  /** Solo con pareja: la única racha de la app es la de los dos. */
  racha: RachaPareja | null;
  propias: React.ComponentProps<typeof PanelPeticiones>["propias"];
  compartidas: React.ComponentProps<typeof PanelPeticiones>["compartidas"];
}) {
  const nombre = nombrePareja ?? "tu pareja";
  const estado = estadoPareja(tienePareja, devocionalPareja, nombrePareja);

  return (
    <div>
      <PageHeader
        eyebrow={fecha}
        title="Devocionales"
      />

      <div className="space-y-8">
        <section aria-labelledby="devocional-hoy" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <BookOpen className="text-accent size-5 shrink-0" aria-hidden />
              <h2 id="devocional-hoy" className="text-2xl leading-tight">
                Devocional de hoy
              </h2>
            </div>
            {estado && <Badge tone={estado.tono}>{estado.texto}</Badge>}
          </div>

          {!tienePareja ? (
            <Card className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
              <p className="text-muted">Se hace entre los dos.</p>
              <Link
                href="/vincular"
                className={buttonStyles({ size: "sm", className: "min-w-0" })}
              >
                Invitar a mi pareja
              </Link>
            </Card>
          ) : devocionalPareja ? (
            <DevocionalParejaDetalle
              devocional={devocionalPareja}
              nombrePareja={nombre}
            />
          ) : (
            <FormularioPasajePareja />
          )}

          <div className="flex justify-end">
            <Link
              href="/devocional/historial"
              className={buttonStyles({ variant: "ghost", size: "sm" })}
            >
              <List className="size-4" aria-hidden />
              Historial
            </Link>
          </div>
        </section>

        <section
          id="oracion"
          aria-labelledby="oracion-titulo"
          className={`${SECCION} scroll-mt-20 space-y-4`}
        >
          <div className="flex items-center gap-2">
            <HandHeart className="text-accent size-5 shrink-0" aria-hidden />
            <h2 id="oracion-titulo" className="text-2xl leading-tight">
              Oración
            </h2>
          </div>

          <RegistrarOracion yaRegistrado={hoyRegistrado} />

          <PanelPeticiones
            propias={propias}
            compartidas={compartidas}
            nombrePareja={nombrePareja}
          />

          <PanelConstancia metricas={metricas} racha={racha} />
        </section>
      </div>
    </div>
  );
}

function estadoPareja(
  tienePareja: boolean,
  d: DevocionalPareja | null,
  nombre: string | null,
): { texto: string; tono: Tono } | null {
  // Sin pareja el aviso ya lo da la tarjeta de abajo: una marca más sobraría.
  if (!tienePareja) return null;
  if (!d) return { texto: "Elegir pasaje", tono: "neutral" };
  if (d.revelado) return { texto: "Revelado", tono: "success" };
  if (d.yoRespondi) {
    return { texto: `Falta ${nombre ?? "tu pareja"}`, tono: "warning" };
  }
  return { texto: "Te falta escribir", tono: "honey" };
}
