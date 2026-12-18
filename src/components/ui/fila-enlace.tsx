import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";

/**
 * Una fila de lista que lleva a otra pantalla, como en los ajustes del
 * teléfono: icono, título, una línea de detalle y la flecha. Con unas pocas
 * filas se ve todo lo que hay sin recorrer una página de tarjetas.
 */
export function FilaEnlace({
  href,
  icono: Icono,
  titulo,
  detalle,
}: {
  href: string;
  icono: LucideIcon;
  titulo: string;
  detalle?: string;
}) {
  return (
    <Link
      href={href}
      className="hover:bg-ink-700/5 flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors duration-200 dark:hover:bg-white/8"
    >
      <span className="bg-ink-700/6 flex size-10 shrink-0 items-center justify-center rounded-xl dark:bg-white/8">
        <Icono className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{titulo}</span>
        {detalle && (
          <span className="text-muted block text-sm leading-snug">
            {detalle}
          </span>
        )}
      </span>
      <ChevronRight className="text-muted size-4 shrink-0" aria-hidden />
    </Link>
  );
}
