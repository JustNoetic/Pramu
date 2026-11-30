CREATE TYPE "public"."competency_type" AS ENUM('hard', 'soft');--> statement-breakpoint
CREATE TYPE "public"."department" AS ENUM('front_office', 'housekeeping', 'fnb_service', 'fnb_production', 'general');--> statement-breakpoint
CREATE TYPE "public"."gender" AS ENUM('L', 'P');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('student', 'admin');--> statement-breakpoint
CREATE TYPE "public"."subject_group" AS ENUM('umum', 'kejuruan', 'konsentrasi', 'pilihan', 'mulok', 'pkl');--> statement-breakpoint
CREATE TABLE "career_competencies" (
	"career_id" integer NOT NULL,
	"competency_id" integer NOT NULL,
	"weight" real NOT NULL,
	"min_level" real DEFAULT 0 NOT NULL,
	CONSTRAINT "career_competencies_career_id_competency_id_pk" PRIMARY KEY("career_id","competency_id"),
	CONSTRAINT "career_competencies_weight" CHECK ("career_competencies"."weight" between 0 and 1),
	CONSTRAINT "career_competencies_min_level" CHECK ("career_competencies"."min_level" between 0 and 1)
);
--> statement-breakpoint
CREATE TABLE "careers" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" varchar(32) NOT NULL,
	"title" text NOT NULL,
	"department" "department" NOT NULL,
	"kkni_level" smallint,
	"description" text NOT NULL,
	"next_path" text NOT NULL,
	CONSTRAINT "careers_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "competencies" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" varchar(32) NOT NULL,
	"name" text NOT NULL,
	"type" "competency_type" NOT NULL,
	"department" "department" NOT NULL,
	CONSTRAINT "competencies_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "grades" (
	"id" serial PRIMARY KEY NOT NULL,
	"student_id" integer NOT NULL,
	"subject_id" integer NOT NULL,
	"semester" smallint NOT NULL,
	"score" real NOT NULL,
	CONSTRAINT "grades_studentId_subjectId_semester_unique" UNIQUE("student_id","subject_id","semester"),
	CONSTRAINT "grades_semester" CHECK ("grades"."semester" between 1 and 6),
	CONSTRAINT "grades_score" CHECK ("grades"."score" between 0 and 100)
);
--> statement-breakpoint
CREATE TABLE "recommendation_items" (
	"recommendation_id" integer NOT NULL,
	"career_id" integer NOT NULL,
	"rank" smallint NOT NULL,
	"score" real NOT NULL,
	"breakdown" jsonb NOT NULL,
	CONSTRAINT "recommendation_items_recommendation_id_career_id_pk" PRIMARY KEY("recommendation_id","career_id")
);
--> statement-breakpoint
CREATE TABLE "recommendations" (
	"id" serial PRIMARY KEY NOT NULL,
	"student_id" integer NOT NULL,
	"algo_version" varchar(16) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "schools" (
	"id" serial PRIMARY KEY NOT NULL,
	"npsn" varchar(8) NOT NULL,
	"name" text NOT NULL,
	"city" text NOT NULL,
	CONSTRAINT "schools_npsn_unique" UNIQUE("npsn")
);
--> statement-breakpoint
CREATE TABLE "student_profiles" (
	"user_id" integer PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"school_id" integer,
	"graduation_year" smallint NOT NULL,
	"gender" "gender"
);
--> statement-breakpoint
CREATE TABLE "subject_competencies" (
	"subject_id" integer NOT NULL,
	"competency_id" integer NOT NULL,
	"weight" real NOT NULL,
	CONSTRAINT "subject_competencies_subject_id_competency_id_pk" PRIMARY KEY("subject_id","competency_id"),
	CONSTRAINT "subject_competencies_weight" CHECK ("subject_competencies"."weight" between 0 and 1)
);
--> statement-breakpoint
CREATE TABLE "subjects" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" varchar(32) NOT NULL,
	"name" text NOT NULL,
	"group" "subject_group" NOT NULL,
	"class_from" smallint NOT NULL,
	"class_to" smallint NOT NULL,
	"parent_id" integer,
	CONSTRAINT "subjects_code_unique" UNIQUE("code"),
	CONSTRAINT "subjects_class_range" CHECK ("subjects"."class_from" between 10 and "subjects"."class_to" and "subjects"."class_to" <= 12)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" varchar(255) NOT NULL,
	"password_hash" text NOT NULL,
	"role" "role" DEFAULT 'student' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "career_competencies" ADD CONSTRAINT "career_competencies_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "career_competencies" ADD CONSTRAINT "career_competencies_competency_id_competencies_id_fk" FOREIGN KEY ("competency_id") REFERENCES "public"."competencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grades" ADD CONSTRAINT "grades_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "grades" ADD CONSTRAINT "grades_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendation_items" ADD CONSTRAINT "recommendation_items_recommendation_id_recommendations_id_fk" FOREIGN KEY ("recommendation_id") REFERENCES "public"."recommendations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendation_items" ADD CONSTRAINT "recommendation_items_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendations" ADD CONSTRAINT "recommendations_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subject_competencies" ADD CONSTRAINT "subject_competencies_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subject_competencies" ADD CONSTRAINT "subject_competencies_competency_id_competencies_id_fk" FOREIGN KEY ("competency_id") REFERENCES "public"."competencies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_parent_id_subjects_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."subjects"("id") ON DELETE no action ON UPDATE no action;