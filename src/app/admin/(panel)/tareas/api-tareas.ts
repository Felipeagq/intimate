import {
  actualizarTarea,
  agregarComentario,
  confirmarAdjunto,
  crearTarea,
  eliminarComentario,
  eliminarTarea,
  moverTarea,
  obtenerDetalleTarea,
  pedirPermisoAdjunto,
  quitarAdjunto,
  type DetalleTareaVista,
} from "@/actions/tareas";
import {
  MAX_ARCHIVO,
  esTipoImagen,
  formatearTamano,
  tipoDeArchivo,
} from "@/lib/archivos";
import { reducirImagen } from "@/lib/reducir-imagen";
import type { ColumnaId } from "@/lib/tablero";

export type DatosTarea = {
  titulo: string;
  descripcion: string;
  asignadoA: string | null;
  prioridad: string;
  fechaLimite: string | null;
  enlaceDiseno: string | null;
};

/**
 * Lo que el modal le pide al servidor. Está detrás de una interfaz para que
 * la pantalla se pueda probar sin servidor; en la app se usa `apiReal`.
 * Cada método lanza un `Error` con un mensaje en español si algo falla.
 */
export type ApiTareas = {
  /** Crea una tarea con solo el título, al final de la columna, y devuelve su id. */
  crear(titulo: string, columna: ColumnaId): Promise<string>;
  mover(id: string, columna: ColumnaId, indice: number): Promise<void>;
  cargar(id: string): Promise<DetalleTareaVista | null>;
  /** Guarda los campos y, si cambia de columna, la mueve arriba de la nueva. */
  guardar(id: string, datos: DatosTarea, columna: ColumnaId | null): Promise<void>;
  eliminar(id: string): Promise<void>;
  /** Sube una imagen o un documento. */
  subir(tareaId: string, archivo: File): Promise<void>;
  quitarAdjunto(id: string, tareaId: string): Promise<void>;
  comentar(tareaId: string, texto: string): Promise<void>;
  borrarComentario(id: string, tareaId: string): Promise<void>;
};

function exigir(r: { ok: true } | { ok: false; error: string }) {
  if (!r.ok) throw new Error(r.error);
}

export const apiReal: ApiTareas = {
  async crear(titulo, columna) {
    const r = await crearTarea(titulo, columna);
    if (!r.ok) throw new Error(r.error);
    return r.datos.id;
  },

  async mover(id, columna, indice) {
    exigir(await moverTarea(id, columna, indice));
  },

  async cargar(id) {
    const r = await obtenerDetalleTarea(id);
    if (!r.ok) throw new Error(r.error);
    return r.datos;
  },

  async guardar(id, datos, columna) {
    exigir(await actualizarTarea(id, datos));
    if (columna) exigir(await moverTarea(id, columna, 0));
  },

  async eliminar(id) {
    exigir(await eliminarTarea(id));
  },

  /**
   * Imágenes: se reducen en el navegador y suben como JPEG. Documentos: suben
   * tal cual, de la lista corta de formatos. Todo va directo al bucket con un
   * permiso temporal; el archivo no pasa por el servidor de la app.
   */
  async subir(tareaId, archivo) {
    let blob: Blob = archivo;
    let tipo: string;

    if (archivo.type.startsWith("image/")) {
      if (!esTipoImagen(archivo.type)) {
        throw new Error(`«${archivo.name}»: solo se admiten imágenes JPG, PNG o WebP.`);
      }
      blob = await reducirImagen(archivo);
      tipo = "image/jpeg";
    } else {
      const deducido = tipoDeArchivo(archivo.name, archivo.type);
      if (!deducido) {
        throw new Error(
          `«${archivo.name}» no se admite. Usa PDF, Word, Excel, PowerPoint, CSV, texto o ZIP.`,
        );
      }
      if (archivo.size > MAX_ARCHIVO) {
        throw new Error(
          `«${archivo.name}» pesa ${formatearTamano(archivo.size)} y el máximo es ${formatearTamano(MAX_ARCHIVO)}.`,
        );
      }
      tipo = deducido;
    }

    const permiso = await pedirPermisoAdjunto(tareaId, tipo, blob.size);
    if (!permiso.ok) throw new Error(permiso.error);

    const subida = await fetch(permiso.datos.url, {
      method: "PUT",
      headers: { "Content-Type": tipo },
      body: blob,
    });
    if (!subida.ok) {
      throw new Error(
        `El almacenamiento rechazó la subida (${subida.status}). Puede faltar la configuración CORS del bucket.`,
      );
    }

    exigir(
      await confirmarAdjunto(tareaId, {
        clave: permiso.datos.clave,
        nombre: archivo.name,
        tipo,
        tamano: blob.size,
      }),
    );
  },

  async quitarAdjunto(id, tareaId) {
    exigir(await quitarAdjunto(id, tareaId));
  },

  async comentar(tareaId, texto) {
    exigir(await agregarComentario(tareaId, texto));
  },

  async borrarComentario(id, tareaId) {
    exigir(await eliminarComentario(id, tareaId));
  },
};
