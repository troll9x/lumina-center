import { createHash } from "node:crypto";
import { id, timestamp } from "./database.mjs";
import { ensure, today } from "../src/utils.ts";
import { applyAction } from "../src/domain.ts";
import {
  invoiceBalance,
  operationalFacts,
  profitSummary,
} from "../src/finance.ts";
import { transferReference, directAnalysis } from "../src/directReports.ts";
import { careSteps, saveCarePlan } from "../src/agent.ts";

export const presentationActions = [
  "careSchedule",
  "linkMember",
  "contribution",
  "prepareDistribution",
  "refreshDistribution",
  "confirmShare",
  "finalizeDistribution",
  "lockPeriod",
  "requestReopen",
  "approveReopen",
  "attachEvidence",
  "importBankStatement",
  "postBankMatch",
  "guardianConsent",
];
const period = (p) => {
  ensure(/^\d{4}-(0[1-9]|1[0-2])$/.test(p), "Kỳ cần dạng YYYY-MM.");
  return p;
};
const text = (s) => {
  ensure(
    typeof s === "string" && s.trim() && s.length <= 2500,
    "Nhập lý do/nội dung hợp lệ.",
  );
  return s.trim();
};
const amount = (n) => {
  ensure(
    Number.isSafeInteger(+n) && +n > 0,
    "Số tiền phải là số nguyên dương.",
  );
  return +n;
};
const validDate = (d) => {
  ensure(
    /^\d{4}-\d{2}-\d{2}$/.test(d) &&
      new Date(d + "T12:00:00Z").toISOString().slice(0, 10) === d,
    "Ngày không hợp lệ.",
  );
  return d;
};
export function signer(db, branch, actor) {
  ensure(
    db.prepare("SELECT signer_account_id FROM branches WHERE id=?").get(branch)
      ?.signer_account_id === actor.account_id,
    "Chỉ tài khoản được chỉ định là người đứng tên được thực hiện bước này.",
  );
}
export function unlocked(db, branch, date) {
  const p = period(String(date).slice(0, 7));
  ensure(
    db
      .prepare("SELECT status FROM period_locks WHERE branch_id=? AND period=?")
      .get(branch, p)?.status !== "locked",
    `Kỳ ${p} đã khóa sổ. Cần người đứng tên duyệt mở lại trước khi ghi/sửa.`,
  );
}
export function checkPeriod(db, branch, action, p, state) {
  let dates = [];
  const o = state.ops;
  if (["payment", "expense", "recognition", "reconciliation"].includes(action))
    dates = [p.date || today()];
  if (
    ["checkin", "attendance", "reschedule", "substitute", "bookRoom"].includes(
      action,
    )
  ) {
    const l = o.lessons.find((l) => l.id === p.lessonId);
    if (l) dates.push(l.date);
    if (action === "checkin") dates.push(today());
    if (p.date) dates.push(p.date);
  }
  if (["createPayroll", "createStaffPayroll"].includes(action))
    dates.push((p.month || p.period) + "-01");
  if (["approvePayroll", "payPayroll"].includes(action)) {
    const pay = o.payrolls.find((x) => x.id === p.id);
    if (pay) dates.push(pay.month + "-01");
  }
  if (["approveStaffPayroll", "payStaffPayroll"].includes(action)) {
    const pay = db
      .prepare("SELECT period FROM staff_payrolls WHERE id=? AND branch_id=?")
      .get(p.id, branch);
    if (pay) dates.push(pay.period + "-01");
  }
  if (["approveAdjustment", "adjustment"].includes(action)) {
    dates.push(today());
    const a =
      action === "approveAdjustment"
        ? db
            .prepare(
              "SELECT invoice_id FROM adjustments WHERE id=? AND branch_id=?",
            )
            .get(p.id, branch)
        : null;
    const inv = o.invoices.find((i) => i.id === (a?.invoice_id || p.invoiceId));
    if (inv) dates.push(inv.created);
  }
  if (
    ["student", "enroll", "openCourse", "billMonth", "lifecycle"].includes(
      action,
    )
  )
    dates.push(today());
  if (action === "billMonth") dates.push(p.period + "-01");
  for (const d of dates) unlocked(db, branch, d);
}
export function presentationSnapshot(db, branch, state, actor) {
  const periods = db
    .prepare(
      "SELECT * FROM profit_periods WHERE branch_id=? ORDER BY period DESC",
    )
    .all(branch)
    .map((p) => ({
      ...p,
      allocations: JSON.parse(p.allocations),
      history: db
        .prepare(
          "SELECT * FROM profit_revisions WHERE period_id=? ORDER BY revision DESC",
        )
        .all(p.id)
        .map((r) => ({ ...r, snapshot: JSON.parse(r.snapshot) })),
      confirmations: db
        .prepare("SELECT * FROM profit_confirmations WHERE period_id=?")
        .all(p.id),
    }));
  return {
    analysis: directAnalysis(state.ops),
    profitPeriods: periods,
    locks: db
      .prepare(
        "SELECT * FROM period_locks WHERE branch_id=? ORDER BY period DESC",
      )
      .all(branch),
    reopenRequests: db
      .prepare(
        "SELECT * FROM reopen_requests WHERE branch_id=? ORDER BY created_at DESC",
      )
      .all(branch),
    contributions: db
      .prepare(
        "SELECT * FROM contributions WHERE branch_id=? ORDER BY created_at DESC",
      )
      .all(branch),
    evidence: db
      .prepare(
        "SELECT id,expense_id,filename,mime,size,created_at FROM evidence WHERE branch_id=? ORDER BY created_at DESC",
      )
      .all(branch),
    bankRows: db
      .prepare(
        "SELECT * FROM bank_statement_rows WHERE branch_id=? ORDER BY received_date DESC",
      )
      .all(branch),
  };
}
export function runPresentation({
  db,
  branch,
  actor,
  state,
  action,
  p,
  records,
}) {
  const o = state.ops;
  if (action === "careSchedule") {
    ensure(
      ["yes", "no"].includes(p.enabled),
      "Chọn bật hoặc tắt lịch chăm sóc.",
    );
    db.prepare("UPDATE branches SET care_enabled=? WHERE id=?").run(
      p.enabled === "yes" ? 1 : 0,
      branch,
    );
    return {
      state,
      value: p.enabled === "yes" ? "Bật lịch mỗi tuần" : "Tắt lịch mỗi tuần",
    };
  }
  const remember = (key) => {
    const row = db.prepare("SELECT * FROM profit_periods WHERE id=?").get(key);
    db.prepare("INSERT INTO profit_revisions VALUES(?,?,?,?,?)").run(
      key,
      row.revision,
      JSON.stringify(row),
      actor.account_id,
      timestamp(),
    );
  };
  if (action === "linkMember") {
    const member = records(db, branch, "member").find(
      (m) => m.id === p.memberId,
    );
    ensure(member, "Chọn thành viên hiện tại.");
    ensure(
      db
        .prepare("SELECT 1 FROM grants WHERE branch_id=? AND account_id=?")
        .get(branch, p.accountId),
      "Tài khoản không thuộc cơ sở.",
    );
    ensure(
      !records(db, branch, "member").some(
        (m) => m.id !== member.id && m.accountId === p.accountId,
      ),
      "Tài khoản đã gắn thành viên khác.",
    );
    if (p.teacherId)
      ensure(
        o.teachers.some((t) => t.id === p.teacherId),
        "Giáo viên không thuộc cơ sở.",
      );
    const { id: old, createdAt, ...rest } = member,
      key = id("member");
    db.prepare("INSERT INTO records VALUES(?,?,?,?,?,?)").run(
      key,
      branch,
      "member",
      JSON.stringify({
        ...rest,
        accountId: p.accountId,
        teacherId: p.teacherId || "",
        supersedes: old,
      }),
      actor.account_id,
      timestamp(),
    );
    return { state, value: key };
  }
  if (action === "guardianConsent") {
    const s = o.students.find((s) => s.id === p.studentId);
    ensure(s, "Học viên không tồn tại.");
    ensure(
      ["zalo", "sms", "paper"].includes(p.channel),
      "Chọn kênh Zalo, SMS hoặc phiếu giấy.",
    );
    ensure(
      p.consent === "yes" || p.consent === "no",
      "Chọn đồng ý hoặc chưa đồng ý.",
    );
    s.contactChannel = p.channel;
    s.guardianConsent = {
      granted: p.consent === "yes",
      guardian: text(p.guardian),
      purpose: text(p.purpose),
      recordedAt: timestamp(),
      recordedBy: actor.account_id,
    };
    o.revision++;
    return { state, value: s.id };
  }
  if (action === "contribution") {
    ensure(
      records(db, branch, "member").some((m) => m.id === p.memberId),
      "Chọn thành viên hiện tại.",
    );
    ensure(
      ["capital", "labor"].includes(p.kind),
      "Chọn góp vốn hoặc góp công.",
    );
    const percent = Number(p.percent);
    ensure(
      Number.isFinite(percent) && percent >= 0 && percent <= 100,
      "Tỷ lệ thỏa thuận từ 0 đến 100.",
    );
    const key = id("contribution");
    db.prepare("INSERT INTO contributions VALUES(?,?,?,?,?,?,?,?,?,?)").run(
      key,
      branch,
      p.memberId,
      p.kind,
      amount(p.amount),
      percent,
      validDate(p.date),
      text(p.terms),
      actor.account_id,
      timestamp(),
    );
    return { state, value: key };
  }
  if (action === "prepareDistribution" || action === "refreshDistribution") {
    const previous =
      action === "refreshDistribution"
        ? db
            .prepare("SELECT * FROM profit_periods WHERE id=? AND branch_id=?")
            .get(p.id, branch)
        : null;
    if (action === "refreshDistribution") {
      signer(db, branch, actor);
      ensure(previous, "Kỳ chia không tồn tại.");
      ensure(
        previous.status === "awaiting_confirmation" ||
          db
            .prepare(
              "SELECT status FROM period_locks WHERE branch_id=? AND period=?",
            )
            .get(branch, previous.period)?.status === "open",
        "Kỳ đã chốt chỉ được lập lại sau khi có duyệt mở sổ.",
      );
    }
    const m = period(previous?.period || p.period);
    unlocked(db, branch, m + "-01");
    ensure(m <= today().slice(0, 7), "Không lập kỳ tương lai.");
    const agreement = records(db, branch, "agreement")
      .filter((a) => a.effective <= today())
      .sort((a, b) => b.effective.localeCompare(a.effective))[0];
    ensure(agreement, "Cần thỏa thuận phân chia có hiệu lực.");
    const members = records(db, branch, "member", true);
    const summary = profitSummary(
      operationalFacts(o),
      o.courses,
      o.lessons,
      m,
      o.settings.reserveRate,
    );
    const allocations = agreement.benefits.map((b) => {
      let member = members.find((x) => x.id === b.memberId);
      while (member && members.some((x) => x.supersedes === member.id))
        member = members.find((x) => x.supersedes === member.id);
      ensure(
        member?.accountId,
        "Mỗi thành viên hưởng lợi cần được liên kết tài khoản để xác nhận.",
      );
      return {
        memberId: b.memberId,
        name: member.name,
        accountId: member.accountId,
        percent: b.percent,
        amount: Math.floor((summary.distributable * b.percent) / 100),
      };
    });
    const key = id("profit");
    const assigned = allocations.reduce((s, a) => s + a.amount, 0);
    if (previous) {
      db.prepare(
        "UPDATE profit_periods SET status='awaiting_confirmation',confirmed_at=NULL,income=?,expenses=?,profit=?,reserve=?,distributable=?,remainder=?,allocations=?,revision=revision+1 WHERE id=?",
      ).run(
        summary.income,
        summary.expenses,
        summary.net,
        summary.reserve,
        summary.distributable,
        summary.distributable - assigned,
        JSON.stringify(allocations),
        previous.id,
      );
      remember(previous.id);
      return { state, value: previous.id };
    }
    db.prepare(
      "INSERT INTO profit_periods(id,branch_id,period,income,expenses,profit,reserve,distributable,remainder,allocations,status,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,'awaiting_confirmation',?,?)",
    ).run(
      key,
      branch,
      m,
      summary.income,
      summary.expenses,
      summary.net,
      summary.reserve,
      summary.distributable,
      summary.distributable - assigned,
      JSON.stringify(allocations),
      actor.account_id,
      timestamp(),
    );
    remember(key);
    return { state, value: key };
  }
  if (action === "confirmShare") {
    const share = db
      .prepare("SELECT * FROM profit_periods WHERE id=? AND branch_id=?")
      .get(p.id, branch);
    ensure(
      share && share.status === "awaiting_confirmation",
      "Kỳ không còn chờ xác nhận.",
    );
    const allocation = JSON.parse(share.allocations).find(
      (a) => a.accountId === actor.account_id,
    );
    ensure(allocation, "Bạn không được xác nhận thay thành viên khác.");
    db.prepare("INSERT INTO profit_confirmations VALUES(?,?,?,?,?,?)").run(
      share.id,
      allocation.memberId,
      actor.account_id,
      text(p.note),
      timestamp(),
      share.revision,
    );
    return { state, value: share.id };
  }
  if (action === "finalizeDistribution") {
    signer(db, branch, actor);
    const share = db
      .prepare("SELECT * FROM profit_periods WHERE id=? AND branch_id=?")
      .get(p.id, branch);
    ensure(
      share && share.status === "awaiting_confirmation",
      "Kỳ không còn chờ xác nhận.",
    );
    unlocked(db, branch, share.period + "-01");
    const allocations = JSON.parse(share.allocations),
      confirmed = db
        .prepare(
          "SELECT member_id FROM profit_confirmations WHERE period_id=? AND revision=?",
        )
        .all(share.id, share.revision);
    ensure(
      allocations.every((a) =>
        confirmed.some((c) => c.member_id === a.memberId),
      ),
      "Chưa đủ xác nhận của các thành viên.",
    );
    const latest = profitSummary(
      operationalFacts(o),
      o.courses,
      o.lessons,
      share.period,
      o.settings.reserveRate,
    );
    ensure(
      latest.income === share.income &&
        latest.expenses === share.expenses &&
        latest.reserve === share.reserve,
      "Thu chi hoặc dự phòng đã thay đổi. Cần đối chiếu trước khi xác nhận kỳ chia.",
    );
    db.prepare(
      "UPDATE profit_periods SET status='confirmed',confirmed_at=? WHERE id=?",
    ).run(timestamp(), share.id);
    return { state, value: share.id };
  }
  if (action === "lockPeriod") {
    signer(db, branch, actor);
    const m = period(p.period);
    ensure(m <= today().slice(0, 7), "Không khóa kỳ tương lai.");
    ensure(
      db
        .prepare(
          "SELECT status FROM period_locks WHERE branch_id=? AND period=?",
        )
        .get(branch, m)?.status !== "locked",
      "Kỳ đã khóa.",
    );
    ensure(
      !db
        .prepare(
          "SELECT 1 FROM profit_periods WHERE branch_id=? AND period=? AND status='awaiting_confirmation'",
        )
        .get(branch, m),
      "Kỳ chia đang chờ xác nhận; cần hoàn tất trước khi khóa.",
    );
    db.prepare(
      "INSERT INTO period_locks VALUES(?,?,'locked',?,?,?) ON CONFLICT(branch_id,period) DO UPDATE SET status='locked',reason=excluded.reason,actor_id=excluded.actor_id,changed_at=excluded.changed_at",
    ).run(branch, m, text(p.reason), actor.account_id, timestamp());
    return { state, value: m };
  }
  if (action === "requestReopen") {
    const m = period(p.period);
    ensure(
      db
        .prepare(
          "SELECT status FROM period_locks WHERE branch_id=? AND period=?",
        )
        .get(branch, m)?.status === "locked",
      "Kỳ chưa bị khóa.",
    );
    ensure(
      !db
        .prepare(
          "SELECT 1 FROM reopen_requests WHERE branch_id=? AND period=? AND status='pending'",
        )
        .get(branch, m),
      "Đã có đề nghị đang chờ.",
    );
    const key = id("reopen");
    db.prepare(
      "INSERT INTO reopen_requests VALUES(?,?,?,?,?,'pending',NULL,?)",
    ).run(key, branch, m, text(p.reason), actor.account_id, timestamp());
    return { state, value: key };
  }
  if (action === "approveReopen") {
    signer(db, branch, actor);
    const r = db
      .prepare("SELECT * FROM reopen_requests WHERE id=? AND branch_id=?")
      .get(p.id, branch);
    ensure(r?.status === "pending", "Đề nghị không còn chờ.");
    db.prepare(
      "UPDATE reopen_requests SET status='approved',approved_by=? WHERE id=?",
    ).run(actor.account_id, r.id);
    db.prepare(
      "UPDATE period_locks SET status='open',actor_id=?,changed_at=? WHERE branch_id=? AND period=?",
    ).run(actor.account_id, timestamp(), branch, r.period);
    return { state, value: r.id };
  }
  if (action === "attachEvidence") {
    const expense = o.expenses.find((e) => e.id === p.expenseId);
    ensure(expense, "Khoản chi không tồn tại.");
    unlocked(db, branch, expense.date);
    ensure(
      typeof p.base64 === "string" && p.base64.length <= 4194304,
      "Ảnh không quá 3 MiB.",
    );
    const bytes = Buffer.from(p.base64, "base64");
    ensure(
      bytes.length > 0 && bytes.length <= 3145728,
      "Ảnh không hợp lệ hoặc quá lớn.",
    );
    const valid =
      (p.mime === "image/png" &&
        bytes
          .subarray(0, 8)
          .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
      (p.mime === "image/jpeg" &&
        bytes[0] === 255 &&
        bytes[1] === 216 &&
        bytes[2] === 255) ||
      (p.mime === "image/webp" &&
        bytes.subarray(0, 4).toString() === "RIFF" &&
        bytes.subarray(8, 12).toString() === "WEBP");
    ensure(valid, "Chỉ nhận PNG, JPEG hoặc WebP đúng định dạng.");
    const key = id("evidence");
    db.prepare("INSERT INTO evidence VALUES(?,?,?,?,?,?,?,?,?,?)").run(
      key,
      branch,
      expense.id,
      text(p.filename).replace(/[\\/]/g, "_"),
      p.mime,
      createHash("sha256").update(bytes).digest("hex"),
      bytes,
      bytes.length,
      actor.account_id,
      timestamp(),
    );
    return { state, value: key };
  }
  if (action === "importBankStatement") {
    ensure(
      Array.isArray(p.rows) && p.rows.length > 0 && p.rows.length <= 300,
      "Mỗi lần nhập từ 1 đến 300 dòng sao kê.",
    );
    let count = 0;
    for (const row of p.rows) {
      const reference = text(row.reference),
        d = validDate(row.date),
        value = amount(row.amount),
        description = text(row.description);
      ensure(d <= today(), "Ngày giao dịch không sau hôm nay.");
      const existing = db
        .prepare(
          "SELECT * FROM bank_statement_rows WHERE branch_id=? AND reference=?",
        )
        .get(branch, reference);
      if (existing) {
        ensure(
          existing.amount === value &&
            existing.description === description &&
            existing.received_date === d,
          "Mã sao kê trùng nhưng nội dung khác.",
        );
        continue;
      }
      const matches = o.invoices.filter((i) =>
        new RegExp(
          "(^|[^A-Z0-9])" + transferReference(i.id) + "(?=$|[^A-Z0-9])",
        ).test(description.toUpperCase()),
      );
      const match =
        matches.length === 1 && invoiceBalance(o, matches[0]) >= value
          ? matches[0].id
          : null;
      db.prepare(
        "INSERT INTO bank_statement_rows VALUES(?,?,?,?,?,?,?,NULL,?,?)",
      ).run(
        id("statement"),
        branch,
        reference,
        d,
        value,
        description,
        match,
        actor.account_id,
        timestamp(),
      );
      count++;
    }
    return { state, value: `${count} dòng sao kê mới` };
  }
  if (action === "postBankMatch") {
    const row = db
      .prepare("SELECT * FROM bank_statement_rows WHERE id=? AND branch_id=?")
      .get(p.id, branch);
    ensure(
      row && !row.receipt_id && row.matched_invoice_id,
      "Dòng sao kê chưa khớp hoặc đã ghi thu.",
    );
    unlocked(db, branch, row.received_date);
    ensure(
      !db
        .prepare(
          "SELECT 1 FROM payment_references WHERE branch_id=? AND reference=?",
        )
        .get(branch, row.reference),
      "Giao dịch đã được ghi nhận trước đó.",
    );
    const result = applyAction(state, actor.account_id, "payment", {
      invoiceId: row.matched_invoice_id,
      amount: row.amount,
      method: "Chuyển khoản",
    });
    result.state.ops.receipts.find((r) => r.id === result.value).date =
      row.received_date;
    db.prepare("UPDATE bank_statement_rows SET receipt_id=? WHERE id=?").run(
      result.value,
      row.id,
    );
    return {
      state: result.state,
      value: result.value,
      reference: row.reference,
    };
  }
  return null;
}
export function runDirectCare(state) {
  let next = { ...state, warehouse: directAnalysis(state.ops) };
  for (const step of careSteps(next.warehouse, true))
    if (step.plan) next = saveCarePlan(next, step.plan);
  next.warehouse = null;
  return next;
}
