/* eslint-disable @typescript-eslint/no-require-imports -- standalone CommonJS script */
// Run only this reviewed migration. Historical migration folders do not match production.
const { PrismaClient } = require("@prisma/client");
const { readFileSync } = require("node:fs");
const db = new PrismaClient();
const sql = readFileSync(
  "prisma/migrations/20261223000000_project_assistant/migration.sql",
  "utf8",
);
async function migrate(tx) {
  await tx.$executeRawUnsafe("SET LOCAL lock_timeout = '5s'");
  await tx.$executeRawUnsafe("SELECT pg_advisory_xact_lock(2026122300)");
  const [state] =
    await tx.$queryRaw`SELECT to_regclass('"AIProjectDraft"') IS NOT NULL AS installed`;
  if (!state.installed) {
    const commands = sql
      .replace(/^--.*$/gm, "")
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);
    if (
      commands.length !== 14 ||
      commands.some(
        (s) =>
          !/^CREATE (UNIQUE INDEX|INDEX|TABLE) |^ALTER TABLE "\w+" ADD (COLUMN|CONSTRAINT) /.test(
            s,
          ),
      )
    )
      throw new Error("Unexpected migration");
    for (const command of commands) await tx.$executeRawUnsafe(command);
  }
  await tx.$executeRawUnsafe(readFileSync("prisma/migrations/20261230020000_project_finances/migration.sql", "utf8"));
  for (const command of readFileSync("prisma/migrations/20261230030000_invoice_evidence/migration.sql", "utf8").split(";").filter(s => s.trim())) await tx.$executeRawUnsafe(command);
  await tx.$executeRawUnsafe(readFileSync("prisma/migrations/20261230040000_invoice_gst/migration.sql", "utf8"));
  const settingsSql = readFileSync(
    "prisma/migrations/20261230010000_client_email_settings/migration.sql",
    "utf8",
  );
  await tx.$executeRawUnsafe(settingsSql);
  // Import the legacy switch only when creating the singleton.
  await tx.clientEmailSettings.upsert({
    where: { id: 1 },
    create: { id: 1, enabled: process.env.HOSTING_CLIENT_EMAILS === "on" },
    update: {},
  });
  const [hosting] = await tx.$queryRawUnsafe(
    "SELECT to_regclass('\"HostingService\"') IS NOT NULL AS installed",
  );
  if (!hosting.installed) {
    const statements = readFileSync(
      "prisma/migrations/20261230000000_hosting/migration.sql",
      "utf8",
    )
      .replace(/^--.*$/gm, "")
      .split(";")
      .map((x) => x.trim())
      .filter(Boolean);
    if (
      statements.length !== 8 ||
      statements.some(
        (x) =>
          !/^(CREATE TABLE|CREATE INDEX|ALTER TABLE) "Hosting(Service|Event)/.test(
            x,
          ),
      )
    )
      throw Error("Unexpected hosting migration");
    for (const sql of statements) await tx.$executeRawUnsafe(sql);
  }
  await tx.$queryRawUnsafe(
    'SELECT s.config, s.revision, e.details FROM "HostingService" s, "HostingEvent" e LIMIT 0',
  );
  const [billing] =
    await tx.$queryRaw`SELECT to_regclass('"InvoiceDocument"') IS NOT NULL AS installed`;
  if (!billing.installed) {
    const migration = readFileSync(
      "prisma/migrations/20261229000000_invoice_documents/migration.sql",
      "utf8",
    );
    for (const statement of migration
      .replace(/^--.*$/gm, "")
      .split(";")
      .map((x) => x.trim())
      .filter(Boolean)) {
      if (
        !/^(CREATE TABLE "InvoiceDocument"|CREATE INDEX "InvoiceDocument_|ALTER TABLE "InvoiceDocument" ADD CONSTRAINT)/.test(
          statement,
        )
      )
        throw new Error("Unexpected invoice migration");
      await tx.$executeRawUnsafe(statement);
    }
  }
  await tx.$queryRaw`SELECT "invoiceId",snapshot,"objectKey",checksum,state FROM "InvoiceDocument" LIMIT 0`;
  await tx.$queryRaw`SELECT t."plannedAmount", t."estimatedHours", t."milestoneId", m.id, d."taskId", a.revision, u.model, p.brief FROM "Task" t, "ProjectMilestone" m, "TaskDependency" d, "AIProjectDraft" a, "AIUsageLog" u, "ProjectTemplate" p LIMIT 0`;
}
db.$transaction(migrate, { timeout: 60000 })
  .then(() => console.log("Project assistant schema verified"))
  .catch((e) => {
    console.error("Project assistant migration failed", e.code, e.meta?.code);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
