"use client";

import { useState, useTransition } from "react";
import {
  AlertCircle,
  CalendarHeart,
  ClipboardCheck,
  Compass,
  Flame,
  Heart,
  LayoutGrid,
  MessageCircleHeart,
  ScrollText,
  type LucideIcon,
} from "lucide-react";
import { FranjaDatos } from "@/components/ui/franja-datos";
import { cn } from "@/lib/utils";
import { BloqueAcuerdos } from "./bloque-acuerdos";
import { BloqueCheckin } from "./bloque-checkin";
import { BloquePalabras } from "./bloque-palabras";
import { BloquePlan } from "./bloque-plan";
import { Resumen, type Pendiente } from "./resumen";
import type {
  Acuerdo,
  Afirmacion,
  Checkin,
  Correr,
  Plan,
  Plantilla,
  Promesa,
  Seccion,
  VistaPalabras,
} from "./tipos";

const SECCIONES: { id: Seccion; etiqueta: string; icono: LucideIcon }[] = [
  { id: "resumen", etiqueta: "Resumen", icono: LayoutGrid },
  { id: "checkin", etiqueta: "Check-in", icono: ClipboardCheck },
  { id: "plan", etiqueta: "Plan", icono: Compass },
  { id: "acuerdos", etiqueta: "Acuerdos", icono: ScrollText },
  { id: "palabras", etiqueta: "Palabras y promesas", icono: MessageCircleHeart },
];

export type Hito = { dias: number; etiqueta: string };

export function PanelPareja({
  nombrePareja,
  checkin,
  plan,
  acuerdos,
  plantillas,
  afirmaciones,
  racha,
  diasJuntos,
  hito,
  seccionInicial,
  vistaInicial,
  promesas,
  totalPromesas,
  promesasCumplidas,
  promesasDeLaPareja,
}: {
  miId: string;
  nombrePareja: string;
  checkin: Checkin;
  plan: Plan;
  acuerdos: Acuerdo[];
  plantillas: Plantilla[];
  afirmaciones: Afirmacion[];
  racha: number;
  diasJuntos: number;
  hito: Hito;
  seccionInicial: Seccion;
  vistaInicial: VistaPalabras;
  promesas: Promesa[];
  totalPromesas: number;
  promesasCumplidas: number;
  promesasDeLaPareja: Promesa[];
}) {
  const [seccion, setSeccion] = useState<Seccion>(seccionInicial);
  const [vista, setVista] = useState<VistaPalabras>(vistaInicial);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();

  const correr: Correr = (fn) =>
    iniciar(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Algo salió mal.");
    });

  // La sección (y, en "Palabras y promesas", cuál de las dos) queda en la
  // dirección: se puede compartir o recargar.
  const guardarUrl = (id: Seccion, v: VistaPalabras) => {
    const params = new URLSearchParams();
    if (id !== "resumen") params.set("seccion", id);
    if (id === "palabras" && v !== "palabras") params.set("vista", v);
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      query ? `?${query}` : window.location.pathname,
    );
  };

  const ir = (id: Seccion) => {
    setSeccion(id);
    guardarUrl(id, vista);
  };

  const cambiarVista = (v: VistaPalabras) => {
    setVista(v);
    guardarUrl("palabras", v);
  };

  // Lo que le toca a esta persona. Alimenta el resumen y los globos de la barra.
  const porConfirmar = acuerdos.filter(
    (a) => !a.confirmadoPorMi && !a.confirmadoPorAmbos,
  ).length;
  const pendientes: Pendiente[] = [];
  if (!checkin.yoRespondi) {
    pendientes.push({ seccion: "checkin", texto: "Responder el check-in de la semana" });
  }
  if (porConfirmar > 0) {
    pendientes.push({
      seccion: "acuerdos",
      texto:
        porConfirmar === 1
          ? "Confirmar 1 acuerdo"
          : `Confirmar ${porConfirmar} acuerdos`,
    });
  }
  if (plan.completados.length < plan.totalSemanas) {
    pendientes.push({
      seccion: "plan",
      texto: `Conversar el tema de la semana: ${plan.temaActual.titulo}`,
    });
  }
  const avisos: Partial<Record<Seccion, number>> = {
    checkin: checkin.yoRespondi ? 0 : 1,
    acuerdos: porConfirmar,
  };

  const ultimaRecibida = afirmaciones.find((a) => !a.mia) ?? null;

  return (
    <div className="space-y-4">
      {/* Racha, tiempo juntos y el próximo hito: siempre a la vista. */}
      <FranjaDatos
        datos={[
          {
            icono: Flame,
            valor: racha,
            etiqueta: "Racha de pareja",
            unidad: racha === 1 ? "día" : "días",
          },
          {
            icono: Heart,
            valor: diasJuntos,
            etiqueta: "Juntos",
            unidad: diasJuntos === 1 ? "día" : "días",
          },
          {
            icono: CalendarHeart,
            valor: hito.dias === 0 ? "¡Hoy!" : hito.dias,
            unidad:
              hito.dias === 0 ? undefined : hito.dias === 1 ? "día" : "días",
            etiqueta: hito.etiqueta,
          },
        ]}
      />

      {/* Pestañas fijas bajo la barra superior. */}
      <div className="sticky top-14 z-20 lg:top-0">
        <div
          role="tablist"
          aria-label="Secciones del espacio de pareja"
          className="glass-strong grid grid-cols-5 gap-1 p-1"
        >
          {SECCIONES.map((s) => {
            const activa = seccion === s.id;
            const aviso = avisos[s.id] ?? 0;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                id={`tab-${s.id}`}
                aria-selected={activa}
                aria-controls="panel-seccion"
                onClick={() => ir(s.id)}
                className={cn(
                  "relative flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 text-center text-xs leading-tight font-medium transition-colors duration-200 sm:min-h-14",
                  activa
                    ? "bg-honey-300 text-ink-700"
                    : "text-muted hover:text-foreground",
                )}
              >
                <s.icono className="hidden size-5 sm:block" aria-hidden />
                {s.etiqueta}
                {aviso > 0 && (
                  <>
                    <span
                      className="ring-background absolute -top-1.5 right-0 flex size-4 items-center justify-center rounded-full bg-amber-600 text-[0.6rem] font-semibold text-white ring-2"
                      aria-hidden
                    >
                      {aviso}
                    </span>
                    <span className="sr-only">
                      , {aviso} {aviso === 1 ? "pendiente" : "pendientes"}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 text-sm text-red-700 dark:text-red-400"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      <div
        role="tabpanel"
        id="panel-seccion"
        aria-labelledby={`tab-${seccion}`}
        className="space-y-4"
      >
        {seccion === "resumen" && (
          <Resumen
            pendientes={pendientes}
            ultimaRecibida={ultimaRecibida}
            nombrePareja={nombrePareja}
            alIr={ir}
          />
        )}
        {seccion === "checkin" && (
          <BloqueCheckin
            checkin={checkin}
            nombrePareja={nombrePareja}
            pendiente={pendiente}
            correr={correr}
          />
        )}
        {seccion === "plan" && (
          <BloquePlan plan={plan} pendiente={pendiente} correr={correr} />
        )}
        {seccion === "acuerdos" && (
          <BloqueAcuerdos
            acuerdos={acuerdos}
            plantillas={plantillas}
            nombrePareja={nombrePareja}
            pendiente={pendiente}
            correr={correr}
          />
        )}
        {seccion === "palabras" && (
          <BloquePalabras
            vista={vista}
            alCambiar={cambiarVista}
            afirmaciones={afirmaciones}
            nombrePareja={nombrePareja}
            promesas={promesas}
            totalPromesas={totalPromesas}
            promesasCumplidas={promesasCumplidas}
            promesasDeLaPareja={promesasDeLaPareja}
            pendiente={pendiente}
            correr={correr}
          />
        )}
      </div>
    </div>
  );
}
