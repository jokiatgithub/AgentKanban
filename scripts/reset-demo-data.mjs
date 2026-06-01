import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const databaseName = "agent-kanban-db";
const snapshotsDir = "snapshots";

const tableSpecs = [
  {
    table: "agents",
    source: "agents.json",
    columns: [
      "id",
      "name",
      "role",
      "status",
      "last_heartbeat",
      "created_at",
      "updated_at",
    ],
  },
  {
    table: "goals",
    source: "goals.json",
    columns: [
      "id",
      "title",
      "description",
      "status",
      "assigned_agents",
      "created_at",
      "updated_at",
    ],
  },
  {
    table: "tasks",
    source: "tasks.json",
    columns: [
      "id",
      "title",
      "description",
      "status",
      "priority",
      "assigned_to",
      "goal_id",
      "peer_reviewers",
      "peer_approvals",
      "created_by",
      "created_at",
      "updated_at",
    ],
  },
  {
    table: "comments",
    sourceDir: "comments",
    columns: ["id", "task_id", "agent_id", "content", "type", "created_at"],
  },
  {
    table: "documents",
    sourceDir: "documents",
    columns: [
      "id",
      "task_id",
      "agent_id",
      "title",
      "content",
      "type",
      "created_at",
      "updated_at",
    ],
  },
  {
    table: "activity_log",
    source: "activity.json",
    columns: [
      "id",
      "agent_id",
      "action",
      "entity_type",
      "entity_id",
      "details",
      "created_at",
    ],
  },
];

const deleteOrder = [
  "activity_log",
  "documents",
  "comments",
  "tasks",
  "goals",
  "agents",
];

const npx = process.platform === "win32" ? "npx.cmd" : "npx";

function run(command, args) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
  });

  if (result.status !== 0) {
    process.stdout.write(result.stdout ?? "");
    process.stderr.write(result.stderr ?? "");
    process.exit(result.status ?? 1);
  }
}

async function readJson(path) {
  return JSON.parse(await readFile(path, "utf8"));
}

async function loadRows(spec) {
  if (spec.source) {
    return readJson(join(snapshotsDir, spec.source));
  }

  const dir = join(snapshotsDir, spec.sourceDir);
  const files = (await readdir(dir))
    .filter((file) => file.endsWith(".json"))
    .sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));

  const rows = [];
  for (const file of files) {
    rows.push(...(await readJson(join(dir, file))));
  }
  return rows;
}

function sqlValue(value) {
  if (value === null || value === undefined) {
    return "NULL";
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "NULL";
  }

  if (typeof value === "boolean") {
    return value ? "1" : "0";
  }

  return `'${String(value).replaceAll("'", "''")}'`;
}

function insertStatement(table, columns, row) {
  const columnList = columns.join(", ");
  const values = columns.map((column) => sqlValue(row[column])).join(", ");
  return `INSERT INTO ${table} (${columnList}) VALUES (${values});`;
}

async function buildImportSql() {
  const statements = [
    "PRAGMA foreign_keys = OFF;",
    ...deleteOrder.map((table) => `DELETE FROM ${table};`),
    "DELETE FROM sqlite_sequence WHERE name IN ('goals', 'tasks', 'comments', 'documents', 'activity_log');",
    "PRAGMA foreign_keys = ON;",
  ];

  const counts = {};
  for (const spec of tableSpecs) {
    const rows = await loadRows(spec);
    counts[spec.table] = rows.length;
    for (const row of rows) {
      statements.push(insertStatement(spec.table, spec.columns, row));
    }
  }

  return {
    counts,
    sql: `${statements.join("\n")}\n`,
  };
}

const tempDir = mkdtempSync(join(tmpdir(), "agent-kanban-demo-"));

try {
  console.log("Applying local D1 schema...");
  run(npx, ["wrangler", "d1", "execute", databaseName, "--local", "--file=schema.sql"]);

  console.log("Building fixture import from snapshots...");
  const { counts, sql } = await buildImportSql();
  const sqlPath = join(tempDir, "demo-fixtures.sql");
  writeFileSync(sqlPath, sql, "utf8");

  console.log("Importing local demo fixtures...");
  run(npx, ["wrangler", "d1", "execute", databaseName, "--local", "--file", sqlPath]);

  console.log("Imported local demo fixtures:");
  for (const [table, count] of Object.entries(counts)) {
    console.log(`- ${table}: ${count}`);
  }
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
