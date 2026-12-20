CREATE TYPE "public"."day_type" AS ENUM('push', 'pull', 'legs', 'football', 'rest');--> statement-breakpoint
CREATE TYPE "public"."experience" AS ENUM('lt6', '6to24', 'gt24');--> statement-breakpoint
CREATE TYPE "public"."goal" AS ENUM('recomp', 'fatloss', 'gain', 'football');--> statement-breakpoint
CREATE TYPE "public"."rir" AS ENUM('0', '1-2', '3+');--> statement-breakpoint
CREATE TYPE "public"."sex" AS ENUM('male', 'female');--> statement-breakpoint
CREATE TABLE "auth_throttle" (
	"key" text PRIMARY KEY NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"window_start" timestamp with time zone DEFAULT now() NOT NULL,
	"locked_until" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "calorie_adjustments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"applied_on" date NOT NULL,
	"delta_kcal" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "check_ins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"week_start" date NOT NULL,
	"recorded_on" date NOT NULL,
	"weight_kg" double precision NOT NULL,
	"waist_in" double precision,
	"sleep_h" double precision,
	"energy" smallint,
	"notes" text DEFAULT '' NOT NULL,
	"deload" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "check_ins_weight_range" CHECK ("check_ins"."weight_kg" between 30 and 300)
);
--> statement-breakpoint
CREATE TABLE "day_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"type" "day_type" NOT NULL,
	"eggs" double precision,
	"whey_scoops" double precision,
	"creatine" boolean DEFAULT false NOT NULL,
	"water_l" double precision,
	"sleep_h" double precision,
	"kcal" integer,
	"energy" smallint,
	"protein_other_g" double precision,
	"football_minutes" smallint,
	"football_intensity" smallint,
	"checklists" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "day_logs_energy_range" CHECK ("day_logs"."energy" is null or "day_logs"."energy" between 1 and 5),
	CONSTRAINT "day_logs_intensity_range" CHECK ("day_logs"."football_intensity" is null or "day_logs"."football_intensity" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE "exercise_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"day_log_id" uuid NOT NULL,
	"slot_id" text NOT NULL,
	"exercise_name" text NOT NULL,
	"option_index" smallint NOT NULL,
	"rir" "rir" DEFAULT '1-2' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"age" smallint NOT NULL,
	"sex" "sex" NOT NULL,
	"height_cm" double precision NOT NULL,
	"weight_kg" double precision NOT NULL,
	"waist_in" double precision,
	"goal" "goal" NOT NULL,
	"experience" "experience" NOT NULL,
	"gym_days" smallint NOT NULL,
	"session_length" text NOT NULL,
	"football_per_week" text NOT NULL,
	"football_minutes" smallint NOT NULL,
	"activity_factor" double precision NOT NULL,
	"steps" text DEFAULT '' NOT NULL,
	"sleep_hours" double precision NOT NULL,
	"eggs_per_day" smallint NOT NULL,
	"whey_protein_per_scoop" double precision NOT NULL,
	"scoops_per_day" double precision NOT NULL,
	"creatine_g" double precision NOT NULL,
	"injuries" jsonb NOT NULL,
	"injury_note" text DEFAULT '' NOT NULL,
	"medical" text DEFAULT 'none' NOT NULL,
	"avoid_foods" text DEFAULT '' NOT NULL,
	"baseline_lifts" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"started_on" date NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_age_range" CHECK ("profiles"."age" between 14 and 90),
	CONSTRAINT "profiles_height_range" CHECK ("profiles"."height_cm" between 120 and 230),
	CONSTRAINT "profiles_weight_range" CHECK ("profiles"."weight_kg" between 35 and 250),
	CONSTRAINT "profiles_gym_days_range" CHECK ("profiles"."gym_days" between 3 and 5)
);
--> statement-breakpoint
CREATE TABLE "set_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"exercise_entry_id" uuid NOT NULL,
	"set_index" smallint NOT NULL,
	"weight_kg" double precision,
	"reps" double precision,
	"done" boolean DEFAULT false NOT NULL,
	CONSTRAINT "set_entries_set_index_range" CHECK ("set_entries"."set_index" between 0 and 9)
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"calorie_adjustment" integer DEFAULT 0 NOT NULL,
	"last_adjustment_on" date,
	"office_days" smallint[] DEFAULT '{2,4,3}'::smallint[] NOT NULL,
	"friday_flip" boolean DEFAULT false NOT NULL,
	"increments" jsonb DEFAULT '{"bb":2.5,"sm":2.5,"db":2.5,"mc":5,"cb":2.5,"bw":0}'::jsonb NOT NULL,
	"exercise_choice" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"name" text NOT NULL,
	"timezone" text DEFAULT 'Asia/Kolkata' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "calorie_adjustments" ADD CONSTRAINT "calorie_adjustments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "check_ins" ADD CONSTRAINT "check_ins_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "day_logs" ADD CONSTRAINT "day_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_entries" ADD CONSTRAINT "exercise_entries_day_log_id_day_logs_id_fk" FOREIGN KEY ("day_log_id") REFERENCES "public"."day_logs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "set_entries" ADD CONSTRAINT "set_entries_exercise_entry_id_exercise_entries_id_fk" FOREIGN KEY ("exercise_entry_id") REFERENCES "public"."exercise_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "calorie_adjustments_user_idx" ON "calorie_adjustments" USING btree ("user_id","applied_on");--> statement-breakpoint
CREATE UNIQUE INDEX "check_ins_user_week_idx" ON "check_ins" USING btree ("user_id","week_start");--> statement-breakpoint
CREATE UNIQUE INDEX "day_logs_user_date_idx" ON "day_logs" USING btree ("user_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "exercise_entries_day_slot_idx" ON "exercise_entries" USING btree ("day_log_id","slot_id");--> statement-breakpoint
CREATE INDEX "exercise_entries_name_idx" ON "exercise_entries" USING btree ("exercise_name");--> statement-breakpoint
CREATE UNIQUE INDEX "set_entries_entry_set_idx" ON "set_entries" USING btree ("exercise_entry_id","set_index");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_lower_idx" ON "users" USING btree (lower("email"));