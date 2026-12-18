export default function CargandoTareas() {
  return (
    <div aria-busy="true" aria-label="Cargando las tareas">
      <div className="mb-6 h-10 w-40 animate-pulse rounded-2xl bg-ink-700/10 dark:bg-white/10" />
      <div className="grid gap-4 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-72 animate-pulse rounded-3xl bg-ink-700/5 dark:bg-white/5"
          />
        ))}
      </div>
    </div>
  );
}
