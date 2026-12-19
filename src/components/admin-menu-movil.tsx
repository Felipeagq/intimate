"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { AdminNav } from "@/components/admin-nav";
import { LogoMark } from "@/components/brand/logo";
import { UsuarioAdmin } from "@/components/usuario-admin";
import { VersionPanel } from "@/components/version-panel";
import type { Rol } from "@/server/auth-admin";

const FOCALIZABLES =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Barra superior con menú de hamburguesa, solo para teléfono (en escritorio
 * está la barra lateral).
 *
 * Sustituye a una fila de enlaces que obligaba a desplazarse hacia los
 * lados. Al abrirse es un diálogo modal: atrapa el foco, se cierra con
 * Escape, con el fondo o al elegir una sección, bloquea el desplazamiento
 * de la página de atrás y devuelve el foco al botón al cerrarse.
 */
export function AdminMenuMovil({
  rol,
  nombre,
  email,
  nuevos,
}: {
  rol: Rol;
  nombre: string;
  email: string;
  nuevos: number;
}) {
  const [abierto, setAbierto] = useState(false);
  const botonAbrir = useRef<HTMLButtonElement>(null);
  const cajon = useRef<HTMLDivElement>(null);

  const cerrar = useCallback(() => {
    setAbierto(false);
    botonAbrir.current?.focus();
  }, []);

  useEffect(() => {
    if (!abierto) return;

    // Bloquea el desplazamiento de la página de atrás.
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // El foco entra al cajón.
    cajon.current?.querySelector<HTMLElement>(FOCALIZABLES)?.focus();

    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        cerrar();
        return;
      }
      if (e.key !== "Tab" || !cajon.current) return;

      // Atrapa el foco: Tab no puede salirse hacia la página tapada.
      const todos = [...cajon.current.querySelectorAll<HTMLElement>(FOCALIZABLES)];
      if (todos.length === 0) return;
      const primero = todos[0];
      const ultimo = todos[todos.length - 1];

      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primero.focus();
      }
    };

    document.addEventListener("keydown", alPulsar);
    return () => {
      document.body.style.overflow = anterior;
      document.removeEventListener("keydown", alPulsar);
    };
  }, [abierto, cerrar]);

  return (
    <div className="md:hidden">
      <header className="bg-background/90 sticky top-0 z-40 flex h-14 items-center justify-between border-b px-4 backdrop-blur-sm sm:px-6">
        <Link href="/admin" className="flex cursor-pointer items-center gap-2.5">
          <LogoMark className="size-6" />
          <span className="text-[0.9375rem] font-semibold">Intimate</span>
        </Link>

        <button
          ref={botonAbrir}
          type="button"
          onClick={() => setAbierto(true)}
          aria-label={
            nuevos > 0
              ? `Abrir el menú. Hay ${nuevos} ${nuevos === 1 ? "mensaje nuevo" : "mensajes nuevos"}`
              : "Abrir el menú"
          }
          aria-expanded={abierto}
          aria-controls="menu-panel"
          className="hover:bg-ink-700/6 relative -mr-2 flex size-11 cursor-pointer items-center justify-center rounded-lg transition-colors duration-150 dark:hover:bg-white/8"
        >
          <Menu className="size-5" strokeWidth={1.75} aria-hidden />
          {nuevos > 0 && (
            <span
              className="bg-honey-500 ring-background absolute top-2 right-2 size-2.5 rounded-full ring-2"
              aria-hidden
            />
          )}
        </button>
      </header>

      {abierto && (
        <div className="fixed inset-0 z-50">
          {/* Fondo: tocarlo cierra el menú. Fuera del orden de tabulación
              porque ya hay un botón de cerrar dentro del cajón. */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Cerrar el menú"
            onClick={cerrar}
            className="bg-ink-950/55 absolute inset-0 cursor-pointer backdrop-blur-[2px]"
          />

          <div
            ref={cajon}
            id="menu-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Menú del panel"
            className="bg-ink-950 text-cream-100 absolute inset-y-0 left-0 flex w-[min(18rem,86vw)] flex-col overflow-y-auto shadow-2xl"
          >
            <div className="flex h-16 shrink-0 items-center justify-between pr-3 pl-5">
              <span className="flex items-center gap-2.5">
                <LogoMark className="size-7" />
                <span className="text-[0.9375rem] font-semibold">Intimate</span>
              </span>
              <button
                type="button"
                onClick={cerrar}
                aria-label="Cerrar el menú"
                className="text-cream-100/70 hover:text-cream-100 flex size-11 cursor-pointer items-center justify-center rounded-lg transition-colors duration-150 hover:bg-white/8"
              >
                <X className="size-5" strokeWidth={1.75} aria-hidden />
              </button>
            </div>

            <div className="flex-1 px-3 pt-2 pb-4">
              <AdminNav rol={rol} nuevos={nuevos} alNavegar={() => setAbierto(false)} />
            </div>

            <UsuarioAdmin nombre={nombre} email={email} rol={rol} />
            <VersionPanel className="text-cream-100/55 shrink-0 px-4 pb-3" />
          </div>
        </div>
      )}
    </div>
  );
}
