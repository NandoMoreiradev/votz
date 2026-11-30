-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'REPORT_INVITED';

-- CreateSequence & AddColumn for protocol_number (chronological backfill for existing rows)
CREATE SEQUENCE IF NOT EXISTS "reports_protocol_number_seq";

ALTER TABLE "reports" ADD COLUMN IF NOT EXISTS "protocol_number" INTEGER;

-- Backfill existing reports in chronological order (createdAt, id) so historical tickets are sequential
WITH ordered AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY "createdAt" ASC, id ASC) AS seq
  FROM "reports"
  WHERE "protocol_number" IS NULL
),
base AS (
  SELECT COALESCE(MAX("protocol_number"), 0) AS max_num FROM "reports"
)
UPDATE "reports" r
SET "protocol_number" = base.max_num + ordered.seq
FROM ordered, base
WHERE r.id = ordered.id;

SELECT setval(
  '"reports_protocol_number_seq"',
  GREATEST((SELECT COALESCE(MAX("protocol_number"), 0) FROM "reports"), 1),
  (SELECT COUNT(*) > 0 FROM "reports")
);

ALTER TABLE "reports"
  ALTER COLUMN "protocol_number" SET DEFAULT nextval('"reports_protocol_number_seq"'),
  ALTER COLUMN "protocol_number" SET NOT NULL;

ALTER SEQUENCE "reports_protocol_number_seq" OWNED BY "reports"."protocol_number";

CREATE UNIQUE INDEX IF NOT EXISTS "reports_protocol_number_key" ON "reports"("protocol_number");

-- CreateTable: report_invitations
CREATE TABLE IF NOT EXISTS "report_invitations" (
    "id" TEXT NOT NULL,
    "report_id" TEXT NOT NULL,
    "org_type" "FollowerActorType" NOT NULL,
    "org_id" TEXT NOT NULL,
    "invited_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_invitations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "report_invitations_report_id_org_type_org_id_key"
  ON "report_invitations"("report_id", "org_type", "org_id");

CREATE INDEX IF NOT EXISTS "report_invitations_org_type_org_id_created_at_idx"
  ON "report_invitations"("org_type", "org_id", "created_at");

CREATE INDEX IF NOT EXISTS "report_invitations_report_id_idx"
  ON "report_invitations"("report_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'report_invitations_report_id_fkey'
  ) THEN
    ALTER TABLE "report_invitations"
      ADD CONSTRAINT "report_invitations_report_id_fkey"
      FOREIGN KEY ("report_id") REFERENCES "reports"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
