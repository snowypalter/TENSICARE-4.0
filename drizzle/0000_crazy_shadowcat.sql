CREATE TABLE "activity_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"respondent_id" text,
	"respondent_code" text NOT NULL,
	"action" text NOT NULL,
	"detail" text NOT NULL,
	"timestamp" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_auth" (
	"id" text PRIMARY KEY NOT NULL,
	"salt" text NOT NULL,
	"hash" text NOT NULL,
	"token_version" integer DEFAULT 1 NOT NULL,
	"claimed_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" text PRIMARY KEY NOT NULL,
	"respondent_id" text NOT NULL,
	"respondent_code" text NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"sources" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"disclaimer" text DEFAULT '' NOT NULL,
	"is_emergency" boolean DEFAULT false NOT NULL,
	"emergency_guidance" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "consent_audit_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"respondent_id" text NOT NULL,
	"respondent_code" text NOT NULL,
	"action" text NOT NULL,
	"actor" text NOT NULL,
	"reason" text DEFAULT '' NOT NULL,
	"timestamp" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_revisions" (
	"id" text PRIMARY KEY NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"entity_title" text NOT NULL,
	"action" text NOT NULL,
	"changed_by" text NOT NULL,
	"summary" text NOT NULL,
	"previous_validated" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "education_modules" (
	"id" text PRIMARY KEY NOT NULL,
	"order" integer NOT NULL,
	"title" text NOT NULL,
	"subtitle" text NOT NULL,
	"summary" text NOT NULL,
	"content" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"key_takeaways" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"image_url" text NOT NULL,
	"image_alt" text NOT NULL,
	"references" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"validated" boolean DEFAULT false NOT NULL,
	"validation_status" text DEFAULT 'pending_review' NOT NULL,
	"validated_by" text DEFAULT '' NOT NULL,
	"validated_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "flagged_conversations" (
	"id" text PRIMARY KEY NOT NULL,
	"respondent_id" text,
	"respondent_code" text NOT NULL,
	"user_message" text NOT NULL,
	"ai_response" text NOT NULL,
	"flag_reason" text NOT NULL,
	"severity" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"reviewer_notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reviewed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "knowledge_base_entries" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"source" text NOT NULL,
	"category" text NOT NULL,
	"content" text NOT NULL,
	"references" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"validation_status" text DEFAULT 'pending_review' NOT NULL,
	"reviewed_by" text DEFAULT '' NOT NULL,
	"reviewed_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "medications" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"generic_name" text NOT NULL,
	"category" text NOT NULL,
	"capsule_variant" text DEFAULT 'blue-white' NOT NULL,
	"short_summary" text NOT NULL,
	"indication" text DEFAULT '' NOT NULL,
	"mechanism" text NOT NULL,
	"general_usage" text NOT NULL,
	"common_side_effects" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"contraindications" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"special_precautions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"drug_interactions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"pregnancy_warning" text DEFAULT '' NOT NULL,
	"seek_doctor_when" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"references" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"validated" boolean DEFAULT false NOT NULL,
	"validation_status" text DEFAULT 'pending_review' NOT NULL,
	"validated_by" text DEFAULT '' NOT NULL,
	"validated_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "respondents" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"label" text NOT NULL,
	"age_group" text NOT NULL,
	"gender" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"consented" boolean DEFAULT false NOT NULL,
	"consented_at" timestamp with time zone,
	"last_active_at" timestamp with time zone,
	"pretest_score" double precision,
	"posttest_score" double precision,
	"score_notes" text DEFAULT '' NOT NULL,
	"completed_modules" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"token_version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "respondents_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "revoked_tokens" (
	"jti" text PRIMARY KEY NOT NULL,
	"role" text NOT NULL,
	"subject" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_respondent_id_respondents_id_fk" FOREIGN KEY ("respondent_id") REFERENCES "public"."respondents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_respondent_id_respondents_id_fk" FOREIGN KEY ("respondent_id") REFERENCES "public"."respondents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent_audit_logs" ADD CONSTRAINT "consent_audit_logs_respondent_id_respondents_id_fk" FOREIGN KEY ("respondent_id") REFERENCES "public"."respondents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flagged_conversations" ADD CONSTRAINT "flagged_conversations_respondent_id_respondents_id_fk" FOREIGN KEY ("respondent_id") REFERENCES "public"."respondents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_activity_code" ON "activity_logs" USING btree ("respondent_code");--> statement-breakpoint
CREATE INDEX "idx_activity_timestamp" ON "activity_logs" USING btree ("timestamp");--> statement-breakpoint
CREATE INDEX "idx_activity_action" ON "activity_logs" USING btree ("action");--> statement-breakpoint
CREATE INDEX "idx_chat_respondent_created" ON "chat_messages" USING btree ("respondent_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_consent_audit_respondent" ON "consent_audit_logs" USING btree ("respondent_id");--> statement-breakpoint
CREATE INDEX "idx_revisions_entity" ON "content_revisions" USING btree ("entity_id");--> statement-breakpoint
CREATE INDEX "idx_education_validated" ON "education_modules" USING btree ("validated");--> statement-breakpoint
CREATE INDEX "idx_education_order" ON "education_modules" USING btree ("order");--> statement-breakpoint
CREATE INDEX "idx_flagged_status" ON "flagged_conversations" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_flagged_code" ON "flagged_conversations" USING btree ("respondent_code");--> statement-breakpoint
CREATE INDEX "idx_kb_active" ON "knowledge_base_entries" USING btree ("active");--> statement-breakpoint
CREATE INDEX "idx_kb_category" ON "knowledge_base_entries" USING btree ("category");--> statement-breakpoint
CREATE INDEX "idx_medications_validated" ON "medications" USING btree ("validated");--> statement-breakpoint
CREATE INDEX "idx_medications_category" ON "medications" USING btree ("category");--> statement-breakpoint
CREATE INDEX "idx_respondents_code" ON "respondents" USING btree ("code");--> statement-breakpoint
CREATE INDEX "idx_respondents_status" ON "respondents" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_respondents_consented" ON "respondents" USING btree ("consented");--> statement-breakpoint
CREATE INDEX "idx_revoked_expires" ON "revoked_tokens" USING btree ("expires_at");