CREATE TABLE "external_foods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source" text NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"brand" text,
	"serving_g" double precision,
	"kcal100" double precision NOT NULL,
	"protein100" double precision NOT NULL,
	"carbs100" double precision NOT NULL,
	"fat100" double precision NOT NULL,
	"fibre100" double precision NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "food_aliases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"phrase" text NOT NULL,
	"food_ref" text NOT NULL,
	"uses" integer DEFAULT 1 NOT NULL,
	"last_used" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "food_entries" ADD COLUMN "name" text;--> statement-breakpoint
ALTER TABLE "food_aliases" ADD CONSTRAINT "food_aliases_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "external_foods_source_code_idx" ON "external_foods" USING btree ("source","code");--> statement-breakpoint
CREATE UNIQUE INDEX "food_aliases_user_phrase_idx" ON "food_aliases" USING btree ("user_id","phrase");