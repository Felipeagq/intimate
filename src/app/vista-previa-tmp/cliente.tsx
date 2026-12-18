"use client";

import { Suspense } from "react";
import { TableroTareas } from "../admin/(panel)/tareas/tablero";
import type { ApiTareas } from "../admin/(panel)/tareas/api-tareas";
import type { DetalleTareaVista } from "@/actions/tareas";
import type { Tablero, Tarjeta } from "@/server/modules/tareas";

const miembros = [
  { id: "u1", nombre: "Ana Torres" },
  { id: "u2", nombre: "Luis Pérez" },
  { id: "u3", nombre: "Marta Rojas" },
];

const svg = (color: string, texto: string) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><rect width='400' height='300' fill='${color}'/><text x='200' y='160' font-size='28' text-anchor='middle' fill='white' font-family='sans-serif'>${texto}</text></svg>`,
  );

export function Cliente({
  hoyMas,
}: {
  hoyMas: { ayer: string; hoy: string; pronto: string; luego: string };
}) {
  const t = (
    id: string,
    titulo: string,
    columna: Tarjeta["columna"],
    prioridad: Tarjeta["prioridad"],
    fechaLimite: string | null,
    asignado: string | null,
    comentarios = 0,
    adjuntos = 0,
  ): Tarjeta => ({
    id,
    titulo,
    columna,
    prioridad,
    fechaLimite,
    asignado: miembros.find((m) => m.id === asignado) ?? null,
    comentarios,
    adjuntos,
  });

  const tablero: Tablero = {
    por_hacer: [
      t("1", "Diseñar la pantalla de bienvenida de la app", "por_hacer", "urgente", hoyMas.ayer, "u1", 3, 2),
      t("2", "Revisión de textos del devocional", "por_hacer", "media", hoyMas.luego, "u2", 0, 0),
      t("3", "Preparar el reporte mensual", "por_hacer", "baja", null, null, 1, 0),
    ],
    en_curso: [
      t("4", "Integrar notificaciones push", "en_curso", "alta", hoyMas.hoy, "u3", 5, 1),
      t("5", "Corregir el error al subir la foto de perfil", "en_curso", "alta", hoyMas.pronto, "u1", 2, 0),
    ],
    hecho: [t("6", "Configurar el bucket de archivos", "hecho", "media", hoyMas.ayer, "u2", 1, 1)],
  };

  const detalles: Record<string, DetalleTareaVista> = {};
  for (const c of [...tablero.por_hacer, ...tablero.en_curso, ...tablero.hecho]) {
    detalles[c.id] = {
      id: c.id,
      titulo: c.titulo,
      descripcion: c.id === "1" ? "Pantalla inicial con el logo y el botón de entrar.\nRevisar con diseño el contraste en oscuro." : "",
      columna: c.columna,
      prioridad: c.prioridad,
      asignadoA: c.asignado?.id ?? null,
      fechaLimite: c.fechaLimite,
      enlaceDiseno: c.id === "1" ? "https://www.figma.com/file/ejemplo" : null,
      creadoPor: "Ana Torres",
      creada: "12 dic 2026, 10:30",
      comentarios:
        c.id === "1"
          ? [
              { id: "c1", autor: "ana@x.com", autorNombre: "Ana Torres", contenido: "Subí la primera propuesta, díganme qué opinan.", fecha: "17 dic, 16:02" },
              { id: "c2", autor: "otro@x.com", autorNombre: "Luis Pérez", contenido: "Me gusta. Falta el estado de carga.", fecha: "18 dic, 09:15" },
            ]
          : [],
      imagenes:
        c.id === "1"
          ? [
              { id: "i1", nombre: "propuesta-1.png", url: svg("#c2410c", "Propuesta 1"), detalle: "Ana Torres · 17 dic" },
              { id: "i2", nombre: "propuesta-2.png", url: svg("#0369a1", "Propuesta 2"), detalle: "Ana Torres · 17 dic" },
            ]
          : [],
      archivos:
        c.id === "1"
          ? [{ id: "a1", nombre: "brief-bienvenida.pdf", url: "#", tamano: "240 KB", detalle: "Luis Pérez · 16 dic" }]
          : [],
    };
  }

  const api: ApiTareas = {
    async crear(titulo, columna) {
      await new Promise((r) => setTimeout(r, 300));
      const id = `nueva-${Date.now()}`;
      detalles[id] = {
        id, titulo, descripcion: "", columna, prioridad: "media", asignadoA: null,
        fechaLimite: null, enlaceDiseno: null, creadoPor: "Yo", creada: "ahora",
        comentarios: [], imagenes: [], archivos: [],
      };
      (window as unknown as Record<string, unknown>).__creada = { titulo, columna };
      return id;
    },
    async mover(id, columna, indice) {
      (window as unknown as Record<string, unknown>).__movida = { id, columna, indice };
    },
    async cargar(id) {
      await new Promise((r) => setTimeout(r, 250));
      return detalles[id] ? structuredClone(detalles[id]) : null;
    },
    async guardar(id, datos, columna) {
      (window as unknown as Record<string, unknown>).__guardado = { id, datos, columna };
      Object.assign(detalles[id], {
        titulo: datos.titulo,
        descripcion: datos.descripcion,
      });
    },
    async eliminar(id) {
      (window as unknown as Record<string, unknown>).__eliminado = id;
    },
    async subir(tareaId, archivo) {
      await new Promise((r) => setTimeout(r, 900));
      const w = window as unknown as { __subidas?: string[] };
      (w.__subidas ??= []).push(`${archivo.name}|${archivo.type}|${archivo.size}`);
      if (archivo.type === "image/webp") throw new Error(`No pudimos subir «${archivo.name}».`);
      if (archivo.type.startsWith("image/")) {
        detalles[tareaId].imagenes.push({
          id: `n${Date.now()}${Math.random()}`,
          nombre: archivo.name,
          url: URL.createObjectURL(archivo),
          detalle: "Tú · ahora",
        });
      } else {
        detalles[tareaId].archivos.push({
          id: `f${Date.now()}`,
          nombre: archivo.name,
          url: "#",
          tamano: `${Math.round(archivo.size / 1024)} KB`,
          detalle: "Tú · ahora",
        });
      }
    },
    async quitarAdjunto(id, tareaId) {
      detalles[tareaId].imagenes = detalles[tareaId].imagenes.filter((a) => a.id !== id);
      detalles[tareaId].archivos = detalles[tareaId].archivos.filter((a) => a.id !== id);
    },
    async comentar(tareaId, texto) {
      detalles[tareaId].comentarios.push({
        id: `m${Date.now()}`,
        autor: "yo@x.com",
        autorNombre: "Yo",
        contenido: texto,
        fecha: "ahora",
      });
    },
    async borrarComentario(id, tareaId) {
      detalles[tareaId].comentarios = detalles[tareaId].comentarios.filter((c) => c.id !== id);
    },
  };

  const lectura = typeof window !== "undefined" && window.location.search.includes("lectura=1");

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-8">
      <h1 className="mb-4 text-3xl">Tareas</h1>
      <Suspense>
        <TableroTareas
          inicial={tablero}
          miembros={miembros}
          puedeOperar={!lectura}
          miEmail="yo@x.com"
          esAdmin={false}
          api={api}
        />
      </Suspense>
    </main>
  );
}
