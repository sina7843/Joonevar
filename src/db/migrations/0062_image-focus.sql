ALTER TABLE "stored_file" ADD COLUMN "focus_x" smallint;--> statement-breakpoint
ALTER TABLE "stored_file" ADD COLUMN "focus_y" smallint;--> statement-breakpoint
ALTER TABLE "stored_file" ADD CONSTRAINT "stored_file_focus_range" CHECK (("stored_file"."focus_x" is null and "stored_file"."focus_y" is null) or ("stored_file"."focus_x" between 0 and 100 and "stored_file"."focus_y" between 0 and 100));