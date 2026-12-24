ALTER TYPE "public"."file_purpose" ADD VALUE 'ACCOUNT_AVATAR';--> statement-breakpoint
ALTER TABLE "profile" ADD COLUMN "avatar_file_id" uuid;--> statement-breakpoint
ALTER TABLE "profile" ADD CONSTRAINT "profile_avatar_file_id_stored_file_id_fk" FOREIGN KEY ("avatar_file_id") REFERENCES "public"."stored_file"("id") ON DELETE set null ON UPDATE no action;