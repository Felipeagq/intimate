import {
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { adminUser } from "./schema-admin";

/**
 * Tablero de tareas del equipo del panel.
 *
 * Es trabajo interno: nada de esto es contenido de usuarios de la app, y la
 * auditoría guarda solo identificadores, nunca títulos ni comentarios.
 * Vive en su propio archivo porque `schema-admin.ts` lo regenera el CLI de
 * Better Auth y sobrescribiría cualquier tabla añadida a mano.
 */
export const taskCards = pgTable(
  "task_cards",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    titulo: text("titulo").notNull(),
    descripcion: text("descripcion").notNull().default(""),
    // por_hacer | en_curso | hecho. Ver `COLUMNAS` en lib/tablero.
    columna: text("columna").notNull().default("por_hacer"),
    // Orden dentro de la columna. Puede tener huecos: solo importa el orden.
    posicion: integer("posicion").notNull().default(0),
    // baja | media | alta | urgente. Ver `PRIORIDADES` en lib/tablero.
    prioridad: text("prioridad").notNull().default("media"),
    // Día sin hora ("AAAA-MM-DD"): no se corre un día según la zona.
    fechaLimite: date("fecha_limite"),
    // Enlace al diseño (Figma u otro). Solo http o https.
    enlaceDiseno: text("enlace_diseno"),
    // Si la cuenta del equipo se elimina, la tarea queda sin asignar.
    asignadoA: text("asignado_a").references(() => adminUser.id, {
      onDelete: "set null",
    }),
    creadoPor: text("creado_por").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [index("task_cards_columna_idx").on(t.columna, t.posicion)],
);

export const taskComments = pgTable(
  "task_comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cardId: uuid("card_id")
      .notNull()
      .references(() => taskCards.id, { onDelete: "cascade" }),
    // Correo de quien comenta.
    autor: text("autor").notNull(),
    contenido: text("contenido").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("task_comments_card_idx").on(t.cardId, t.createdAt)],
);

export const taskAttachments = pgTable(
  "task_attachments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cardId: uuid("card_id")
      .notNull()
      .references(() => taskCards.id, { onDelete: "cascade" }),
    // Ruta del objeto en el bucket privado. Nunca una URL: se firma al mostrar.
    clave: text("clave").notNull(),
    nombre: text("nombre").notNull(),
    tipo: text("tipo").notNull(),
    tamano: integer("tamano").notNull(),
    subidoPor: text("subido_por").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("task_attachments_card_idx").on(t.cardId, t.createdAt)],
);
