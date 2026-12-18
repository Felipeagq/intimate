ALTER TABLE "task_cards" ADD COLUMN "prioridad" text DEFAULT 'media' NOT NULL;--> statement-breakpoint
ALTER TABLE "task_cards" ADD COLUMN "fecha_limite" date;--> statement-breakpoint
ALTER TABLE "task_cards" ADD COLUMN "enlace_diseno" text;