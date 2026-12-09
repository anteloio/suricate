CREATE TABLE "foodtruck_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"section" text NOT NULL,
	"name" text NOT NULL,
	"price_cents" integer NOT NULL,
	"ingredients" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "foodtruck_formula_price_cents" integer DEFAULT 1450 NOT NULL;