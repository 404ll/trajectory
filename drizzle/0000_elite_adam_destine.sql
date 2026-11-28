CREATE TABLE "annotations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"experienceId" uuid NOT NULL,
	"body" text NOT NULL,
	"author" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "connections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspaceId" text NOT NULL,
	"issuer" text NOT NULL,
	"subject" text NOT NULL,
	"clientId" text NOT NULL,
	"name" text NOT NULL,
	"permissions" jsonb NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "evidence" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"versionId" uuid NOT NULL,
	"excerpt" text NOT NULL,
	"url" text
);
--> statement-breakpoint
CREATE TABLE "experience_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"experienceId" uuid NOT NULL,
	"number" integer NOT NULL,
	"data" jsonb NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"projectId" uuid,
	"actor" text NOT NULL,
	"connectionId" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "experiences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspaceId" text NOT NULL,
	"currentVersionId" uuid NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspaceId" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "receipts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspaceId" text NOT NULL,
	"actorKey" text NOT NULL,
	"operation" text NOT NULL,
	"submissionId" text NOT NULL,
	"payloadHash" text NOT NULL,
	"result" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "report_inputs" (
	"reportVersionId" uuid NOT NULL,
	"experienceId" uuid NOT NULL,
	"versionId" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "report_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reportId" uuid NOT NULL,
	"number" integer NOT NULL,
	"markdown" text NOT NULL,
	"citations" jsonb NOT NULL,
	"manifest" jsonb NOT NULL,
	"rulesVersion" text NOT NULL,
	"period_start" timestamp with time zone NOT NULL,
	"period_end" timestamp with time zone NOT NULL,
	"actor" text NOT NULL,
	"connectionId" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspaceId" text NOT NULL,
	"weekStart" date NOT NULL,
	"timezone" text NOT NULL,
	"currentVersionId" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"workspaceId" text NOT NULL,
	"weekStart" date NOT NULL,
	"timezone" text NOT NULL,
	"period_start" timestamp with time zone NOT NULL,
	"period_end" timestamp with time zone NOT NULL,
	"manifest" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workspaces" (
	"id" text PRIMARY KEY NOT NULL,
	"ownerId" text NOT NULL,
	"timezone" text DEFAULT 'Asia/Shanghai' NOT NULL,
	CONSTRAINT "workspaces_ownerId_unique" UNIQUE("ownerId")
);
--> statement-breakpoint
ALTER TABLE "annotations" ADD CONSTRAINT "annotations_experienceId_experiences_id_fk" FOREIGN KEY ("experienceId") REFERENCES "public"."experiences"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "connections" ADD CONSTRAINT "connections_workspaceId_workspaces_id_fk" FOREIGN KEY ("workspaceId") REFERENCES "public"."workspaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_versionId_experience_versions_id_fk" FOREIGN KEY ("versionId") REFERENCES "public"."experience_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experience_versions" ADD CONSTRAINT "experience_versions_experienceId_experiences_id_fk" FOREIGN KEY ("experienceId") REFERENCES "public"."experiences"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experience_versions" ADD CONSTRAINT "experience_versions_projectId_projects_id_fk" FOREIGN KEY ("projectId") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experience_versions" ADD CONSTRAINT "experience_versions_connectionId_connections_id_fk" FOREIGN KEY ("connectionId") REFERENCES "public"."connections"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "experiences" ADD CONSTRAINT "experiences_workspaceId_workspaces_id_fk" FOREIGN KEY ("workspaceId") REFERENCES "public"."workspaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_workspaceId_workspaces_id_fk" FOREIGN KEY ("workspaceId") REFERENCES "public"."workspaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipts" ADD CONSTRAINT "receipts_workspaceId_workspaces_id_fk" FOREIGN KEY ("workspaceId") REFERENCES "public"."workspaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_inputs" ADD CONSTRAINT "report_inputs_reportVersionId_report_versions_id_fk" FOREIGN KEY ("reportVersionId") REFERENCES "public"."report_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_versions" ADD CONSTRAINT "report_versions_reportId_reports_id_fk" FOREIGN KEY ("reportId") REFERENCES "public"."reports"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "report_versions" ADD CONSTRAINT "report_versions_connectionId_connections_id_fk" FOREIGN KEY ("connectionId") REFERENCES "public"."connections"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_workspaceId_workspaces_id_fk" FOREIGN KEY ("workspaceId") REFERENCES "public"."workspaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "snapshots" ADD CONSTRAINT "snapshots_workspaceId_workspaces_id_fk" FOREIGN KEY ("workspaceId") REFERENCES "public"."workspaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "connection_identity" ON "connections" USING btree ("workspaceId","issuer","subject","clientId");--> statement-breakpoint
CREATE UNIQUE INDEX "experience_version_number" ON "experience_versions" USING btree ("experienceId","number");--> statement-breakpoint
CREATE UNIQUE INDEX "experience_version_pair" ON "experience_versions" USING btree ("experienceId","id");--> statement-breakpoint
CREATE INDEX "experiences_workspace" ON "experiences" USING btree ("workspaceId");--> statement-breakpoint
CREATE UNIQUE INDEX "project_name" ON "projects" USING btree ("workspaceId","name");--> statement-breakpoint
CREATE UNIQUE INDEX "receipt_submission" ON "receipts" USING btree ("workspaceId","actorKey","operation","submissionId");--> statement-breakpoint
CREATE UNIQUE INDEX "report_input_unique" ON "report_inputs" USING btree ("reportVersionId","versionId");--> statement-breakpoint
CREATE UNIQUE INDEX "report_version_number" ON "report_versions" USING btree ("reportId","number");--> statement-breakpoint
CREATE UNIQUE INDEX "report_version_pair" ON "report_versions" USING btree ("reportId","id");--> statement-breakpoint
CREATE UNIQUE INDEX "report_week" ON "reports" USING btree ("workspaceId","weekStart","timezone");--> statement-breakpoint
ALTER TABLE experiences ADD CONSTRAINT experience_current_version FOREIGN KEY (id, "currentVersionId") REFERENCES experience_versions("experienceId", id) DEFERRABLE INITIALLY DEFERRED;
--> statement-breakpoint
ALTER TABLE reports ADD CONSTRAINT report_current_version FOREIGN KEY (id, "currentVersionId") REFERENCES report_versions("reportId", id) DEFERRABLE INITIALLY DEFERRED;
--> statement-breakpoint
CREATE FUNCTION reject_history_mutation() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'immutable history'; END; $$;
--> statement-breakpoint
CREATE TRIGGER immutable_experience_version BEFORE UPDATE OR DELETE ON experience_versions FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
--> statement-breakpoint
CREATE TRIGGER immutable_evidence BEFORE UPDATE OR DELETE ON evidence FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
--> statement-breakpoint
CREATE TRIGGER immutable_annotation BEFORE UPDATE OR DELETE ON annotations FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
--> statement-breakpoint
CREATE TRIGGER immutable_report_version BEFORE UPDATE OR DELETE ON report_versions FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
--> statement-breakpoint
CREATE TRIGGER immutable_report_inputs BEFORE UPDATE OR DELETE ON report_inputs FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
--> statement-breakpoint
ALTER TABLE "report_inputs" ADD CONSTRAINT "report_inputs_experienceId_versionId_experience_versions_experienceId_id_fk" FOREIGN KEY ("experienceId","versionId") REFERENCES "public"."experience_versions"("experienceId","id") ON DELETE no action ON UPDATE no action;