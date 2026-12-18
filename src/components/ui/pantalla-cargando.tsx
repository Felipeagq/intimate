import { cn } from "@/lib/utils";

/**
 * Esqueleto de una pantalla mientras el servidor prepara sus datos. Next lo
 * muestra al instante al cambiar de pestaña, así que la navegación responde
 * al toque aunque las consultas tarden: antes la pantalla anterior se quedaba
 * congelada hasta que la nueva estaba lista.
 *
 * Usa `panel` (sin desenfoque): un esqueleto no necesita cristal.
 */
export function PantallaCargando({
  tarjetas = 3,
  className,
}: {
  /** Cuántos bloques de contenido dibuja bajo el título. */
  tarjetas?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-label="Cargando"
      className={cn("animate-pulse space-y-4", className)}
    >
      <div className="mb-6 space-y-2.5">
        <div className="bg-ink-700/10 h-3 w-24 rounded-full dark:bg-white/10" />
        <div className="bg-ink-700/10 h-9 w-2/3 rounded-2xl dark:bg-white/10" />
      </div>

      {Array.from({ length: tarjetas }, (_, i) => (
        <div key={i} className="panel h-28 opacity-70" />
      ))}

      <span className="sr-only">Cargando…</span>
    </div>
  );
}
