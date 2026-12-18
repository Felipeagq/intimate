import Link from "next/link";
import { ArrowLeft, ListX } from "lucide-react";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { puede, requerirAdmin } from "@/server/admin-session";
import {
  MAX_ADJUNTOS,
  miembrosDelEquipo,
  obtenerTarea,
} from "@/server/modules/tareas";
import { tituloDeColumna } from "@/lib/tablero";
import { formatDate } from "@/lib/utils";
import { Adjuntos } from "./adjuntos";
import { Comentarios } from "./comentarios";
import { EditorTarea } from "./editor-tarea";

export const metadata = { title: "Tarea" };

const FECHA_HORA = {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
} as const;

export default async function DetalleTareaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const sesion = await requerirAdmin();
  const { id } = await params;

  const [tarea, miembros] = await Promise.all([
    obtenerTarea(id),
    miembrosDelEquipo(),
  ]);

  const volver = (
    <Link
      href="/admin/tareas"
      className="text-muted hover:text-foreground mb-4 flex cursor-pointer items-center gap-1.5 text-sm transition-colors duration-200"
    >
      <ArrowLeft className="size-4" aria-hidden />
      Tareas
    </Link>
  );

  if (!tarea) {
    return (
      <div>
        {volver}
        <EmptyState
          flat
          icon={ListX}
          titulo="No existe esa tarea"
          descripcion="Puede que alguien la haya eliminado, o que el enlace esté mal."
        />
      </div>
    );
  }

  const puedeOperar = puede(sesion.rol, "operar");

  return (
    <div>
      {volver}

      <PageHeader
        eyebrow={`Tareas · ${tituloDeColumna(tarea.columna)}`}
        title={tarea.titulo}
        description={`Creada por ${tarea.creadoPor} el ${formatDate(tarea.creada, FECHA_HORA)}.`}
      />

      <div className="max-w-3xl space-y-4">
        <Card flat className="p-6">
          <EditorTarea
            tarea={{
              id: tarea.id,
              titulo: tarea.titulo,
              descripcion: tarea.descripcion,
              columna: tarea.columna,
              asignadoA: tarea.asignadoA,
            }}
            miembros={miembros}
            puedeOperar={puedeOperar}
          />
        </Card>

        <Card flat className="p-6">
          <h2 className="mb-4 text-xl">Imágenes</h2>
          <Adjuntos
            tareaId={tarea.id}
            adjuntos={tarea.adjuntos.map((a) => ({
              id: a.id,
              nombre: a.nombre,
              url: a.url,
              detalle: `${a.subidoPor} · ${formatDate(a.creado, { day: "numeric", month: "short" })}`,
            }))}
            puedeOperar={puedeOperar}
            maximo={MAX_ADJUNTOS}
          />
        </Card>

        <Card flat className="p-6">
          <h2 className="mb-4 text-xl">Comentarios</h2>
          <Comentarios
            tareaId={tarea.id}
            comentarios={tarea.comentarios.map((c) => ({
              id: c.id,
              autor: c.autor,
              autorNombre: c.autorNombre,
              contenido: c.contenido,
              fecha: formatDate(c.creado, FECHA_HORA),
            }))}
            miEmail={sesion.email}
            esAdmin={sesion.rol === "admin"}
            puedeOperar={puedeOperar}
          />
        </Card>
      </div>
    </div>
  );
}
