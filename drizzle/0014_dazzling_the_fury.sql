ALTER TABLE "promises" ADD COLUMN "couple_id" uuid;--> statement-breakpoint
ALTER TABLE "promises" ADD CONSTRAINT "promises_couple_id_couples_id_fk" FOREIGN KEY ("couple_id") REFERENCES "public"."couples"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "promises_couple_idx" ON "promises" USING btree ("couple_id");