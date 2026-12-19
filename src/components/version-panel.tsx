import { VERSION_ETIQUETA } from "@/version";
import { cn } from "@/lib/utils";

/**
 * La versión de la app, en pequeño. La leen el acceso al panel y su barra
 * lateral; el color y la posición los pone quien la usa, porque uno es sobre
 * fondo claro u oscuro según el tema y el otro siempre sobre oscuro.
 */
export function VersionPanel({ className }: { className?: string }) {
  return (
    <p className={cn("text-[0.6875rem] tabular-nums", className)}>
      <span className="sr-only">Versión </span>
      {VERSION_ETIQUETA}
    </p>
  );
}
