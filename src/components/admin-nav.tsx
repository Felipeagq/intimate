"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  HeartHandshake,
  Inbox,
  LayoutDashboard,
  ScrollText,
  Settings2,
  SquareKanban,
  Users,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Rol } from "@/server/auth-admin";

type Item = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Roles que la ven; `null` = los tres. */
  roles: readonly Rol[] | null;
};

const GRUPOS: { titulo: string | null; items: Item[] }[] = [
  {
    titulo: null,
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, roles: null },
      // Trabajo interno del equipo: lo ven los tres roles; operar lo exige cada acción.
      { href: "/admin/tareas", label: "Tareas", icon: SquareKanban, roles: null },
    ],
  },
  {
    titulo: "Comunidad",
    items: [
      { href: "/admin/usuarios", label: "Usuarios", icon: Users, roles: ["admin", "soporte"] },
      { href: "/admin/parejas", label: "Parejas", icon: HeartHandshake, roles: ["admin", "soporte"] },
    ],
  },
  {
    titulo: "Atención",
    items: [
      { href: "/admin/bandeja", label: "Bandeja", icon: Inbox, roles: ["admin", "soporte"] },
    ],
  },
  {
    titulo: "Administración",
    items: [
      { href: "/admin/sistema", label: "Sistema", icon: Activity, roles: ["admin", "soporte"] },
      { href: "/admin/auditoria", label: "Auditoría", icon: ScrollText, roles: ["admin"] },
      { href: "/admin/configuracion", label: "Configuración", icon: Settings2, roles: ["admin"] },
    ],
  },
];

/**
 * Secciones del panel, en grupos con rótulo. Es siempre vertical: la usan la
 * barra lateral en escritorio y el cajón de hamburguesa en teléfono.
 *
 * Los colores son fijos (claros sobre fondo oscuro) porque la barra lateral
 * es oscura en los dos temas, como en el resto del panel.
 */
export function AdminNav({
  rol,
  nuevos = 0,
  colapsado = false,
  alNavegar,
}: {
  rol: Rol;
  /** Mensajes nuevos en la bandeja, para el contador. */
  nuevos?: number;
  /** Solo iconos: la barra lateral contraída. */
  colapsado?: boolean;
  /** El cajón móvil lo usa para cerrarse al elegir una sección. */
  alNavegar?: () => void;
}) {
  const pathname = usePathname();

  // Ocultar lo que el rol no puede abrir. Esconderlo es solo cortesía:
  // la puerta real la cierra `requerirAdmin()` en cada página.
  const grupos = GRUPOS.map((g) => ({
    ...g,
    items: g.items.filter((i) => !i.roles || i.roles.includes(rol)),
  })).filter((g) => g.items.length > 0);

  return (
    <nav aria-label="Secciones del panel">
      {grupos.map((grupo, i) => (
        <div
          key={grupo.titulo ?? "principal"}
          className={cn(
            i > 0 && (colapsado ? "mt-3 border-t border-white/10 pt-3" : "mt-6"),
          )}
        >
          {grupo.titulo && !colapsado && (
            <p
              aria-hidden
              className="text-cream-100/55 px-3 pb-2 text-[0.6875rem] font-medium tracking-wider uppercase"
            >
              {grupo.titulo}
            </p>
          )}

          <ul className="space-y-0.5" aria-label={grupo.titulo ?? undefined}>
            {grupo.items.map(({ href, label, icon: Icon }) => {
              const active =
                href === "/admin" ? pathname === href : pathname.startsWith(href);
              const contador = href === "/admin/bandeja" ? nuevos : 0;

              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={alNavegar}
                    aria-current={active ? "page" : undefined}
                    title={colapsado ? label : undefined}
                    className={cn(
                      "relative flex h-9 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-150 pointer-coarse:h-11",
                      colapsado && "justify-center px-0",
                      active
                        ? "bg-white/10 font-medium text-white"
                        : "text-cream-100/65 hover:text-cream-100 hover:bg-white/6",
                    )}
                  >
                    <Icon className="size-[1.125rem] shrink-0" strokeWidth={1.75} aria-hidden />
                    <span className={cn(colapsado && "sr-only")}>{label}</span>

                    {contador > 0 &&
                      (colapsado ? (
                        <span
                          aria-hidden
                          className="bg-honey-300 absolute top-1.5 right-2 size-2 rounded-full"
                        />
                      ) : (
                        <span className="bg-honey-300 text-ink-700 ml-auto min-w-5 rounded-full px-1.5 py-0.5 text-center text-[0.6875rem] font-semibold tabular-nums">
                          {contador}
                        </span>
                      ))}
                    {contador > 0 && (
                      <span className="sr-only">
                        {contador === 1 ? " mensaje nuevo" : " mensajes nuevos"}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
