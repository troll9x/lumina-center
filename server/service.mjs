import { applyAction, log } from "../src/domain.ts";
import {
  invoiceBalance,
  operationalFacts,
  profitSummary,
} from "../src/finance.ts";
import { ensure, today, monthOffset } from "../src/utils.ts";
import {
  id,
  timestamp,
  readState,
  writeState,
  audit,
  transaction,
  emptyState,
} from "./database.mjs";
import { check, permissions, passwordHash, roleLabels } from "./security.mjs";
import { createHash } from "node:crypto";
import {
  presentationActions,
  runPresentation,
  runDirectCare,
  presentationSnapshot,
  checkPeriod,
} from "./presentation.mjs";
import { loadPresentationDemo } from "./presentationDemo.mjs";

const leadership = ["owner", "director", "branch_manager"];
const numeric = (n, zero = false) => {
  ensure(
    Number.isSafeInteger(+n) && (zero ? +n >= 0 : +n > 0),
    "Số tiền phải là số nguyên hợp lệ.",
  );
  return +n;
};
const text = (s, label) => {
  ensure(
    typeof s === "string" && s.trim() && s.length <= 2500,
    `Nhập ${label} hợp lệ.`,
  );
  return s.trim();
};
const date = (d) => {
  ensure(
    /^\d{4}-\d{2}-\d{2}$/.test(d) &&
      new Date(`${d}T12:00:00Z`).toISOString().slice(0, 10) === d,
    "Ngày không hợp lệ.",
  );
  return d;
};
export function records(db, branch, kind, history = false) {
  const rows = db
    .prepare(
      "SELECT * FROM records WHERE branch_id=? AND kind=? ORDER BY created_at DESC,rowid DESC",
    )
    .all(branch, kind)
    .map((r) => ({ ...JSON.parse(r.data), id: r.id, createdAt: r.created_at }));
  const old = new Set(rows.map((r) => r.supersedes).filter(Boolean));
  return history ? rows : rows.filter((r) => !old.has(r.id));
}
function addRecord(db, branch, account, kind, p) {
  const key = id(kind);
  db.prepare("INSERT INTO records VALUES(?,?,?,?,?,?)").run(
    key,
    branch,
    kind,
    JSON.stringify(p),
    account,
    timestamp(),
  );
  return key;
}
export function createBranch(db, p) {
  const key = id("branch");
  db.prepare(
    "INSERT INTO branches(id,name,address,legal_form,created_at) VALUES(?,?,?,?,?)",
  ).run(
    key,
    text(p.name, "tên cơ sở"),
    String(p.address || ""),
    text(p.legalForm, "loại hình pháp lý"),
    timestamp(),
  );
  db.prepare("INSERT INTO branch_state VALUES(?,?,?)").run(
    key,
    0,
    JSON.stringify(emptyState()),
  );
  return key;
}
export function addAccount(db, actor, branch, p) {
  ensure(actor.role === "owner", "Chỉ chủ sở hữu quản lý tài khoản.");
  ensure(roleLabels[p.role], "Vai trò không hợp lệ.");
  ensure(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email), "Email không hợp lệ.");
  const s = readState(db, branch);
  if (p.role === "teacher")
    ensure(
      s.ops.teachers.some((t) => t.id === p.teacherId),
      "Chọn giáo viên trong cơ sở.",
    );
  if (["parent", "student"].includes(p.role))
    ensure(
      s.ops.students.some((t) => t.id === p.studentId),
      "Chọn học viên trong cơ sở.",
    );
  const key = id("user");
  db.prepare("INSERT INTO accounts VALUES(?,?,?,?,1,?)").run(
    key,
    p.email.toLowerCase(),
    text(p.name, "họ tên"),
    passwordHash(p.password),
    timestamp(),
  );
  db.prepare("INSERT INTO grants VALUES(?,?,?,?,?)").run(
    key,
    branch,
    p.role,
    p.teacherId || null,
    p.studentId || null,
  );
  audit(db, branch, actor.account_id, "Tạo tài khoản", `${key} · ${p.role}`);
  return key;
}
export function actorState(state, actor) {
  const uid = actor.account_id;
  state.ops.users = state.ops.users.filter((u) => u.id !== uid);
  state.ops.users.push({
    id: uid,
    name: actor.name,
    role: actor.role === "teacher" ? "teacher" : "manager",
    ...(actor.teacher_id ? { teacherId: actor.teacher_id } : {}),
  });
  return state;
}
function scopedState(state, actor) {
  const s = structuredClone(state),
    o = s.ops;
  s.warehouse = null;
  o.users = [];
  if (leadership.includes(actor.role)) return s;
  o.audit = [];
  s.warehouse = null;
  if (actor.role === "accountant") return s;
  o.expenses = [];
  o.payrolls = [];
  o.checkins = [];
  o.drafts = [];
  o.tasks = [];
  o.settings = { discountRate: 0, reserveRate: 0 };
  if (actor.role === "admissions") {
    o.receipts = [];
    o.invoices = [];
    o.refunds = [];
    o.teachers = o.teachers.map((t) => ({ ...t, rate: 0, phone: "" }));
    o.messages = [];
    return s;
  }
  let courses = new Set();
  let students = new Set();
  if (actor.role === "teacher") {
    courses = new Set(
      o.courses
        .filter(
          (c) =>
            c.teacherId === actor.teacher_id ||
            o.lessons.some(
              (l) => l.courseId === c.id && l.teacherId === actor.teacher_id,
            ),
        )
        .map((c) => c.id),
    );
    students = new Set(
      o.enrollments
        .filter((e) => courses.has(e.courseId))
        .map((e) => e.studentId),
    );
    o.payrolls = state.ops.payrolls.filter(
      (p) => p.teacherId === actor.teacher_id,
    );
    o.checkins = state.ops.checkins.filter(
      (c) => c.teacherId === actor.teacher_id,
    );
  } else {
    students = new Set([actor.student_id]);
    courses = new Set(
      o.enrollments
        .filter((e) => students.has(e.studentId))
        .map((e) => e.courseId),
    );
  }
  o.students = o.students.filter((s) => students.has(s.id));
  o.courses = o.courses.filter((c) => courses.has(c.id));
  o.lessons = o.lessons.filter((l) => courses.has(l.courseId));
  o.enrollments = o.enrollments.filter(
    (e) => students.has(e.studentId) && courses.has(e.courseId),
  );
  const lessonIds = new Set(o.lessons.map((l) => l.id));
  o.attendance = o.attendance.filter(
    (a) => students.has(a.studentId) && lessonIds.has(a.lessonId),
  );
  o.invoices = o.invoices.filter(
    (i) => students.has(i.studentId) && courses.has(i.courseId),
  );
  const invoices = new Set(o.invoices.map((i) => i.id));
  o.receipts = o.receipts.filter((r) => invoices.has(r.invoiceId));
  o.refunds = (o.refunds || []).filter((r) => invoices.has(r.invoiceId));
  o.messages = o.messages.filter((m) => students.has(m.studentId));
  o.teachers = o.teachers
    .filter(
      (t) =>
        o.courses.some((c) => c.teacherId === t.id) ||
        o.lessons.some((l) => l.teacherId === t.id),
    )
    .map((t) => ({
      ...t,
      rate: t.id === actor.teacher_id ? t.rate : 0,
      phone: "",
    }));
  return s;
}
export function report(state, extra, period) {
  const o = state.ops;
  const within = (d) =>
    period.includes("-Q")
      ? d.startsWith(period.slice(0, 4)) &&
        Math.ceil(Number(d.slice(5, 7)) / 3) === Number(period.at(-1))
      : d.startsWith(period);
  const facts = operationalFacts(o).filter((f) => within(f.date));
  const summary = profitSummary(
    facts,
    o.courses,
    o.lessons.filter((l) => within(l.date)),
    "",
    o.settings.reserveRate,
  );
  const billed = o.invoices
    .filter((i) => within(i.created))
    .reduce((a, i) => a + i.amount, 0);
  const debt = o.invoices.reduce((a, i) => a + invoiceBalance(o, i), 0);
  const overdue = o.invoices
    .filter((i) => i.due < today())
    .reduce((a, i) => a + invoiceBalance(o, i), 0);
  const recognized = (extra.recognition || [])
    .filter((r) => within(r.date))
    .reduce((a, r) => a + r.amount, 0);
  const cashIn = o.receipts
    .filter((r) => within(r.date) && r.method === "Tiền mặt")
    .reduce((a, r) => a + r.amount, 0);
  const refunds = (o.refunds || [])
    .filter((r) => within(r.date))
    .reduce((a, r) => a + r.amount, 0);
  const paid = o.expenses
    .filter((e) => within(e.date) && e.paid)
    .reduce((a, e) => a + e.amount, 0);
  const active = o.students.filter((s) =>
    ["Đang học", "Sắp hết khóa", "Học tiếp"].includes(s.status),
  ).length;
  const newest = extra.agreement
    ?.filter((a) => a.effective <= today())
    .sort((a, b) => b.effective.localeCompare(a.effective))[0];
  const benefits = newest?.benefits || [];
  const distributable = summary.distributable;
  const allFacts = operationalFacts(o);
  const trend = [-2, -1, 0].map((offset) => {
    const month = monthOffset(offset),
      rows = allFacts.filter((f) => f.date.startsWith(month));
    return {
      month,
      income: rows
        .filter((f) => f.kind === "Thu học phí")
        .reduce((sum, f) => sum + f.amount, 0),
      expenses: rows
        .filter((f) => f.kind !== "Thu học phí")
        .reduce((sum, f) => sum + f.amount, 0),
      recognized: (extra.recognition || [])
        .filter((r) => r.date.startsWith(month))
        .reduce((sum, r) => sum + r.amount, 0),
    };
  });
  return {
    ...summary,
    billed,
    debt,
    overdue,
    recognized,
    refunds,
    cashIn,
    paid,
    cashFlow: summary.income - paid,
    accrualProfit: recognized - summary.expenses,
    active,
    activeShare: o.students.length
      ? Math.round((active / o.students.length) * 100)
      : null,
    trend,
    distributable,
    benefits: benefits.map((b) => ({
      ...b,
      amount: Math.floor((distributable * b.percent) / 100),
    })),
  };
}
export function snapshot(db, branch, actor, period = today().slice(0, 7)) {
  ensure(
    /^\d{4}(-(0[1-9]|1[0-2])|-Q[1-4])?$/.test(period),
    "Kỳ cần dạng YYYY, YYYY-MM hoặc YYYY-Q1 đến Q4.",
  );
  const state = scopedState(readState(db, branch), actor);
  const extra = {};
  for (const kind of [
    "member",
    "agreement",
    "decision",
    "staff",
    "contract",
    "work",
    "lead",
    "assessment",
    "program",
    "room",
    "equipment",
    "reconciliation",
    "recognition",
    "distribution",
    "bank",
  ]) {
    if (
      permissions(actor.role).includes(kind) ||
      (kind === "member" && actor.role === "director")
    )
      extra[kind] = records(db, branch, kind);
  }
  if (actor.role === "owner")
    extra.memberHistory = records(db, branch, "member", true);
  if (leadership.includes(actor.role) || actor.role === "admissions")
    extra.enquiries = db
      .prepare(
        "SELECT * FROM public_enquiries WHERE branch_id=? ORDER BY created_at DESC LIMIT 500",
      )
      .all(branch);
  if (actor.role === "accountant") {
    extra.staff = records(db, branch, "staff").map(({ phone, ...r }) => r);
    extra.contract = records(db, branch, "contract").map(
      ({ terms, ...r }) => r,
    );
  }
  const financial =
    leadership.includes(actor.role) || actor.role === "accountant";
  const logs = leadership.includes(actor.role)
    ? db
        .prepare(
          "SELECT l.*,a.name AS actor FROM audit_log l JOIN accounts a ON a.id=l.actor_id WHERE branch_id=? ORDER BY created_at DESC LIMIT 300",
        )
        .all(branch)
    : [];
  const adjustments = financial
    ? db
        .prepare(
          "SELECT * FROM adjustments WHERE branch_id=? ORDER BY created_at DESC",
        )
        .all(branch)
    : [];
  const bank = records(db, branch, "bank")[0];
  if (actor.role === "teacher")
    extra.contract = records(db, branch, "contract").filter(
      (c) => c.staffId === actor.teacher_id,
    );
  if (["teacher", "student", "parent"].includes(actor.role)) {
    const lessons = new Set(state.ops.lessons.map((l) => l.id));
    const rooms = new Set(
      db
        .prepare("SELECT lesson_id,room_id FROM lesson_rooms WHERE branch_id=?")
        .all(branch)
        .filter((b) => lessons.has(b.lesson_id))
        .map((b) => b.room_id),
    );
    extra.room = records(db, branch, "room").filter((r) => rooms.has(r.id));
  }
  if (
    permissions(actor.role).includes("completeWork") &&
    !permissions(actor.role).includes("work")
  )
    extra.work = records(db, branch, "work").filter(
      (w) => w.assignee === actor.account_id,
    );
  return {
    state,
    presentation: financial
      ? presentationSnapshot(db, branch, readState(db, branch), actor)
      : null,
    extra,
    permissions: permissions(actor.role),
    role: actor.role,
    branch: db.prepare("SELECT * FROM branches WHERE id=?").get(branch),
    report: financial ? report(state, extra, period) : null,
    adjustments,
    logs,
    directory: permissions(actor.role).includes("work")
      ? db
          .prepare(
            "SELECT a.id,a.name FROM accounts a JOIN grants g ON g.account_id=a.id WHERE g.branch_id=? AND g.role NOT IN('student','parent') AND a.active=1",
          )
          .all(branch)
      : [],
    staffPayrolls: financial
      ? db
          .prepare(
            "SELECT * FROM staff_payrolls WHERE branch_id=? ORDER BY created_at DESC",
          )
          .all(branch)
      : actor.role === "teacher"
        ? db
            .prepare(
              "SELECT * FROM staff_payrolls WHERE branch_id=? AND staff_id=? ORDER BY created_at DESC",
            )
            .all(branch, actor.teacher_id)
        : [],
    bank: bank
      ? {
          bankCode: bank.bankCode,
          accountNumber: bank.accountNumber,
          accountName: bank.accountName,
        }
      : null,
    bookings: db
      .prepare("SELECT * FROM lesson_rooms WHERE branch_id=?")
      .all(branch)
      .filter((b) => state.ops.lessons.some((l) => l.id === b.lesson_id)),
    outbox: financial
      ? db
          .prepare(
            "SELECT * FROM outbox WHERE branch_id=? ORDER BY created_at DESC LIMIT 100",
          )
          .all(branch)
      : [],
    accounts:
      actor.role === "owner"
        ? db
            .prepare(
              "SELECT a.id,a.email,a.name,a.active,g.role,g.teacher_id,g.student_id FROM accounts a JOIN grants g ON g.account_id=a.id WHERE g.branch_id=?",
            )
            .all(branch)
        : [],
  };
}
const overlap = (a, b) => {
  const [s, e] = a.split("–"),
    [x, y] = b.split("–");
  return s < y && e > x;
};
function roomCheck(db, branch, state, lesson, roomId) {
  const room = records(db, branch, "room").find((r) => r.id === roomId);
  ensure(room, "Phòng không thuộc cơ sở.");
  const course = state.ops.courses.find((c) => c.id === lesson.courseId);
  ensure(
    room.capacity >= course.capacity,
    "Phòng không đủ sức chứa theo sĩ số tối đa của lớp.",
  );
  for (const b of db
    .prepare(
      "SELECT * FROM lesson_rooms WHERE branch_id=? AND room_id=? AND lesson_id<>?",
    )
    .all(branch, roomId, lesson.id)) {
    const other = state.ops.lessons.find((l) => l.id === b.lesson_id);
    if (!other || other.date !== lesson.date) continue;
    ensure(
      !overlap(
        course.time,
        state.ops.courses.find((c) => c.id === other.courseId).time,
      ),
      "Phòng trùng lịch.",
    );
  }
}
export function execute(db, branch, actor, action, p, key) {
  check(actor.role, action);
  ensure(
    typeof key === "string" && key.length >= 16 && key.length <= 100,
    "Thiếu khóa chống ghi trùng.",
  );
  const fingerprint = createHash("sha256")
    .update(JSON.stringify({ action, p }))
    .digest("hex");
  return transaction(db, () => {
    const previous = db
      .prepare(
        "SELECT * FROM requests WHERE account_id=? AND branch_id=? AND request_key=?",
      )
      .get(actor.account_id, branch, key);
    if (previous) {
      ensure(
        previous.fingerprint === fingerprint,
        "Khóa này đã dùng cho nội dung khác.",
      );
      return JSON.parse(previous.result);
    }
    let state = actorState(readState(db, branch), actor),
      value;
    checkPeriod(db, branch, action, p, state);
    const o = state.ops;
    let bankReference;
    if (action === "loadPdfDemo") {
      state = loadPresentationDemo(db, branch, actor, state, p);
      value = "Đã nạp 100 học viên mẫu PDF v3";
    } else if (presentationActions.includes(action)) {
      const result = runPresentation({
        db,
        branch,
        actor,
        state,
        action,
        p,
        records,
      });
      state = result.state;
      value = result.value;
      bankReference = result.reference;
    } else if (action === "addSubject") {
      value = id("subject");
      o.subjects.push({
        id: value,
        name: text(p.name, "tên môn"),
        price: numeric(p.price),
      });
      o.revision++;
    } else if (action === "completeWork") {
      const old = records(db, branch, "work").find((w) => w.id === p.id);
      ensure(
        old && old.status !== "done",
        "Công việc không tồn tại hoặc đã hoàn thành.",
      );
      ensure(
        old.assignee === actor.account_id || leadership.includes(actor.role),
        "Chỉ người được giao hoặc điều hành được hoàn thành việc.",
      );
      const { id: oldId, createdAt, ...rest } = old;
      value = addRecord(db, branch, actor.account_id, "work", {
        ...rest,
        status: "done",
        supersedes: oldId,
        completedAt: timestamp(),
      });
    } else if (action === "billMonth") {
      const c = o.courses.find((c) => c.id === p.courseId);
      ensure(
        c && c.billingMode === "month" && c.status === "Đang mở",
        "Chọn lớp đang mở thu theo tháng.",
      );
      ensure(
        /^\d{4}-(0[1-9]|1[0-2])$/.test(p.period),
        "Kỳ tháng không hợp lệ.",
      );
      const due = date(p.due);
      const sessions = o.lessons.filter(
        (l) => l.courseId === c.id && l.date.startsWith(p.period),
      ).length;
      ensure(sessions > 0, "Không có buổi học trong tháng này.");
      let count = 0;
      for (const en of o.enrollments.filter(
        (e) => e.courseId === c.id && e.status === "Đang học",
      )) {
        if (
          o.invoices.some(
            (i) => i.enrollmentId === en.id && i.period === p.period,
          )
        )
          continue;
        const gross = sessions * c.price,
          subjects = new Set(
            o.enrollments
              .filter(
                (e) => e.studentId === en.studentId && e.status === "Đang học",
              )
              .map((e) => o.courses.find((c) => c.id === e.courseId).subjectId),
          );
        const discount =
          subjects.size >= 2
            ? Math.round((gross * o.settings.discountRate) / 100)
            : 0;
        o.invoices.push({
          id: id("invoice"),
          enrollmentId: en.id,
          studentId: en.studentId,
          courseId: c.id,
          gross,
          discount,
          amount: gross - discount,
          period: p.period,
          due,
          created: today(),
        });
        count++;
      }
      ensure(
        count > 0,
        "Các học viên đang học đã có học phí trong kỳ hoặc chưa có học viên.",
      );
      o.revision++;
      value = `${count} khoản tháng ${p.period}`;
    } else if (action === "enquiryConvert") {
      const enquiry = db
        .prepare("SELECT * FROM public_enquiries WHERE id=? AND branch_id=?")
        .get(p.enquiryId, branch);
      ensure(
        enquiry && !enquiry.converted_record_id,
        "Đăng ký không tồn tại hoặc đã tiếp nhận.",
      );
      value = addRecord(db, branch, actor.account_id, "lead", {
        name: enquiry.applicant,
        phone: enquiry.phone,
        stage: "new",
        notes: `Người giám hộ: ${enquiry.guardian}. ${enquiry.message}`,
        source: "online",
      });
      db.prepare(
        "UPDATE public_enquiries SET converted_record_id=? WHERE id=?",
      ).run(value, enquiry.id);
    } else if (action === "leadUpdate") {
      const old = records(db, branch, "lead").find((l) => l.id === p.leadId);
      ensure(old, "Chọn hồ sơ tư vấn hiện tại.");
      ensure(
        ["new", "consulted", "tested", "registered", "closed"].includes(
          p.stage,
        ),
        "Trạng thái không hợp lệ.",
      );
      const { id: oldId, createdAt, ...rest } = old;
      value = addRecord(db, branch, actor.account_id, "lead", {
        ...rest,
        stage: p.stage,
        notes: text(p.notes, "nội dung tư vấn"),
        supersedes: oldId,
      });
    } else if (action === "memberChange") {
      const old = records(db, branch, "member").find(
        (m) => m.id === p.memberId,
      );
      ensure(old, "Chọn phiên bản thành viên hiện tại.");
      const ownership = Number(p.ownership);
      ensure(
        Number.isFinite(ownership) && ownership >= 0 && ownership <= 100,
        "Tỷ lệ sở hữu không hợp lệ.",
      );
      ensure(
        old.contribution !== "labor" || ownership === 0,
        "Góp công không tự tạo sở hữu.",
      );
      ensure(
        records(db, branch, "member")
          .filter((m) => m.id !== old.id)
          .reduce((sum, m) => sum + m.ownership, 0) +
          ownership <=
          100,
        "Tổng sở hữu vượt 100%.",
      );
      const { id: oldId, createdAt, ...rest } = old;
      value = addRecord(db, branch, actor.account_id, "member", {
        ...rest,
        capital: numeric(p.capital, true),
        ownership,
        supersedes: oldId,
        changeReason: text(p.reason, "căn cứ thay đổi"),
      });
    } else if (
      [
        "member",
        "agreement",
        "decision",
        "staff",
        "contract",
        "work",
        "lead",
        "assessment",
        "program",
        "room",
        "equipment",
        "reconciliation",
        "recognition",
        "distribution",
        "bank",
      ].includes(action)
    ) {
      const data = validateRecord(db, branch, actor, action, p, state);
      value = addRecord(db, branch, actor.account_id, action, data);
    } else if (action === "createStaffPayroll") {
      const contract = records(db, branch, "contract").find(
        (c) => c.id === p.contractId,
      );
      ensure(
        contract && contract.basis === "fixed",
        "Chọn hợp đồng thù lao cố định theo tháng.",
      );
      ensure(
        /^\d{4}-(0[1-9]|1[0-2])$/.test(p.period),
        "Kỳ tháng không hợp lệ.",
      );
      const first = p.period + "-01",
        last = new Date(
          Date.UTC(
            Number(p.period.slice(0, 4)),
            Number(p.period.slice(5, 7)),
            0,
          ),
        )
          .toISOString()
          .slice(0, 10);
      ensure(
        contract.start <= last && contract.end >= first,
        "Hợp đồng không có hiệu lực trong kỳ.",
      );
      const daysInMonth = Number(last.slice(8));
      const begin = contract.start > first ? contract.start : first,
        finish = contract.end < last ? contract.end : last;
      const days =
        Math.round(
          (new Date(finish + "T12:00:00Z") - new Date(begin + "T12:00:00Z")) /
            86400000,
        ) + 1;
      const base = Math.round((contract.rate * days) / daysInMonth),
        allowance = numeric(p.allowance || 0, true),
        deduction = numeric(p.deduction || 0, true);
      ensure(base + allowance - deduction >= 0, "Tổng lương không âm.");
      text(p.note, "ghi chú tính lương");
      const staff =
        records(db, branch, "staff").find((s) => s.id === contract.staffId) ||
        o.teachers.find((t) => t.id === contract.staffId);
      ensure(staff, "Nhân sự không còn tồn tại.");
      ensure(
        !o.payrolls.some(
          (pay) => pay.teacherId === staff.id && pay.month === p.period,
        ),
        "Đã có bảng lương theo buổi trong kỳ; không lập lương cố định trùng.",
      );
      value = id("staff-payroll");
      db.prepare(
        "INSERT INTO staff_payrolls(id,branch_id,contract_id,staff_id,period,base,allowance,deduction,total,note,status,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,'draft',?,?)",
      ).run(
        value,
        branch,
        contract.id,
        staff.id,
        p.period,
        base,
        allowance,
        deduction,
        base + allowance - deduction,
        p.note,
        actor.account_id,
        timestamp(),
      );
    } else if (
      action === "approveStaffPayroll" ||
      action === "payStaffPayroll"
    ) {
      const pay = db
        .prepare("SELECT * FROM staff_payrolls WHERE id=? AND branch_id=?")
        .get(p.id, branch);
      ensure(pay, "Bảng lương không tồn tại.");
      if (action === "approveStaffPayroll") {
        ensure(pay.status === "draft", "Bảng không còn nháp.");
        const expense = id("expense");
        o.expenses.push({
          id: expense,
          category: "Lương nhân sự",
          description: `Lương cố định ${pay.staff_id} · ${pay.period}`,
          amount: pay.total,
          date: pay.period + "-01",
          paid: false,
        });
        db.prepare(
          "UPDATE staff_payrolls SET status='approved',approved_by=?,expense_id=? WHERE id=?",
        ).run(actor.account_id, expense, pay.id);
      } else {
        ensure(pay.status === "approved", "Chỉ trả bảng đã duyệt.");
        ensure(
          ["Tiền mặt", "Chuyển khoản"].includes(p.method),
          "Chọn nguồn chi.",
        );
        const expense = o.expenses.find((e) => e.id === pay.expense_id);
        ensure(expense, "Không tìm thấy khoản chi.");
        expense.paid = true;
        expense.method = p.method;
        db.prepare(
          "UPDATE staff_payrolls SET status='paid',paid_at=? WHERE id=?",
        ).run(timestamp(), pay.id);
      }
      o.revision++;
      value = pay.id;
    } else if (action === "adjustment") {
      const inv = o.invoices.find((i) => i.id === p.invoiceId);
      ensure(inv, "Khoản thu không tồn tại.");
      ensure(
        ["refund", "discount", "increase"].includes(p.kind),
        "Loại điều chỉnh không hợp lệ.",
      );
      const amount = numeric(p.amount),
        reason = text(p.reason, "lý do điều chỉnh");
      if (p.kind === "refund")
        ensure(
          o.receipts.some(
            (r) => r.id === p.receiptId && r.invoiceId === inv.id,
          ),
          "Chọn phiếu thu gốc.",
        );
      value = id("adjustment");
      db.prepare(
        "INSERT INTO adjustments(id,branch_id,invoice_id,kind,amount,reason,status,requested_by,created_at,receipt_id) VALUES(?,?,?,?,?,?,'pending',?,?,?)",
      ).run(
        value,
        branch,
        inv.id,
        p.kind,
        amount,
        reason,
        actor.account_id,
        timestamp(),
        p.receiptId || null,
      );
    } else if (["approveAdjustment", "rejectAdjustment"].includes(action)) {
      const a = db
        .prepare("SELECT * FROM adjustments WHERE id=? AND branch_id=?")
        .get(p.id, branch);
      ensure(a && a.status === "pending", "Yêu cầu không còn chờ duyệt.");
      ensure(
        a.requested_by !== actor.account_id,
        "Người tạo không được tự duyệt/từ chối điều chỉnh.",
      );
      if (action === "approveAdjustment") {
        const i = o.invoices.find((i) => i.id === a.invoice_id);
        if (a.kind === "refund") {
          const r = o.receipts.find((r) => r.id === a.receipt_id);
          const refunded = (o.refunds || [])
            .filter((x) => x.receiptId === r.id)
            .reduce((s, x) => s + x.amount, 0);
          ensure(
            a.amount <= r.amount - refunded,
            "Hoàn vượt số thực thu còn lại của phiếu.",
          );
          (o.refunds ||= []).push({
            id: a.id,
            receiptId: r.id,
            invoiceId: i.id,
            amount: a.amount,
            date: today(),
            method: r.method,
          });
        } else {
          const newAmount =
            i.amount + (a.kind === "increase" ? a.amount : -a.amount);
          const netPaid = i.amount - invoiceBalance(o, i);
          const recognized = records(db, branch, "recognition")
            .filter((r) => r.invoiceId === i.id)
            .reduce((sum, r) => sum + r.amount, 0);
          ensure(
            newAmount >= netPaid &&
              newAmount >= recognized &&
              newAmount >= 0 &&
              Number.isSafeInteger(newAmount),
            "Điều chỉnh giảm dưới số đã thu/doanh thu đã ghi nhận; cần đối chiếu trước.",
          );
          i.amount = newAmount;
          i.discount = i.gross - i.amount;
        }
        o.revision++;
      }
      db.prepare(
        "UPDATE adjustments SET status=?,approved_by=?,approved_at=? WHERE id=?",
      ).run(
        action === "approveAdjustment" ? "approved" : "rejected",
        actor.account_id,
        timestamp(),
        a.id,
      );
      value = a.id;
    } else if (action === "lifecycle") {
      const e = o.enrollments.find((e) => e.id === p.enrollmentId);
      ensure(e, "Đăng ký không tồn tại.");
      ensure(
        ["suspend", "resume", "withdraw", "transfer"].includes(p.event),
        "Nghiệp vụ không hợp lệ.",
      );
      text(p.reason, "lý do");
      if (p.event === "resume") {
        ensure(e.status === "Bảo lưu", "Đăng ký chưa bảo lưu.");
        const c = o.courses.find((c) => c.id === e.courseId);
        ensure(c.status === "Đang mở", "Lớp không đang mở.");
        ensure(
          o.enrollments.filter(
            (x) => x.courseId === c.id && x.status === "Đang học",
          ).length < c.capacity,
          "Lớp đã đủ sĩ số.",
        );
        e.status = "Đang học";
      } else {
        ensure(e.status === "Đang học", "Chỉ xử lý đăng ký đang học.");
        e.status =
          p.event === "suspend"
            ? "Bảo lưu"
            : p.event === "withdraw"
              ? "Thôi học"
              : "Chuyển lớp";
        if (p.event === "transfer") {
          ensure(p.courseId !== e.courseId, "Chọn lớp khác.");
          state = applyAction(state, actor.account_id, "enroll", {
            studentId: e.studentId,
            courseId: p.courseId,
          }).state;
        }
      }
      db.prepare("INSERT INTO enrollment_events VALUES(?,?,?,?,?,?,?)").run(
        id("event"),
        branch,
        e.id,
        p.event,
        p.reason,
        actor.account_id,
        timestamp(),
      );
      // Tuition is never silently erased or moved; finance approves any adjustment separately.
      const current = state.ops,
        student = current.students.find((s) => s.id === e.studentId);
      const enrollments = current.enrollments.filter(
        (en) => en.studentId === e.studentId,
      );
      student.status = enrollments.some((en) => en.status === "Đang học")
        ? "Đang học"
        : enrollments.some((en) => en.status === "Bảo lưu")
          ? "Bảo lưu"
          : enrollments.some((en) => en.status === "Chờ lớp")
            ? "Chờ lớp"
            : "Đã nghỉ";
      student.leaveReason = student.status === "Đã nghỉ" ? p.reason : "";
      current.revision++;
      value = e.id;
    } else if (action === "reschedule" || action === "bookRoom") {
      const l = o.lessons.find((l) => l.id === p.lessonId);
      ensure(l, "Buổi không tồn tại.");
      ensure(
        !o.checkins.some((c) => c.lessonId === l.id),
        "Buổi đã check-in không được đổi lịch/phòng.",
      );
      if (action === "reschedule") {
        l.date = date(p.date);
        ensure(l.date >= today(), "Ngày mới không trước hôm nay.");
        text(p.reason, "lý do đổi lịch/học bù");
        const c = o.courses.find((c) => c.id === l.courseId);
        for (const other of o.lessons.filter(
          (x) =>
            x.id !== l.id && x.date === l.date && x.teacherId === l.teacherId,
        ))
          ensure(
            !overlap(
              c.time,
              o.courses.find((c) => c.id === other.courseId).time,
            ),
            "Giáo viên trùng lịch.",
          );
        const booking = db
          .prepare(
            "SELECT room_id FROM lesson_rooms WHERE branch_id=? AND lesson_id=?",
          )
          .get(branch, l.id);
        if (booking) roomCheck(db, branch, state, l, booking.room_id);
        c.end = o.lessons
          .filter((x) => x.courseId === c.id)
          .map((x) => x.date)
          .sort()
          .at(-1);
        o.revision++;
      } else {
        roomCheck(db, branch, state, l, p.roomId);
        db.prepare(
          "INSERT INTO lesson_rooms VALUES(?,?,?) ON CONFLICT(branch_id,lesson_id) DO UPDATE SET room_id=excluded.room_id",
        ).run(branch, l.id, p.roomId);
      }
      value = l.id;
    } else if (action === "agent") {
      state = runDirectCare(state);
      value = "agent";
    } else {
      // Off-date simulation is restricted to the explicitly loaded demo branch.
      ensure(
        p.simulate !== true ||
          db.prepare("SELECT is_demo FROM branches WHERE id=?").get(branch)
            ?.is_demo === 1,
        "Chế độ máy chủ không cho phép giả lập thời gian.",
      );
      if (action === "payment" && p.method === "Chuyển khoản") {
        text(p.reference, "mã giao dịch ngân hàng");
        ensure(
          !db
            .prepare(
              "SELECT 1 FROM payment_references WHERE branch_id=? AND reference=?",
            )
            .get(branch, p.reference),
          "Mã giao dịch ngân hàng đã được ghi nhận.",
        );
      }
      if (action === "expense") date(p.date);
      if (action === "expense" || action === "payPayroll")
        ensure(
          ["Tiền mặt", "Chuyển khoản"].includes(p.method || "Tiền mặt"),
          "Chọn tài khoản chi hợp lệ.",
        );
      if (action === "createPayroll") {
        ensure(
          !db
            .prepare(
              "SELECT 1 FROM staff_payrolls WHERE branch_id=? AND staff_id=? AND period=?",
            )
            .get(branch, p.teacherId, p.month),
          "Đã có bảng lương cố định trong kỳ.",
        );
        ensure(
          !records(db, branch, "contract").some(
            (c) =>
              c.staffId === p.teacherId &&
              c.basis === "fixed" &&
              c.start.slice(0, 7) <= p.month &&
              c.end.slice(0, 7) >= p.month,
          ),
          "Giáo viên có hợp đồng cố định; sử dụng bảng lương cố định để tránh tính trùng.",
        );
      }
      const result = applyAction(state, actor.account_id, action, p);
      state = result.state;
      value = result.value;
      if (action === "payment" && p.date) {
        date(p.date);
        ensure(p.date <= today(), "Ngày thu không hợp lệ.");
        state.ops.receipts.find((r) => r.id === value).date = p.date;
      }
      if (action === "checkin") {
        const c = state.ops.checkins.find((c) => c.id === value),
          l = state.ops.lessons.find((l) => l.id === c.lessonId),
          course = state.ops.courses.find((x) => x.id === l.courseId);
        const contracts = records(db, branch, "contract")
          .filter(
            (x) =>
              x.staffId === c.teacherId && x.start <= l.date && x.end >= l.date,
          )
          .sort((a, b) => b.start.localeCompare(a.start));
        const contract = contracts[0];
        if (contract?.basis === "hour") {
          const [start, end] = course.time
            .split("–")
            .map((t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)));
          c.rate = Math.round((contract.rate * (end - start)) / 60);
        }
        if (contract?.basis === "session") c.rate = contract.rate;
        if (contract?.basis === "fixed") c.rate = 0;
      }
      if (action === "expense")
        state.ops.expenses.find((e) => e.id === value).method =
          p.method || "Tiền mặt";
      if (action === "payPayroll")
        state.ops.expenses.find((e) => e.payrollId === value).method =
          p.method || "Tiền mặt";
      if (action === "approveDraft") {
        state.ops.drafts.find((d) => d.id === value).status = "Đã duyệt";
        if (state.ops.audit[0])
          state.ops.audit[0].action = "Duyệt thông báo, chờ cấu hình kênh gửi";
      }
    }
    state.warehouse = null;
    writeState(db, branch, state);
    if (bankReference)
      db.prepare("INSERT INTO payment_references VALUES(?,?,?)").run(
        branch,
        bankReference,
        value,
      );
    if (action === "payment" && p.method === "Chuyển khoản")
      db.prepare("INSERT INTO payment_references VALUES(?,?,?)").run(
        branch,
        p.reference,
        value,
      );
    audit(
      db,
      branch,
      actor.account_id,
      action,
      `${value}${p.reason ? " · " + p.reason : ""}`,
    );
    const result = { value, revision: state.ops.revision };
    db.prepare("INSERT INTO requests VALUES(?,?,?,?,?,?)").run(
      actor.account_id,
      branch,
      key,
      fingerprint,
      JSON.stringify(result),
      timestamp(),
    );
    return result;
  });
}

function validateRecord(db, branch, actor, kind, p, state) {
  const o = state.ops;
  // Build a fresh allowed-field object; do not store arbitrary client attributes.
  const data = { name: text(p.name, "tên/nội dung") };
  if (kind === "member") {
    ensure(
      ["capital", "labor", "operator", "founder"].includes(p.contribution),
      "Phân loại thành viên không hợp lệ.",
    );
    const ownership = Number(p.ownership || 0);
    ensure(
      Number.isFinite(ownership) && ownership >= 0 && ownership <= 100,
      "Tỷ lệ sở hữu không hợp lệ.",
    );
    ensure(
      p.contribution !== "labor" || ownership === 0,
      "Góp công không tự tạo sở hữu; ghi nhận góp vốn riêng khi có căn cứ.",
    );
    ensure(
      records(db, branch, "member").reduce((s, m) => s + m.ownership, 0) +
        ownership <=
        100,
      "Tổng sở hữu vượt 100%.",
    );
    Object.assign(data, {
      contribution: p.contribution,
      capital: numeric(p.capital || 0, true),
      ownership,
      responsibility: text(p.responsibility, "trách nhiệm"),
    });
    if (p.accountId) {
      ensure(
        db
          .prepare("SELECT 1 FROM grants WHERE branch_id=? AND account_id=?")
          .get(branch, p.accountId),
        "Tài khoản thành viên không thuộc cơ sở.",
      );
      ensure(
        !records(db, branch, "member").some((m) => m.accountId === p.accountId),
        "Tài khoản đã liên kết thành viên.",
      );
      data.accountId = p.accountId;
    }
    if (p.teacherId) {
      ensure(
        o.teachers.some((t) => t.id === p.teacherId),
        "Giáo viên không thuộc cơ sở.",
      );
      data.teacherId = p.teacherId;
    }
  } else if (kind === "agreement") {
    const benefits = p.benefits;
    ensure(
      Array.isArray(benefits) && benefits.length,
      "Nhập các thành viên hưởng lợi.",
    );
    const members = records(db, branch, "member");
    const seen = new Set();
    for (const b of benefits) {
      ensure(
        members.some((m) => m.id === b.memberId) && !seen.has(b.memberId),
        "Thành viên không hợp lệ/trùng.",
      );
      seen.add(b.memberId);
      ensure(
        Number.isFinite(+b.percent) && +b.percent > 0 && +b.percent <= 100,
        "Tỷ lệ hưởng lợi không hợp lệ.",
      );
    }
    ensure(
      Math.abs(benefits.reduce((s, b) => s + Number(b.percent), 0) - 100) <
        0.000001,
      "Tổng tỷ lệ phân chia phải bằng 100%.",
    );
    Object.assign(data, {
      effective: date(p.effective),
      terms: text(p.terms, "nội dung thỏa thuận"),
      benefits: benefits.map((b) => ({
        memberId: b.memberId,
        name: members.find((m) => m.id === b.memberId).name,
        percent: +b.percent,
      })),
    });
  } else if (kind === "staff") {
    ensure(
      ["full_time", "part_time", "collaborator"].includes(p.employment),
      "Loại nhân sự không hợp lệ.",
    );
    Object.assign(data, {
      employment: p.employment,
      position: text(p.position, "chức vụ"),
      phone: String(p.phone || ""),
    });
  } else if (kind === "contract") {
    ensure(
      records(db, branch, "staff").some((s) => s.id === p.staffId) ||
        o.teachers.some((t) => t.id === p.staffId),
      "Chọn nhân sự/giáo viên.",
    );
    ensure(
      ["session", "hour", "fixed"].includes(p.basis),
      "Cơ sở thù lao không hợp lệ.",
    );
    Object.assign(data, {
      staffId: p.staffId,
      basis: p.basis,
      rate: numeric(p.rate),
      start: date(p.start),
      end: date(p.end),
      terms: text(p.terms, "điều khoản"),
    });
    ensure(data.end >= data.start, "Ngày kết thúc trước ngày bắt đầu.");
  } else if (kind === "lead") {
    ensure(
      ["new", "consulted", "tested", "registered", "closed"].includes(p.stage),
      "Trạng thái tư vấn không hợp lệ.",
    );
    Object.assign(data, {
      phone: text(p.phone, "liên hệ"),
      stage: p.stage,
      notes: text(p.notes, "nội dung tư vấn"),
      source: p.source === "online" ? "online" : "direct",
    });
  } else if (kind === "assessment") {
    ensure(
      o.students.some((s) => s.id === p.studentId),
      "Chọn học viên.",
    );
    ensure(
      Number.isFinite(+p.score) && +p.score >= 0 && +p.score <= 10,
      "Điểm đầu vào 0–10.",
    );
    Object.assign(data, {
      studentId: p.studentId,
      score: +p.score,
      date: date(p.date),
      recommendation: text(p.recommendation, "đề xuất xếp lớp"),
    });
  } else if (kind === "room") {
    Object.assign(data, {
      capacity: numeric(p.capacity),
      location: text(p.location, "vị trí phòng"),
    });
  } else if (kind === "program") {
    Object.assign(data, {
      description: text(p.description, "mục tiêu/nội dung"),
      sessions: numeric(p.sessions),
    });
  } else if (kind === "equipment") {
    ensure(
      records(db, branch, "room").some((r) => r.id === p.roomId),
      "Chọn phòng.",
    );
    Object.assign(data, {
      roomId: p.roomId,
      quantity: numeric(p.quantity),
      condition: text(p.condition, "tình trạng"),
    });
  } else if (kind === "work") {
    ensure(
      db
        .prepare(
          "SELECT 1 FROM grants WHERE branch_id=? AND account_id=? AND role NOT IN('student','parent')",
        )
        .get(branch, p.assignee),
      "Người phụ trách không thuộc cơ sở.",
    );
    Object.assign(data, {
      assignee: p.assignee,
      due: date(p.due),
      status: p.status === "done" ? "done" : "pending",
      notes: text(p.notes, "mô tả công việc"),
    });
  } else if (kind === "bank") {
    ensure(
      /^\d{6}$/.test(p.bankCode) && /^\d{4,19}$/.test(p.accountNumber),
      "Mã BIN ngân hàng 6 số và số tài khoản 4–19 số.",
    );
    Object.assign(data, {
      bankCode: p.bankCode,
      accountNumber: p.accountNumber,
      accountName: text(p.accountName, "tên chủ tài khoản"),
    });
  } else if (kind === "recognition") {
    const i = o.invoices.find((i) => i.id === p.invoiceId);
    ensure(i, "Chọn khoản học phí.");
    const amount = numeric(p.amount);
    ensure(
      records(db, branch, kind)
        .filter((r) => r.invoiceId === i.id)
        .reduce((s, r) => s + r.amount, 0) +
        amount <=
        i.amount,
      "Doanh thu ghi nhận vượt khoản học phí hiện hành.",
    );
    Object.assign(data, {
      invoiceId: i.id,
      amount,
      date: date(p.date),
      basis: text(p.basis, "căn cứ hoàn thành dịch vụ"),
    });
    ensure(data.date <= today(), "Không ghi nhận doanh thu tương lai.");
  } else if (kind === "reconciliation") {
    const through = date(p.date);
    ensure(through <= today(), "Ngày đối soát không sau hôm nay.");
    const counted = numeric(p.counted, true);
    const expected =
      o.receipts
        .filter((r) => r.date <= through && r.method === "Tiền mặt")
        .reduce((s, r) => s + r.amount, 0) -
      (o.refunds || [])
        .filter((r) => r.date <= through && r.method === "Tiền mặt")
        .reduce((s, r) => s + r.amount, 0) -
      o.expenses
        .filter((e) => e.paid && e.date <= through && e.method === "Tiền mặt")
        .reduce((s, e) => s + e.amount, 0);
    Object.assign(data, {
      date: through,
      counted,
      expected,
      difference: counted - expected,
      notes: text(p.notes, "ghi chú đối soát"),
    });
  } else if (kind === "distribution") {
    const period = String(p.period);
    ensure(/^\d{4}-\d{2}$/.test(period), "Kỳ phân chia YYYY-MM.");
    ensure(
      !records(db, branch, kind).some((r) => r.period === period),
      "Kỳ này đã chốt phân chia.",
    );
    const agreement = records(db, branch, "agreement")
      .filter((a) => a.effective <= today())
      .sort((a, b) => b.effective.localeCompare(a.effective))[0];
    ensure(agreement, "Cần thỏa thuận phân chia đã có hiệu lực.");
    const summary = report(
      state,
      {
        recognition: records(db, branch, "recognition"),
        agreement: [agreement],
      },
      period,
    );
    Object.assign(data, {
      period,
      agreementId: agreement.id,
      profit: summary.accrualProfit,
      distributable: summary.distributable,
      benefits: summary.benefits,
      notes: text(p.notes, "căn cứ quyết định"),
    });
  } else if (kind === "decision") {
    Object.assign(data, {
      effective: date(p.effective),
      terms: text(p.terms, "nội dung quyết định"),
    });
  }
  return data;
}
