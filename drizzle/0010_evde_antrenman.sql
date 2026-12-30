ALTER TYPE "public"."kickbox_session_kind" ADD VALUE 'home';--> statement-breakpoint
ALTER TABLE "kickbox_lessons" ADD COLUMN "workout_key" varchar(36);--> statement-breakpoint
ALTER TABLE "kickbox_lessons" ADD COLUMN "workout" jsonb;--> statement-breakpoint
ALTER TABLE "kickbox_lessons" ADD CONSTRAINT "kickbox_lessons_workout_key_unique" UNIQUE("workout_key");