CREATE TYPE "public"."achievement_field" AS ENUM('front_office', 'housekeeping', 'fnb', 'academic', 'non_academic');--> statement-breakpoint
CREATE TYPE "public"."achievement_level" AS ENUM('school', 'regency', 'province', 'national', 'international', 'industry');--> statement-breakpoint
CREATE TYPE "public"."review_status" AS ENUM('pending', 'verified', 'rejected');--> statement-breakpoint
CREATE TABLE "achievements" (
	"id" serial PRIMARY KEY NOT NULL,
	"student_id" integer NOT NULL,
	"name" text NOT NULL,
	"field" "achievement_field" NOT NULL,
	"level" "achievement_level" NOT NULL,
	"result" text,
	"date" date,
	"evidence_url" text,
	"status" "review_status" DEFAULT 'pending' NOT NULL,
	"submitted_by" integer,
	"reviewed_by" integer,
	"reviewed_at" timestamp with time zone,
	"reject_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "grade_semesters" (
	"student_id" integer NOT NULL,
	"semester" smallint NOT NULL,
	"status" "review_status" DEFAULT 'pending' NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reviewed_by" integer,
	"reviewed_at" timestamp with time zone,
	"reject_reason" text,
	CONSTRAINT "grade_semesters_student_id_semester_pk" PRIMARY KEY("student_id","semester"),
	CONSTRAINT "grade_semesters_semester" CHECK ("grade_semesters"."semester" between 1 and 6)
);
--> statement-breakpoint
ALTER TABLE "achievements" ADD CONSTRAINT "achievements_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "achievements" ADD CONSTRAINT "achievements_submitted_by_users_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "achievements" ADD CONSTRAINT "achievements_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grade_semesters" ADD CONSTRAINT "grade_semesters_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grade_semesters" ADD CONSTRAINT "grade_semesters_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;