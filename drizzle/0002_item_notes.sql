CREATE TABLE "item_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"item_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "item_notes" ADD CONSTRAINT "item_notes_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "item_notes_item_idx" ON "item_notes" USING btree ("item_id");--> statement-breakpoint
-- The single note of an entry becomes its first note. The note takes the entry's id, so a repeated copy adds nothing.
INSERT INTO "item_notes" ("id", "item_id", "user_id", "text", "created_at")
SELECT "id", "id", "user_id", "note", "created_at" FROM "items" WHERE btrim("note") <> ''
ON CONFLICT ("id") DO NOTHING;
