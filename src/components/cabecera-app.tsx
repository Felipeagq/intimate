"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

/**
 * Cabecera de la app en el móvil.
 *
 * En reposo no ocupa sitio: el título grande de cada página (`PageHeader`) ya
 * dice dónde estás, y repetirlo en una barra de 56 px era espacio perdido en
 * cada pantalla. La barra aparece, superpuesta, solo cuando ese título se
 * pierde de vista al desplazarse, y entonces lo lleva consigo junto con la
 * flecha de volver.
 *
 * La entrada a la cuenta y a los ajustes es `BotonCuenta`, que cada página
 * pone en su propia cabecera.
 */

export type Volver = { href: string; etiqueta: string };

/** Lo mínimo de la persona para pintar su botón de cuenta. */
export type Cuenta = { nombre: string; fotoUrl: string | null };

type Estado = {
  titulo: string | null;
  volver: Volver | null;
  /** El título grande de la página ya salió de la pantalla. */
  tituloEnBarra: boolean;
};

const VACIO: Estado = { titulo: null, volver: null, tituloEnBarra: false };

type Contexto = {
  estado: Estado;
  cuenta: Cuenta;
  fijar: (parcial: Partial<Estado>) => void;
  limpiar: () => void;
};

const CabeceraContexto = createContext<Contexto | null>(null);

/** null fuera de la app (el panel de admin no tiene esta barra). */
export function useCabecera() {
  return useContext(CabeceraContexto);
}

export function CabeceraProvider({
  children,
  cuenta,
}: {
  children: React.ReactNode;
  cuenta: Cuenta;
}) {
  const [estado, setEstado] = useState<Estado>(VACIO);
  const fijar = useCallback(
    (parcial: Partial<Estado>) => setEstado((e) => ({ ...e, ...parcial })),
    [],
  );
  const limpiar = useCallback(() => setEstado(VACIO), []);
  const valor = useMemo(
    () => ({ estado, cuenta, fijar, limpiar }),
    [estado, cuenta, fijar, limpiar],
  );

  return (
    <CabeceraContexto.Provider value={valor}>
      {children}
    </CabeceraContexto.Provider>
  );
}

/**
 * La foto de la persona, que lleva a Ajustes. Solo en el móvil: en
 * escritorio la barra lateral ya tiene el enlace a Ajustes.
 */
export function BotonCuenta({ className }: { className?: string }) {
  const ctx = useCabecera();
  if (!ctx) return null;
  const { nombre, fotoUrl } = ctx.cuenta;

  return (
    <Link
      href="/ajustes"
      aria-label="Tu cuenta y ajustes"
      className={cn(
        "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full lg:hidden",
        className,
      )}
    >
      <Avatar
        url={fotoUrl}
        nombre={nombre}
        tamano="md"
        className="ring-background ring-2"
      />
    </Link>
  );
}

export function BarraSuperior() {
  const ctx = useCabecera();
  const { titulo, volver, tituloEnBarra } = ctx?.estado ?? VACIO;
  const visible = tituloEnBarra && Boolean(titulo);

  return (
    // Contenedor de alto cero y pegajoso: la barra se superpone al contenido
    // sin empujarlo, así que aparecer y desaparecer no mueve la página.
    <div className="sticky top-0 z-30 -mx-3 h-0 sm:-mx-4 lg:hidden">
      <header
        // Oculta no es solo invisible: no debe recibir foco ni lectura.
        inert={!visible}
        aria-hidden={!visible}
        className={cn(
          "absolute inset-x-0 top-0 flex h-14 items-center gap-1 border-b px-3 sm:px-4",
          "bg-background/92 border-[var(--glass-border)] backdrop-blur-xl",
          "transition-[opacity,transform] duration-200",
          visible
            ? "translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-2 opacity-0",
        )}
      >
        {volver ? (
          <Link
            href={volver.href}
            aria-label={`Volver: ${volver.etiqueta}`}
            className="glass glass-hover mr-1 flex size-11 shrink-0 cursor-pointer items-center justify-center"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </Link>
        ) : (
          <Link
            href="/inicio"
            aria-label="Intimate, ir al inicio"
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center"
          >
            <LogoMark className="size-8" />
          </Link>
        )}

        <p className="font-display min-w-0 flex-1 truncate text-lg">{titulo}</p>

        <BotonCuenta />
      </header>
    </div>
  );
}
