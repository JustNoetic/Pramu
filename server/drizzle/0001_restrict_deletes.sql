ALTER TABLE "grades" DROP CONSTRAINT "grades_subject_id_subjects_id_fk";
--> statement-breakpoint
ALTER TABLE "recommendation_items" DROP CONSTRAINT "recommendation_items_career_id_careers_id_fk";
--> statement-breakpoint
ALTER TABLE "grades" ADD CONSTRAINT "grades_subject_id_subjects_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subjects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendation_items" ADD CONSTRAINT "recommendation_items_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE restrict ON UPDATE no action;