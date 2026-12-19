CREATE TABLE "panel_settings" (
	"clave" text PRIMARY KEY NOT NULL,
	"valor" text NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
