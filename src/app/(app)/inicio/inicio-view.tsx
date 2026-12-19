import Link from "next/link";
import { ArrowRight, Flame, Sparkles, UserPlus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { FilaEstado } from "@/components/ui/fila-estado";
import { FranjaDatos } from "@/components/ui/franja-datos";
import { BotonCuenta } from "@/components/cabecera-app";
import { RegistrarOracion } from "../oracion/registrar-oracion";

export type InicioDatos = {
  nombre: string;
  /** Hoy, ya formateado en la zona de la persona. */
  fecha: string;
  nombrePareja: string | null;
  /** Solo con pareja. */
  devocionalPareja: {
    titulo: string | null;
    pasaje: string;
    yoRespondi: boolean;
    parejaRespondio: boolean;
  } | null;
  /** Solo sin pareja: lo que ya hay empezado hoy. */
  devocionalPersonal: { pasaje: string; completado: boolean } | null;
  oracionHoy: boolean;
  /** Solo si la semana tiene un check-in sin revelar. */
  checkin: { preguntas: number; yoRespondi: boolean } | null;
  rachaPareja: number;
  rachaPersonal: number;
  constanciaDelMes: number;
  promesa: { texto: string; cita: string; guardada: string | null } | null;
};

/**
 * Botón de una fila: más corto que el estándar para que el texto respire. Solo
 * la acción principal del día (el devocional pendiente) va en amarillo; el
 * resto es secundario para que lo más importante se distinga de un vistazo.
 */
const boton = (primario: boolean) =>
  buttonStyles({
    size: "sm",
    variant: primario ? "primary" : "secondary",
    className: "min-w-0",
  });

export function InicioView({ datos: d }: { datos: InicioDatos }) {
  const conPareja = d.nombrePareja !== null;

  return (
    <div>
      {/* Saludo. La foto de la cuenta va arriba a la derecha, como en el resto
          de pantallas; en escritorio ya está el enlace en la barra lateral. */}
      <header className="relative mb-4 pr-12 lg:mb-6 lg:pr-0">
        <p className="text-muted text-sm first-letter:uppercase">{d.fecha}</p>
        <h1 className="mt-1 text-3xl sm:text-4xl">Hola, {d.nombre}</h1>
        <BotonCuenta className="absolute top-0 right-0" />
      </header>

      {/* Las rachas, en una línea. En escritorio van en la columna lateral. */}
      <FranjaDatos
        className="mb-4 lg:hidden"
        datos={[
          ...(conPareja
            ? [{ valor: d.rachaPareja, etiqueta: "Racha de pareja", icono: Flame }]
            : []),
          { valor: d.rachaPersonal, etiqueta: "Tu racha", icono: Flame },
          { valor: `${d.constanciaDelMes}%`, etiqueta: "Constancia" },
        ]}
      />

      <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6 lg:space-y-0">
        <div className="space-y-4">
          {/* Lo de hoy, de un vistazo: qué falta y a un toque de hacerlo. */}
          <Card className="p-2 sm:p-3">
            <h2 className="text-muted px-3 pt-2 pb-1 font-sans text-xs font-medium tracking-wide uppercase">
              Hoy
            </h2>
            <div className="divide-ink-700/10 divide-y dark:divide-white/10">
              <FilaDevocional datos={d} />
              <RegistrarOracion yaRegistrado={d.oracionHoy} variante="fila" />
              {d.checkin && d.nombrePareja && (
                <FilaEstado
                  hecho={d.checkin.yoRespondi}
                  titulo="Check-in semanal"
                  detalle={
                    d.checkin.yoRespondi
                      ? `Ya respondiste. Falta ${d.nombrePareja}.`
                      : `${d.checkin.preguntas} preguntas, unos dos minutos.`
                  }
                  accion={
                    <Link
                      href="/pareja?seccion=checkin"
                      className={boton(false)}
                    >
                      {d.checkin.yoRespondi ? "Ver" : "Responder"}
                    </Link>
                  }
                />
              )}
            </div>
          </Card>

          {!conPareja && (
            <Card className="p-5">
              <div className="flex items-start gap-3">
                <span className="bg-honey-300/40 text-ink-700 dark:text-honey-300 flex size-10 shrink-0 items-center justify-center rounded-xl dark:bg-white/10">
                  <UserPlus className="size-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h2 className="text-lg leading-snug">Invita a tu pareja</h2>
                  <p className="text-muted mt-1 text-sm leading-relaxed">
                    El devocional de los dos, los acuerdos y la racha de pareja
                    se abren cuando acepte. Mientras tanto, todo lo personal ya
                    funciona.
                  </p>
                </div>
              </div>
              <Link href="/vincular" className={buttonStyles({ className: "mt-4" })}>
                Generar código
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          {/* La constancia personal, solo en escritorio: en el móvil es la
              línea de arriba. */}
          <Card className="hidden p-5 lg:block">
            <h2 className="text-muted font-sans text-xs font-medium tracking-wide uppercase">
              Tu constancia
            </h2>
            <ul className="mt-3 grid grid-cols-2 gap-3">
              <li>
                <p className="font-display text-3xl leading-none">
                  {d.rachaPersonal}
                </p>
                <p className="text-muted mt-1 text-xs">Tu racha</p>
              </li>
              <li>
                <p className="font-display text-3xl leading-none">
                  {d.constanciaDelMes}%
                </p>
                <p className="text-muted mt-1 text-xs">Constancia del mes</p>
              </li>
            </ul>
          </Card>

          {d.promesa ? (
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <Sparkles className="text-accent size-4" aria-hidden />
                <h2 className="text-muted font-sans text-xs font-medium tracking-wide uppercase">
                  Promesa del día
                </h2>
              </div>
              <blockquote className="mt-3">
                <p className="font-display text-lg leading-relaxed">
                  “{d.promesa.texto}”
                </p>
                <cite className="text-accent mt-2 block text-sm font-medium not-italic">
                  {d.promesa.cita}
                </cite>
              </blockquote>
              {d.promesa.guardada && (
                <p className="text-muted mt-3 line-clamp-2 text-sm leading-relaxed">
                  {d.promesa.guardada}
                </p>
              )}
            </Card>
          ) : (
            <Link href="/pareja?seccion=palabras&vista=promesas" className="block cursor-pointer">
              <Card interactive className="flex items-center gap-3 p-4">
                <span className="bg-honey-300/40 text-ink-700 dark:text-honey-300 flex size-10 shrink-0 items-center justify-center rounded-xl dark:bg-white/10">
                  <Sparkles className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">Guarda tu primera promesa</span>
                  <span className="text-muted block text-sm leading-snug">
                    El versículo que Dios usó contigo, con el contexto.
                  </span>
                </span>
                <ArrowRight className="text-muted size-4 shrink-0" aria-hidden />
              </Card>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function FilaDevocional({ datos: d }: { datos: InicioDatos }) {
  // Con pareja, lo de hoy es el devocional de los dos.
  if (d.nombrePareja) {
    const dp = d.devocionalPareja;

    if (!dp) {
      return (
        <FilaEstado
          hecho={false}
          titulo="Devocional en pareja"
          detalle="Aún no hay pasaje de hoy. Cualquiera de los dos puede elegirlo."
          accion={
            <Link href="/devocional" className={boton(true)}>
              Elegir
            </Link>
          }
        />
      );
    }

    const estado = dp.yoRespondi
      ? dp.parejaRespondio
        ? "Los dos escribieron."
        : `Falta ${d.nombrePareja}.`
      : dp.parejaRespondio
        ? `${d.nombrePareja} ya escribió. Te toca.`
        : "Te toca escribir.";

    return (
      <FilaEstado
        hecho={dp.yoRespondi}
        titulo="Devocional en pareja"
        detalle={`${estado} ${dp.titulo ?? dp.pasaje}`}
        accion={
          <Link href="/devocional" className={boton(!dp.yoRespondi)}>
            {dp.yoRespondi ? "Ver" : "Escribir"}
          </Link>
        }
      />
    );
  }

  // Sin pareja, lo de hoy es el devocional personal.
  const dp = d.devocionalPersonal;
  return (
    <FilaEstado
      hecho={Boolean(dp?.completado)}
      titulo="Tu devocional"
      detalle={
        !dp
          ? "Un pasaje y unos 10 minutos con Dios."
          : `${dp.completado ? "Terminado." : "En curso."} ${dp.pasaje}`
      }
      accion={
        <Link href="/devocional" className={boton(!dp?.completado)}>
          {!dp ? "Empezar" : dp.completado ? "Ver" : "Seguir"}
        </Link>
      }
    />
  );
}
