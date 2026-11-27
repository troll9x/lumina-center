import { DatabaseSync, backup } from "node:sqlite";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { today } from "../src/utils.ts";

export const id = (prefix) => `${prefix}-${randomUUID()}`;
export const timestamp = () => new Date().toISOString();
export function emptyState() {
  return {
    version: 2,
    ops: {
      students: [],
      teachers: [],
      users: [],
      subjects: [],
      courses: [],
      enrollments: [],
      lessons: [],
      attendance: [],
      checkins: [],
      invoices: [],
      receipts: [],
      payrolls: [],
      expenses: [],
      drafts: [],
      tasks: [],
      messages: [],
      audit: [],
      settings: { discountRate: 0, reserveRate: 0 },
      revision: 0,
      seedDate: today(),
    },
    warehouse: null,
  };
}
export function openDatabase(path) {
  if (path !== ":memory:")
    mkdirSync(dirname(resolve(path)), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(
    "PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;",
  );
  db.exec(
    "CREATE TABLE IF NOT EXISTS schema_migrations(name TEXT PRIMARY KEY, applied_at TEXT NOT NULL) STRICT",
  );
  const folder = fileURLToPath(new URL("./migrations/", import.meta.url));
  for (const name of readdirSync(folder)
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    if (db.prepare("SELECT 1 FROM schema_migrations WHERE name=?").get(name))
      continue;
    transaction(db, () => {
      db.exec(readFileSync(join(folder, name), "utf8"));
      db.prepare("INSERT INTO schema_migrations VALUES(?,?)").run(
        name,
        timestamp(),
      );
    });
  }
  return db;
}
export function transaction(db, run) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = run();
    db.exec("COMMIT");
    return result;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
export function readState(db, branch) {
  const row = db
    .prepare("SELECT data FROM branch_state WHERE branch_id=?")
    .get(branch);
  if (!row) throw new Error("Không tìm thấy cơ sở.");
  return JSON.parse(row.data);
}
export function writeState(db, branch, state) {
  for (const i of state.ops.invoices)
    db.prepare(
      "INSERT INTO invoice_index VALUES(?,?,?,?,?) ON CONFLICT(branch_id,id) DO UPDATE SET amount=excluded.amount",
    ).run(
      branch,
      i.id,
      i.enrollmentId + (i.period ? ":" + i.period : ""),
      i.studentId,
      i.amount,
    );
  for (const r of state.ops.receipts)
    db.prepare("INSERT OR IGNORE INTO receipt_index VALUES(?,?,?,?,?)").run(
      branch,
      r.id,
      r.invoiceId,
      r.amount,
      JSON.stringify(r),
    );
  for (const e of state.ops.expenses.filter((e) => e.payrollId))
    db.prepare("INSERT OR IGNORE INTO payroll_expense_index VALUES(?,?,?)").run(
      branch,
      e.payrollId,
      e.id,
    );
  for (const m of state.ops.messages)
    db.prepare(
      "INSERT OR IGNORE INTO outbox(id,branch_id,student_id,type,content,created_at,status,channel) VALUES(?,?,?,?,?,?,?,?)",
    ).run(
      m.id,
      branch,
      m.studentId,
      m.type,
      m.content,
      m.created,
      state.ops.students.find((s) => s.id === m.studentId)?.guardianConsent
        ?.granted
        ? "pending_configuration"
        : "awaiting_consent",
      state.ops.students.find((s) => s.id === m.studentId)?.contactChannel ||
        "zalo",
    );
  db.prepare("UPDATE branch_state SET revision=?,data=? WHERE branch_id=?").run(
    state.ops.revision,
    JSON.stringify(state),
    branch,
  );
}
export function audit(db, branch, user, action, detail = "") {
  db.prepare("INSERT INTO audit_log VALUES(?,?,?,?,?,?)").run(
    id("audit"),
    branch,
    user,
    action,
    detail,
    timestamp(),
  );
}
export async function backupDatabase(db, target) {
  mkdirSync(dirname(resolve(target)), { recursive: true });
  await backup(db, target);
}
