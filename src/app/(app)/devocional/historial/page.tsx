import Link from "next/link";
import {
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { contextoApp } from "@/server/session";
import {
  listarDevocionales,
  type ItemDevocional,
} from "@/server/modules/devocional";
import { cn, formatDateOnly } from "@/lib/utils";

export const metadata = { title: "Historial de devocionales" };

/** "Octubre de 2026", para agrupar la lista. */
function mesDe(fecha: string) {
  return formatDateOnly(fecha, { month: "long", year: "numeric" });
}

export default async function HistorialPage() {
  const ctx = await contextoApp();

  const devocionales = await listarDevocionales(
    ctx.userId,
    ctx.pareja?.coupleId ?? null,
  );

  // Agrupados por mes: una lista larga de fechas sueltas se vuelve difícil de
  // recorrer.
  const meses: { mes: string; items: ItemDevocional[] }[] = [];
  for (const item of devocionales) {
    const mes = mesDe(item.fechaLocal);
    const ultimo = meses[meses.length - 1];
    if (ultimo?.mes === mes) ultimo.items.push(item);
    else meses.push({ mes, items: [item] });
  }

  const nombrePareja = ctx.pareja?.parejaNombre ?? "tu pareja";

  return (
    <div>

      <PageHeader
        volver={{ href: "/devocional", etiqueta: "Devocionales" }}
        title="Historial"
      />

      {devocionales.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          titulo="Aún no hay devocionales"
          descripcion="Aparecerán aquí cuando elijan el primer pasaje."
          accion={
            <Link href="/devocional" className={buttonStyles()}>
              Ir al devocional de hoy
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {meses.map((grupo) => (
            <section key={grupo.mes}>
              <h2 className="text-muted mb-2 px-1 text-xs font-medium tracking-wide uppercase">
                {grupo.mes}
              </h2>
              <ul className="space-y-2">
                {grupo.items.map((item) => (
                  <li key={item.id}>
                    <Fila item={item} nombrePareja={nombrePareja} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function Fila({
  item,
  nombrePareja,
}: {
  item: ItemDevocional;
  nombrePareja: string;
}) {
  const estado = estadoDe(item, nombrePareja);

  return (
    <Link href={`/devocional/${item.id}`} className="block cursor-pointer">
      <Card interactive className="flex items-center gap-4 p-4">
        <span
          className={cn(
            "flex size-11 shrink-0 flex-col items-center justify-center rounded-2xl text-center leading-none",
            item.completado
              ? "bg-honey-300 text-ink-700"
              : "bg-ink-700/8 text-muted dark:bg-white/10",
          )}
          aria-hidden
        >
          <span className="font-display text-base">
            {formatDateOnly(item.fechaLocal, { day: "numeric" })}
          </span>
          <span className="mt-0.5 text-[0.6rem] uppercase">
            {formatDateOnly(item.fechaLocal, { month: "short" }).replace(".", "")}
          </span>
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{item.titulo ?? item.pasaje}</p>
          <p className="text-muted mt-0.5 truncate text-sm">
            <span className="sr-only">
              {formatDateOnly(item.fechaLocal, {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              {". "}
            </span>
            {[item.titulo ? item.pasaje : null, item.tipo === "personal" ? "Personal · anterior" : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>

        <Badge tone={estado.tono} className="hidden sm:inline-flex">
          <estado.icono className="size-3.5" aria-hidden />
          {estado.texto}
        </Badge>
        <ChevronRight className="text-muted size-4 shrink-0" aria-hidden />
      </Card>
    </Link>
  );
}

function estadoDe(item: ItemDevocional, nombrePareja: string) {
  if (item.tipo === "personal") {
    return item.completado
      ? { tono: "success" as const, texto: "Terminado", icono: Check }
      : { tono: "neutral" as const, texto: "Sin terminar", icono: Clock };
  }
  if (item.completado) {
    return { tono: "success" as const, texto: "Revelado", icono: Users };
  }
  return item.yoRespondi
    ? {
        tono: "warning" as const,
        texto: `Falta ${nombrePareja}`,
        icono: Clock,
      }
    : { tono: "neutral" as const, texto: "Te falta escribir", icono: Clock };
}
