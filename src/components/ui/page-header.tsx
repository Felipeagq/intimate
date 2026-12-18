"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Info } from "lucide-react";
import {
  BotonCuenta,
  useCabecera,
  type Volver,
} from "@/components/cabecera-app";
import { cn } from "@/lib/utils";

/**
 * Cabecera de página.
 *
 * Dentro de la app (hay cabecera móvil) se comporta como una app nativa:
 *  - registra su título y su pantalla de retorno en la barra superior, que
 *    aparece con el título cuando el grande sale de la vista al desplazarse;
 *  - lleva la foto de la persona (entrada a Ajustes) arriba a la derecha;
 *  - la explicación (`description`) queda tras un icono ⓘ en el móvil, para
 *    que no ocupe media pantalla; en escritorio se ve siempre.
 * Fuera de la app (panel de admin) es un encabezado normal.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  volver,
  leading,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  /** Pantalla a la que se vuelve: enlace sobre el título y flecha en la barra. */
  volver?: Volver;
  /** Algo a la izquierda del título, como las fotos de la pareja. */
  leading?: React.ReactNode;
}) {
  const cabecera = useCabecera();
  const [ayudaAbierta, setAyudaAbierta] = useState(false);
  const h1 = useRef<HTMLHeadingElement>(null);

  const enApp = cabecera !== null;
  // Fuera de la app (el panel) la cabecera es mínima: título y, si hace falta,
  // una línea de explicación. Sin rótulo superior.
  const minimo = !enApp;
  const fijar = cabecera?.fijar;
  const limpiar = cabecera?.limpiar;
  const volverHref = volver?.href;
  const volverEtiqueta = volver?.etiqueta;

  // Registra el título y el retorno en la barra mientras esta página está.
  useEffect(() => {
    if (!fijar || !limpiar) return;
    fijar({
      titulo: title,
      volver:
        volverHref && volverEtiqueta
          ? { href: volverHref, etiqueta: volverEtiqueta }
          : null,
    });
    return limpiar;
  }, [fijar, limpiar, title, volverHref, volverEtiqueta]);

  // El título pasa a la barra cuando el grande queda por encima de la pantalla.
  useEffect(() => {
    const el = h1.current;
    if (!el || !fijar) return;
    // La barra mide 56px: el título "sale" al pasar bajo ella.
    const observador = new IntersectionObserver(
      ([entrada]) =>
        fijar({
          tituloEnBarra:
            !entrada.isIntersecting && entrada.boundingClientRect.top < 0,
        }),
      { rootMargin: "-56px 0px 0px 0px" },
    );
    observador.observe(el);
    return () => observador.disconnect();
  }, [fijar, title]);

  return (
    <div
      className={cn(
        "relative mb-5 flex flex-wrap justify-between gap-x-4 gap-y-3 lg:mb-6",
        minimo ? "items-center" : "items-end",
      )}
    >
      {/* pr-12 deja sitio a la foto de la cuenta, que va arriba a la derecha. */}
      <div
        className={cn(
          "flex min-w-0 items-center gap-4",
          enApp && "pr-12 lg:pr-0",
        )}
      >
        {leading}
        <div className="min-w-0">
          {volver && (
            <Link
              href={volver.href}
              className="text-muted hover:text-foreground -ml-1 inline-flex min-h-11 cursor-pointer items-center gap-1 pr-2 text-sm font-medium"
            >
              <ChevronLeft className="size-4" aria-hidden />
              {volver.etiqueta}
            </Link>
          )}
          {eyebrow && !minimo && (
            <p className="text-accent text-xs font-medium tracking-wide uppercase">
              {eyebrow}
            </p>
          )}
          <div className={cn("flex items-start gap-1", !minimo && "mt-1")}>
            <h1
              ref={h1}
              className={
                minimo
                  ? "text-[1.75rem] leading-tight font-semibold"
                  : "text-3xl sm:text-4xl"
              }
            >
              {title}
            </h1>
            {description && enApp && (
              <button
                type="button"
                onClick={() => setAyudaAbierta((v) => !v)}
                aria-expanded={ayudaAbierta}
                aria-label={
                  ayudaAbierta ? "Ocultar la explicación" : "Qué es esto"
                }
                className="text-muted hover:text-foreground -mt-1 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors duration-200 sm:-mt-0.5 lg:hidden"
              >
                <Info className="size-5" aria-hidden />
              </button>
            )}
          </div>
          {description && (
            <p
              className={cn(
                "text-muted mt-1 max-w-prose leading-relaxed",
                minimo && "text-sm",
                enApp && !ayudaAbierta && "hidden lg:block",
              )}
            >
              {description}
            </p>
          )}
        </div>
      </div>
      {action}
      {enApp && <BotonCuenta className="absolute top-0 right-0" />}
    </div>
  );
}
