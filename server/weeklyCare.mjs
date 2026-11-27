import { transaction, timestamp } from "./database.mjs";
import { execute } from "./service.mjs";
export function careWeek(date = new Date()) {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}
// Local scheduler: one committed run per branch/week. Never sends messages.
export function runWeeklyCare(db, date = new Date()) {
  const week = careWeek(date),
    results = [];
  for (const branch of db
    .prepare("SELECT * FROM branches WHERE care_enabled=1")
    .all()) {
    if (
      db
        .prepare("SELECT 1 FROM care_runs WHERE branch_id=? AND week_start=?")
        .get(branch.id, week)
    )
      continue;
    const actor = db
      .prepare(
        "SELECT * FROM grants WHERE branch_id=? AND account_id=? AND role IN('owner','director','branch_manager')",
      )
      .get(branch.id, branch.signer_account_id);
    if (
      !actor ||
      !db
        .prepare("SELECT 1 FROM accounts WHERE id=? AND active=1")
        .get(actor.account_id)
    )
      continue;
    // execute has its own transaction/idempotency; a restart between these steps is safe.
    execute(db, branch.id, actor, "agent", {}, `weekly-care-${week}`);
    transaction(db, () =>
      db
        .prepare("INSERT OR IGNORE INTO care_runs VALUES(?,?,?)")
        .run(branch.id, week, timestamp()),
    );
    results.push(branch.id);
  }
  return results;
}
export function startWeeklyCare(db) {
  const tick = () => {
    try {
      runWeeklyCare(db);
    } catch (e) {
      console.error("Weekly care failed:", e.message);
    }
  };
  tick();
  const timer = setInterval(tick, 60000);
  timer.unref();
  return () => clearInterval(timer);
}
