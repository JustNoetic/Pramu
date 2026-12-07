CREATE TYPE "public"."assessment_kind" AS ENUM('pancawaluya', 'kompetensi');--> statement-breakpoint
CREATE TYPE "public"."talent_interest" AS ENUM('front_office', 'housekeeping', 'fnb', 'english', 'digital', 'unidentified');--> statement-breakpoint
CREATE TABLE "assessment_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" varchar(32) NOT NULL,
	"kind" "assessment_kind" NOT NULL,
	"group" text NOT NULL,
	"name" text NOT NULL,
	"sort" smallint NOT NULL,
	CONSTRAINT "assessment_items_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "assessment_scores" (
	"assessment_id" integer NOT NULL,
	"item_id" integer NOT NULL,
	"score" smallint NOT NULL,
	"evidence_url" text,
	CONSTRAINT "assessment_scores_assessment_id_item_id_pk" PRIMARY KEY("assessment_id","item_id"),
	CONSTRAINT "assessment_scores_score" CHECK ("assessment_scores"."score" between 1 and 4)
);
--> statement-breakpoint
CREATE TABLE "assessments" (
	"id" serial PRIMARY KEY NOT NULL,
	"student_id" integer NOT NULL,
	"teacher_id" integer,
	"kind" "assessment_kind" NOT NULL,
	"date" date NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item_abilities" (
	"item_id" integer NOT NULL,
	"ability_id" integer NOT NULL,
	"weight" real NOT NULL,
	CONSTRAINT "item_abilities_item_id_ability_id_pk" PRIMARY KEY("item_id","ability_id"),
	CONSTRAINT "item_abilities_weight" CHECK ("item_abilities"."weight" between 0 and 1)
);
--> statement-breakpoint
CREATE TABLE "talent_mappings" (
	"id" serial PRIMARY KEY NOT NULL,
	"student_id" integer NOT NULL,
	"teacher_id" integer,
	"date" date NOT NULL,
	"interest" "talent_interest" NOT NULL,
	"potential" text NOT NULL,
	"recommendation" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "assessment_scores" ADD CONSTRAINT "assessment_scores_assessment_id_assessments_id_fk" FOREIGN KEY ("assessment_id") REFERENCES "public"."assessments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessment_scores" ADD CONSTRAINT "assessment_scores_item_id_assessment_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."assessment_items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_teacher_id_users_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_abilities" ADD CONSTRAINT "item_abilities_item_id_assessment_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."assessment_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_abilities" ADD CONSTRAINT "item_abilities_ability_id_abilities_id_fk" FOREIGN KEY ("ability_id") REFERENCES "public"."abilities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "talent_mappings" ADD CONSTRAINT "talent_mappings_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "talent_mappings" ADD CONSTRAINT "talent_mappings_teacher_id_users_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;