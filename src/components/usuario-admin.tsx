"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { adminClient } from "@/lib/auth-admin-client";
import { cn } from "@/lib/utils";
import type { Rol } from "@/server/auth-admin";

const ROL: Record<Rol, string> = {
  admin: "Administrador",
  soporte: "Soporte",
  lectura: "Solo lectura",
};

/** Quién tiene la sesión abierta, al pie del menú, con la salida a mano. */
export function UsuarioAdmin({
  nombre,
  email,
  rol,
  colapsado = false,
}: {
  nombre: string;
  email: string;
  rol: Rol;
  colapsado?: boolean;
}) {
  const [saliendo, setSaliendo] = useState(false);
  const visible = nombre.trim() || email.split("@")[0] || email;

  const salir = async () => {
    setSaliendo(true);
    await adminClient.signOut();
    window.location.href = "/admin/entrar";
  };

  return (
    <div
      className={cn(
        "border-t border-white/10 p-3",
        colapsado
          ? "flex flex-col items-center gap-2"
          : "flex items-center gap-3",
      )}
    >
      <span
        aria-hidden
        title={email}
        className="bg-honey-300 text-ink-700 flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
      >
        {visible.charAt(0).toUpperCase()}
      </span>

      {colapsado ? (
        <span className="sr-only">
          {visible}, {ROL[rol]}
        </span>
      ) : (
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium" title={email}>
            {visible}
          </p>
          <p className="text-cream-100/55 truncate text-xs">{ROL[rol]}</p>
        </div>
      )}

      <button
        type="button"
        onClick={salir}
        disabled={saliendo}
        aria-label={saliendo ? "Saliendo…" : "Cerrar sesión"}
        title="Cerrar sesión"
        className="text-cream-100/60 hover:text-cream-100 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors duration-150 hover:bg-white/8 disabled:opacity-55 pointer-coarse:size-11"
      >
        <LogOut className="size-[1.125rem]" strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
}
