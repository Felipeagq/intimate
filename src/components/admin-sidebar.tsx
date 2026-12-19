"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { AdminNav } from "@/components/admin-nav";
import { LogoMark } from "@/components/brand/logo";
import { UsuarioAdmin } from "@/components/usuario-admin";
import { VersionPanel } from "@/components/version-panel";
import { cn } from "@/lib/utils";
import type { Rol } from "@/server/auth-admin";

const CLAVE = "intimate-admin-menu";

// La preferencia vive en el navegador. Se lee con useSyncExternalStore para
// que el servidor pinte la barra abierta y el cambio no cause un desajuste.
function suscribir(aviso: () => void) {
  window.addEventListener("storage", aviso);
  window.addEventListener(CLAVE, aviso);
  return () => {
    window.removeEventListener("storage", aviso);
    window.removeEventListener(CLAVE, aviso);
  };
}

function estaColapsada() {
  try {
    return localStorage.getItem(CLAVE) === "colapsado";
  } catch {
    return false;
  }
}

/**
 * Barra lateral del panel, solo en escritorio (en teléfono está el cajón).
 * Fija a la altura de la ventana, oscura en los dos temas, y se puede
 * contraer a solo iconos.
 */
export function BarraLateralAdmin({
  rol,
  nuevos,
  nombre,
  email,
}: {
  rol: Rol;
  nuevos: number;
  nombre: string;
  email: string;
}) {
  const colapsada = useSyncExternalStore(suscribir, estaColapsada, () => false);

  const alternar = () => {
    try {
      localStorage.setItem(CLAVE, colapsada ? "abierto" : "colapsado");
    } catch {
      // Sin almacenamiento (modo privado): no se recuerda, pero tampoco falla.
    }
    window.dispatchEvent(new Event(CLAVE));
  };

  return (
    <aside
      data-colapsada={colapsada}
      className={cn(
        "bg-ink-950 dark:bg-ink-900 text-cream-100 sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-white/8 transition-[width] duration-200 md:flex",
        colapsada ? "w-[4.25rem]" : "w-64",
      )}
    >
      <div
        className={cn(
          "flex h-16 shrink-0 items-center",
          colapsada ? "justify-center" : "justify-between pr-3 pl-5",
        )}
      >
        {!colapsada && (
          <Link href="/admin" className="flex cursor-pointer items-center gap-2.5">
            <LogoMark className="size-7" />
            <span className="text-[0.9375rem] font-semibold">Intimate</span>
          </Link>
        )}
        <button
          type="button"
          onClick={alternar}
          aria-label={colapsada ? "Expandir el menú" : "Contraer el menú"}
          aria-expanded={!colapsada}
          className="text-cream-100/60 hover:text-cream-100 flex size-9 cursor-pointer items-center justify-center rounded-lg transition-colors duration-150 hover:bg-white/8"
        >
          {colapsada ? (
            <PanelLeftOpen className="size-[1.125rem]" strokeWidth={1.75} aria-hidden />
          ) : (
            <PanelLeftClose className="size-[1.125rem]" strokeWidth={1.75} aria-hidden />
          )}
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pt-2 pb-4">
        <AdminNav rol={rol} nuevos={nuevos} colapsado={colapsada} />
      </div>

      <UsuarioAdmin nombre={nombre} email={email} rol={rol} colapsado={colapsada} />
      <VersionPanel
        className={cn(
          "text-cream-100/55 shrink-0 pb-3",
          colapsada ? "text-center" : "px-4",
        )}
      />
    </aside>
  );
}
