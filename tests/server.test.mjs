import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, unlinkSync, rmdirSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runWeeklyCare, careWeek } from "../server/weeklyCare.mjs";
import { createApp } from "../server/app.mjs";
import { openDatabase, readState } from "../server/database.mjs";
import { transferReference } from "../src/directReports.ts";
import { today, addDays } from "../src/utils.ts";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const origin = "http://127.0.0.1:5174",
  password = "OnlyForAutomatedTests!2026";
async function fixture(t, file = ":memory:") {
  const app = createApp({ databasePath: file });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  t.after(async () => {
    await new Promise((r) => app.server.close(r));
    app.db.close();
  });
  async function request(
    path,
    body,
    auth = {},
    key = randomUUID(),
    extra = {},
  ) {
    const response = await fetch(base + path, {
      ...(body === undefined
        ? {}
        : { method: "POST", body: JSON.stringify(body) }),
      headers: {
        Origin: origin,
        "Content-Type": "application/json",
        Cookie: auth.cookie || "",
        "X-CSRF-Token": auth.csrf || "",
        "Idempotency-Key": key,
        ...extra,
      },
    });
    const data = response.headers.get("content-type")?.includes("json")
      ? await response.json()
      : Buffer.from(await response.arrayBuffer());
    return {
      status: response.status,
      data,
      cookie: response.headers.get("set-cookie")?.split(";")[0],
    };
  }
  const setup = await request("/api/setup", {
    name: "Owner",
    centerName: "Integration Centre",
    legalForm: "Test organization",
    email: "owner@example.test",
    password,
  });
  assert.equal(setup.status, 200, JSON.stringify(setup.data));
  const owner = { cookie: setup.cookie, csrf: setup.data.csrf };
  const me = await request("/api/me", undefined, owner);
  const branch = me.data.branches[0].id;
  owner.id = me.data.id;
  const action = async (action, payload, auth = owner, b = branch, key) =>
    request(`/api/branches/${b}/actions`, { action, payload }, auth, key);
  const ok = async (actionName, payload, auth = owner, b = branch, key) => {
    const r = await action(actionName, payload, auth, b, key);
    assert.equal(r.status, 200, JSON.stringify(r.data));
    return r.data.value;
  };
  async function account(email, role, extra = {}) {
    const created = await request(
      `/api/branches/${branch}/accounts`,
      { name: email, email, role, password, ...extra },
      owner,
    );
    assert.equal(created.status, 201, JSON.stringify(created.data));
    const login = await request("/api/login", { email, password });
    assert.equal(login.status, 200);
    return {
      cookie: login.cookie,
      csrf: login.data.csrf,
      id: created.data.value,
    };
  }
  async function course(billingMode = "course") {
    const subject = await ok("addSubject", {
      name: "Mathematics",
      price: 100000,
    });
    const teacher = await ok("teacher", {
      name: "Teacher A",
      subjectIds: [subject],
      rate: 100000,
      phone: "0901234567",
    });
    const day = new Date(today() + "T12:00:00Z").getUTCDay();
    const courseId = await ok("course", {
      name: "Actual Class",
      subjectId: subject,
      teacherId: teacher,
      grade: 9,
      days: [day],
      time: "18:00-19:30",
      sessions: billingMode === "month" ? 16 : 4,
      price: 100000,
      capacity: 10,
      start: today(),
      billingMode,
    });
    const student = await ok("student", {
      name: "Learner A",
      parent: "Guardian A",
      zalo: "0907654321",
      birth: "2011-05-05",
      grade: 9,
      school: "School",
      courseId,
    });
    await ok("openCourse", { id: courseId });
    const s = readState(app.db, branch);
    return {
      subject,
      teacher,
      student,
      courseId,
      invoice: s.ops.invoices[0],
      lesson: s.ops.lessons[0],
    };
  }
  return { ...app, request, owner, branch, action, ok, account, course };
}
test("API: empty setup, login, CSRF, password policy and disabled re-setup", async (t) => {
  const f = await fixture(t);
  assert.equal(readState(f.db, f.branch).ops.students.length, 0);
  assert.equal(
    (await f.request("/api/setup", { email: "other@example.test" })).status,
    409,
  );
  assert.equal((await f.request("/api/me")).status, 401);
  assert.equal(
    (
      await f.request(
        "/api/branches",
        { name: "B", legalForm: "Test" },
        { ...f.owner, csrf: "wrong" },
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await f.request(
        "/api/branches",
        { name: "B", legalForm: "Test" },
        f.owner,
        undefined,
        { Origin: "https://evil.example" },
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await f.request("/api/login", {
        email: "owner@example.test",
        password: "wrong",
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await f.request(
        `/api/branches/${f.branch}/accounts`,
        {
          name: "Weak",
          email: "weak@example.test",
          password: "short",
          role: "accountant",
        },
        f.owner,
      )
    ).status,
    400,
  );
  assert.equal(f.db.prepare("SELECT count(*) n FROM accounts").get().n, 1);
});
test("API: payment idempotency, bank reference uniqueness and atomic rollback", async (t) => {
  const f = await fixture(t),
    c = await f.course(),
    key = randomUUID();
  const payload = {
    invoiceId: c.invoice.id,
    amount: 100000,
    method: "Chuyển khoản",
    reference: "BANK-001",
  };
  const first = await f.ok("payment", payload, f.owner, f.branch, key),
    again = await f.ok("payment", payload, f.owner, f.branch, key);
  assert.equal(first, again);
  assert.equal(readState(f.db, f.branch).ops.receipts.length, 1);
  assert.equal(
    (
      await f.action(
        "payment",
        { ...payload, amount: 99999 },
        f.owner,
        f.branch,
        key,
      )
    ).status,
    400,
  );
  assert.equal((await f.action("payment", payload)).status, 400);
  assert.equal(
    (
      await f.action("payment", {
        ...payload,
        reference: "BANK-002",
        amount: 500000,
      })
    ).status,
    400,
  );
  assert.equal(f.db.prepare("SELECT count(*) n FROM receipt_index").get().n, 1);
  assert.equal(
    f.db.prepare("SELECT count(*) n FROM payment_references").get().n,
    1,
  );
  assert.throws(
    () => f.db.prepare("DELETE FROM receipt_index").run(),
    /immutable/,
  );
  assert.throws(
    () => f.db.prepare("DELETE FROM audit_log").run(),
    /append-only/,
  );
  assert.equal(f.db.prepare("PRAGMA foreign_key_check").all().length, 0);
});
test("API: maker/checker refunds, remaining debt, repeat approval and receipt ceiling", async (t) => {
  const f = await fixture(t),
    c = await f.course(),
    accountant = await f.account("finance@example.test", "accountant");
  const receipt = await f.ok(
    "payment",
    { invoiceId: c.invoice.id, amount: 200000, method: "Tiền mặt" },
    accountant,
  );
  const adj = await f.ok(
    "adjustment",
    {
      invoiceId: c.invoice.id,
      receiptId: receipt,
      kind: "refund",
      amount: 50000,
      reason: "Approved cancellation",
    },
    accountant,
  );
  assert.equal(
    (await f.action("approveAdjustment", { id: adj }, accountant)).status,
    403,
  );
  await f.ok("approveAdjustment", { id: adj });
  const snap = await f.request(
    `/api/branches/${f.branch}/state`,
    undefined,
    f.owner,
  );
  assert.equal(snap.data.report.debt, 250000);
  assert.equal(snap.data.report.income, 150000);
  assert.equal((await f.action("approveAdjustment", { id: adj })).status, 400);
  const tooMuch = await f.ok(
    "adjustment",
    {
      invoiceId: c.invoice.id,
      receiptId: receipt,
      kind: "refund",
      amount: 999999,
      reason: "Invalid amount",
    },
    accountant,
  );
  assert.equal(
    (await f.action("approveAdjustment", { id: tooMuch })).status,
    400,
  );
  assert.equal(readState(f.db, f.branch).ops.refunds.length, 1);
  const self = await f.ok("adjustment", {
    invoiceId: c.invoice.id,
    kind: "discount",
    amount: 1000,
    reason: "Self test",
  });
  assert.equal((await f.action("approveAdjustment", { id: self })).status, 400);
});
test("API: roles and branch scope restrict reads/writes including teacher/parent PII", async (t) => {
  const f = await fixture(t),
    c = await f.course();
  await f.ok("student", {
    name: "Unrelated private learner",
    parent: "Unrelated guardian",
    zalo: "0901112223",
    birth: "2011-03-03",
    grade: 8,
  });
  const teacher = await f.account("teacher@example.test", "teacher", {
      teacherId: c.teacher,
    }),
    parent = await f.account("parent@example.test", "parent", {
      studentId: c.student,
    }),
    admissions = await f.account("admissions@example.test", "admissions");
  const teacherSnap = await f.request(
    `/api/branches/${f.branch}/state`,
    undefined,
    teacher,
  );
  assert.equal(teacherSnap.data.state.ops.students.length, 1);
  assert.equal(teacherSnap.data.report, null);
  assert.deepEqual(teacherSnap.data.directory, []);
  const work = await f.ok("work", {
    name: "Prepare lesson",
    assignee: teacher.id,
    due: today(),
    status: "pending",
    notes: "Teaching preparation",
  });
  await f.ok("completeWork", { id: work }, teacher);
  const workSnapshot = await f.request(
    `/api/branches/${f.branch}/state`,
    undefined,
    teacher,
  );
  assert.equal(workSnapshot.data.extra.work[0].status, "done");
  assert.equal(
    (
      await f.action(
        "payment",
        { invoiceId: c.invoice.id, amount: 1000, method: "Tiền mặt" },
        teacher,
      )
    ).status,
    403,
  );
  const parentSnap = await f.request(
    `/api/branches/${f.branch}/state`,
    undefined,
    parent,
  );
  assert.equal(parentSnap.data.state.ops.students.length, 1);
  assert.equal(parentSnap.data.state.ops.checkins.length, 0);
  assert.equal(parentSnap.data.state.ops.teachers[0].rate, 0);
  const intake = await f.request(
    `/api/branches/${f.branch}/state`,
    undefined,
    admissions,
  );
  assert.equal(intake.data.state.ops.invoices.length, 0);
  const b = await f.request(
    "/api/branches",
    { name: "Branch B", legalForm: "Test" },
    f.owner,
  );
  assert.equal(b.status, 201);
  assert.equal(
    (await f.request(`/api/branches/${b.data.value}/state`, undefined, teacher))
      .status,
    403,
  );
  assert.equal(
    (await f.action("student", { name: "Attack" }, teacher, b.data.value))
      .status,
    403,
  );
  await f.ok("checkin", { lessonId: c.lesson.id }, teacher);
  await f.ok(
    "attendance",
    {
      lessonId: c.lesson.id,
      records: [{ studentId: c.student, status: "Có mặt", score: 8 }],
    },
    teacher,
  );
  assert.equal(
    (
      await f.action(
        "checkin",
        { lessonId: c.lesson.id, simulate: true },
        teacher,
      )
    ).status,
    400,
  );
  const pay = await f.ok("createPayroll", {
    teacherId: c.teacher,
    month: today().slice(0, 7),
    adjustment: 0,
  });
  await f.ok("approvePayroll", { id: pay });
  assert.equal(readState(f.db, f.branch).ops.expenses.length, 1);
  assert.equal((await f.action("approvePayroll", { id: pay })).status, 400);
});
test("API: governance, room conflict, learning lifecycle, direct reports and consent-gated outbox", async (t) => {
  const f = await fixture(t),
    c = await f.course();
  assert.equal(
    (
      await f.action("member", {
        name: "Labor",
        contribution: "labor",
        capital: 0,
        ownership: 50,
        responsibility: "Teach",
      })
    ).status,
    400,
  );
  const member = await f.ok("member", {
    name: "Founder",
    contribution: "capital",
    capital: 1000000,
    ownership: 100,
    responsibility: "Operate",
  });
  await f.ok("memberChange", {
    memberId: member,
    capital: 1200000,
    ownership: 100,
    reason: "Additional contribution",
  });
  const governance = await f.request(
    `/api/branches/${f.branch}/state`,
    undefined,
    f.owner,
  );
  assert.equal(governance.data.extra.member.length, 1);
  assert.equal(governance.data.extra.memberHistory.length, 2);
  const currentMember = governance.data.extra.member[0].id;
  await f.ok("agreement", {
    name: "Agreement",
    effective: today(),
    terms: "All benefit assigned",
    benefits: [{ memberId: currentMember, percent: 100 }],
  });
  const room = await f.ok("room", {
    name: "Room A",
    capacity: 20,
    location: "Floor 1",
  });
  await f.ok("bookRoom", { lessonId: c.lesson.id, roomId: room });
  const s = readState(f.db, f.branch),
    en = s.ops.enrollments[0];
  await f.ok("lifecycle", {
    enrollmentId: en.id,
    event: "suspend",
    reason: "Health",
  });
  assert.equal(readState(f.db, f.branch).ops.enrollments[0].status, "Bảo lưu");
  await f.ok("lifecycle", {
    enrollmentId: en.id,
    event: "resume",
    reason: "Recovered",
  });
  assert.equal(readState(f.db, f.branch).ops.enrollments[0].status, "Đang học");
  assert.equal((await f.action("etl", {})).status, 403);
  const direct = await f.request(
    `/api/branches/${f.branch}/state`,
    undefined,
    f.owner,
  );
  assert.equal(direct.data.state.warehouse, null);
  assert(
    !JSON.stringify(direct.data.presentation.analysis.dimStudents).includes(
      "Learner A",
    ),
  );
  await f.ok("payment", {
    invoiceId: c.invoice.id,
    amount: 10000,
    method: "Tiền mặt",
  });
  const out = f.db.prepare("SELECT * FROM outbox").all();
  assert.equal(out.length, 1);
  assert.equal(out[0].status, "awaiting_consent");
  assert.throws(
    () =>
      f.db
        .prepare("INSERT INTO receipt_index VALUES(?,?,?,?,?)")
        .run(f.branch, "orphan", "missing", 1, "{}"),
    /FOREIGN KEY/,
  );
});
test("API: prevents room collisions and preserves bookings when rescheduling fails", async (t) => {
  const f = await fixture(t),
    a = await f.course(),
    room = await f.ok("room", {
      name: "Shared room",
      capacity: 20,
      location: "Main building",
    });
  await f.ok("bookRoom", { lessonId: a.lesson.id, roomId: room });
  const teacher = await f.ok("teacher", {
    name: "Teacher B",
    subjectIds: [a.subject],
    rate: 100000,
  });
  const course = await f.ok("course", {
    name: "Other Class",
    subjectId: a.subject,
    teacherId: teacher,
    grade: 9,
    days: [new Date(today() + "T12:00:00Z").getUTCDay()],
    time: "18:30-20:00",
    sessions: 4,
    price: 100000,
    capacity: 10,
    start: today(),
  });
  await f.ok("student", {
    name: "Learner B",
    parent: "Guardian B",
    zalo: "0907654322",
    birth: "2011-05-05",
    grade: 9,
    courseId: course,
  });
  await f.ok("openCourse", { id: course });
  const lesson = readState(f.db, f.branch).ops.lessons.find(
    (l) => l.courseId === course,
  );
  assert.equal(
    (await f.action("bookRoom", { lessonId: lesson.id, roomId: room })).status,
    400,
  );
  await f.ok("reschedule", {
    lessonId: lesson.id,
    date: addDays(today(), 1),
    reason: "Make-up date",
  });
  await f.ok("bookRoom", { lessonId: lesson.id, roomId: room });
  assert.equal(
    (
      await f.action("reschedule", {
        lessonId: lesson.id,
        date: today(),
        reason: "Conflicting date",
      })
    ).status,
    400,
  );
  assert.equal(
    readState(f.db, f.branch).ops.lessons.find((l) => l.id === lesson.id).date,
    addDays(today(), 1),
  );
  assert.equal(f.db.prepare("SELECT count(*) n FROM lesson_rooms").get().n, 2);
});
test("API: recognized revenue differs from cash, quarter/year reports, cashbook and distribution", async (t) => {
  const f = await fixture(t),
    c = await f.course();
  await f.ok("payment", {
    invoiceId: c.invoice.id,
    amount: 100000,
    method: "Chuyển khoản",
    reference: "REAL-REFERENCE-TEST",
  });
  await f.ok("recognition", {
    name: "Completed service",
    invoiceId: c.invoice.id,
    amount: 50000,
    date: today(),
    basis: "One delivered session",
  });
  assert.equal(
    (
      await f.action("recognition", {
        name: "Too much",
        invoiceId: c.invoice.id,
        amount: 400000,
        date: today(),
        basis: "Invalid total",
      })
    ).status,
    400,
  );
  await f.ok("expense", {
    category: "Khác",
    amount: 10000,
    date: today(),
    description: "Bank-funded materials",
    method: "Chuyển khoản",
  });
  await f.ok("reconciliation", {
    name: "Cash count",
    date: today(),
    counted: 0,
    notes: "No cash movements",
  });
  const snapshot = await f.request(
    `/api/branches/${f.branch}/state`,
    undefined,
    f.owner,
  );
  assert.equal(snapshot.data.report.income, 100000);
  assert.equal(snapshot.data.report.recognized, 50000);
  assert.equal(snapshot.data.report.cashFlow, 90000);
  assert.equal(snapshot.data.report.accrualProfit, 40000);
  assert.equal(snapshot.data.extra.reconciliation[0].difference, 0);
  const member = await f.ok("member", {
    name: "Owner benefit",
    contribution: "capital",
    capital: 1000000,
    ownership: 100,
    responsibility: "Operate",
  });
  await f.ok("agreement", {
    name: "Effective agreement",
    effective: today(),
    terms: "Full benefit",
    benefits: [{ memberId: member, percent: 100 }],
  });
  await f.ok("linkMember", { memberId: member, accountId: f.owner.id });
  const share = await f.ok("prepareDistribution", {
    period: today().slice(0, 7),
  });
  await f.ok("confirmShare", { id: share, note: "Reviewed my allocation" });
  await f.ok("finalizeDistribution", { id: share });
  const snapshot2 = await f.request(
    `/api/branches/${f.branch}/state`,
    undefined,
    f.owner,
  );
  assert.equal(snapshot2.data.presentation.profitPeriods[0].profit, 90000);
  assert.equal(
    snapshot2.data.presentation.profitPeriods[0].status,
    "confirmed",
  );
  assert.equal(
    (await f.action("prepareDistribution", { period: today().slice(0, 7) }))
      .status,
    400,
  );
  const year = today().slice(0, 4),
    quarter = `${year}-Q${Math.ceil(Number(today().slice(5, 7)) / 3)}`;
  for (const period of [year, quarter]) {
    const r = await f.request(
      `/api/branches/${f.branch}/state?period=${period}`,
      undefined,
      f.owner,
    );
    assert.equal(r.data.report.recognized, 50000);
    assert.equal(r.data.report.income, 100000);
  }
});
test("API: durable SQLite, migrations, backup, logout and authentication after restart", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "ttv-test-")),
    file = join(dir, "test.sqlite");
  const f = await fixture(t, file);
  // Registered before fixture teardown; cleanup only known files, no recursive deletion.
  t.after(() => {
    for (const name of [
      "test.sqlite",
      "test.sqlite-wal",
      "test.sqlite-shm",
      "backup.sqlite",
      "backup.sqlite-wal",
      "backup.sqlite-shm",
      "restored.sqlite",
      "restored.sqlite-wal",
      "restored.sqlite-shm",
    ]) {
      const p = join(dir, name);
      if (existsSync(p)) unlinkSync(p);
    }
    rmdirSync(dir);
  });
  await f.course();
  const backup = await f.request("/api/backup", {}, f.owner);
  assert.equal(backup.status, 200);
  assert(backup.data.subarray(0, 15).toString().startsWith("SQLite format 3"));
  writeFileSync(join(dir, "backup.sqlite"), backup.data);
  execFileSync(
    process.execPath,
    [
      "scripts/restore-db.mjs",
      join(dir, "backup.sqlite"),
      join(dir, "restored.sqlite"),
    ],
    { stdio: "pipe" },
  );
  const restored = openDatabase(join(dir, "restored.sqlite"));
  assert.equal(readState(restored, f.branch).ops.students.length, 1);
  restored.close();
  const other = openDatabase(file);
  assert.equal(readState(other, f.branch).ops.students.length, 1);
  assert.equal(
    other.prepare("SELECT count(*) n FROM schema_migrations").get().n,
    5,
  );
  other.close();
  assert.equal((await f.request("/api/logout", {}, f.owner)).status, 200);
  assert.equal((await f.request("/api/me", undefined, f.owner)).status, 401);
});
test("API: hourly teaching pay and fixed monthly payroll produce real expenses without duplicate pay", async (t) => {
  const f = await fixture(t),
    c = await f.course(),
    teacher = await f.account("hourly@example.test", "teacher", {
      teacherId: c.teacher,
    });
  await f.ok("contract", {
    name: "Hourly contract",
    staffId: c.teacher,
    basis: "hour",
    rate: 200000,
    start: today(),
    end: addDays(today(), 60),
    terms: "Payment per teaching hour",
  });
  await f.ok("checkin", { lessonId: c.lesson.id }, teacher);
  assert.equal(readState(f.db, f.branch).ops.checkins[0].rate, 300000);
  const staff = await f.ok("staff", {
    name: "Operations employee",
    employment: "full_time",
    position: "Coordinator",
  });
  const month = today().slice(0, 7),
    first = month + "-01",
    last = new Date(
      Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0),
    )
      .toISOString()
      .slice(0, 10);
  const contract = await f.ok("contract", {
    name: "Monthly contract",
    staffId: staff,
    basis: "fixed",
    rate: 6000000,
    start: first,
    end: last,
    terms: "Fixed monthly amount",
  });
  const payroll = await f.ok("createStaffPayroll", {
    contractId: contract,
    period: month,
    allowance: 500000,
    deduction: 100000,
    note: "Full calendar month",
  });
  assert.equal(
    f.db.prepare("SELECT total FROM staff_payrolls WHERE id=?").get(payroll)
      .total,
    6400000,
  );
  await f.ok("approveStaffPayroll", { id: payroll });
  assert.equal(readState(f.db, f.branch).ops.expenses[0].amount, 6400000);
  await f.ok("payStaffPayroll", { id: payroll, method: "Chuyển khoản" });
  assert.equal(readState(f.db, f.branch).ops.expenses[0].paid, true);
  assert.equal(
    (await f.action("approveStaffPayroll", { id: payroll })).status,
    400,
  );
  assert.equal(
    (
      await f.action("createStaffPayroll", {
        contractId: contract,
        period: month,
        allowance: 0,
        deduction: 0,
        note: "Duplicate",
      })
    ).status,
    400,
  );
  assert.equal(readState(f.db, f.branch).ops.expenses.length, 1);
});
test("API: public admissions opt-in, validation, scope and converting enquiries to consultation history", async (t) => {
  const f = await fixture(t);
  assert.equal(
    (await f.request(`/api/enquiry-info?branch=${f.branch}`)).status,
    404,
  );
  assert.equal(
    (
      await f.request(
        `/api/branches/${f.branch}/admissions-settings`,
        { enabled: "true" },
        f.owner,
      )
    ).status,
    200,
  );
  assert.equal(
    (await f.request(`/api/enquiry-info?branch=${f.branch}`)).status,
    200,
  );
  const payload = {
    branchId: f.branch,
    applicant: "Applicant",
    guardian: "Guardian",
    phone: "0907654321",
    message: "Need a mathematics course",
    consent: true,
  };
  assert.equal(
    (await f.request("/api/enquiries", { ...payload, consent: false })).status,
    400,
  );
  assert.equal((await f.request("/api/enquiries", payload)).status, 201);
  const admissions = await f.account(
    "online-admissions@example.test",
    "admissions",
  );
  const snapshot = await f.request(
    `/api/branches/${f.branch}/state`,
    undefined,
    admissions,
  );
  assert.equal(snapshot.data.extra.enquiries.length, 1);
  const enquiry = snapshot.data.extra.enquiries[0];
  const lead = await f.ok(
    "enquiryConvert",
    { enquiryId: enquiry.id },
    admissions,
  );
  assert.equal(
    (await f.action("enquiryConvert", { enquiryId: enquiry.id }, admissions))
      .status,
    400,
  );
  await f.ok(
    "leadUpdate",
    {
      leadId: lead,
      stage: "consulted",
      notes: "Called and discussed schedule",
    },
    admissions,
  );
  const current = await f.request(
    `/api/branches/${f.branch}/state`,
    undefined,
    admissions,
  );
  assert.equal(current.data.extra.lead[0].stage, "consulted");
  assert.equal(current.data.extra.lead.length, 1);
  assert.equal(
    (
      await f.request(
        `/api/branches/${f.branch}/revoke`,
        { accountId: admissions.id },
        f.owner,
      )
    ).status,
    200,
  );
  assert.equal((await f.request("/api/me", undefined, admissions)).status, 401);
});
test("API: monthly billing uses scheduled sessions and prevents duplicate charges per enrollment/period", async (t) => {
  const f = await fixture(t),
    c = await f.course("month"),
    state = readState(f.db, f.branch),
    period = c.invoice.period;
  assert.equal(
    c.invoice.amount,
    state.ops.lessons.filter((l) => l.date.startsWith(period)).length * 100000,
  );
  const nextPeriod = state.ops.lessons
    .find((l) => !l.date.startsWith(period))
    .date.slice(0, 7);
  await f.ok("billMonth", {
    courseId: c.courseId,
    period: nextPeriod,
    due: nextPeriod + "-10",
  });
  assert.equal(readState(f.db, f.branch).ops.invoices.length, 2);
  assert.equal(
    (
      await f.action("billMonth", {
        courseId: c.courseId,
        period: nextPeriod,
        due: nextPeriod + "-10",
      })
    ).status,
    400,
  );
  assert.equal(f.db.prepare("SELECT count(*) n FROM invoice_index").get().n, 2);
});

test("PDF v3: consent channel, bank proposals require review, unique transfers and scoped evidence", async (t) => {
  const f = await fixture(t),
    c = await f.course();
  await f.ok("guardianConsent", {
    studentId: c.student,
    guardian: "Guardian A",
    consent: "yes",
    channel: "sms",
    purpose: "Attendance and fee updates",
  });
  const row = {
    reference: "BANK-001",
    date: today(),
    amount: 30000,
    description: transferReference(c.invoice.id),
  };
  await f.ok("importBankStatement", { rows: [row] });
  await f.ok("importBankStatement", { rows: [row] });
  assert.equal(
    f.db.prepare("SELECT count(*) n FROM bank_statement_rows").get().n,
    1,
  );
  assert.equal(readState(f.db, f.branch).ops.receipts.length, 0);
  assert.equal(
    (
      await f.action("importBankStatement", {
        rows: [{ ...row, amount: 40000 }],
      })
    ).status,
    400,
  );
  await f.ok("importBankStatement", {
    rows: [
      { ...row, reference: "BAD-SUFFIX", description: row.description + "X" },
    ],
  });
  assert.equal(
    f.db
      .prepare(
        "SELECT matched_invoice_id FROM bank_statement_rows WHERE reference='BAD-SUFFIX'",
      )
      .get().matched_invoice_id,
    null,
  );
  const proposal = f.db.prepare("SELECT * FROM bank_statement_rows").get();
  await f.ok("postBankMatch", { id: proposal.id });
  assert.equal(
    (await f.action("postBankMatch", { id: proposal.id })).status,
    400,
  );
  assert.equal(readState(f.db, f.branch).ops.receipts.length, 1);
  const out = f.db.prepare("SELECT * FROM outbox").get();
  assert.equal(out.status, "pending_configuration");
  assert.equal(out.channel, "sms");
  await f.ok("importBankStatement", {
    rows: [{ ...row, reference: "OVER", amount: 999999 }],
  });
  assert.equal(
    f.db
      .prepare(
        "SELECT matched_invoice_id FROM bank_statement_rows WHERE reference='OVER'",
      )
      .get().matched_invoice_id,
    null,
  );
  const expense = await f.ok("expense", {
    category: "Khác",
    amount: 5000,
    date: today(),
    description: "Materials",
    method: "Tiền mặt",
  });
  assert.equal(
    (
      await f.action("attachEvidence", {
        expenseId: expense,
        filename: "bad.png",
        mime: "image/png",
        base64: Buffer.from("not an image").toString("base64"),
      })
    ).status,
    400,
  );
  const bytes =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a4JkAAAAASUVORK5CYII=";
  const evidence = await f.ok("attachEvidence", {
    expenseId: expense,
    filename: "receipt.png",
    mime: "image/png",
    base64: bytes,
  });
  const image = await f.request(
    `/api/branches/${f.branch}/evidence/${evidence}`,
    undefined,
    f.owner,
  );
  assert.equal(image.status, 200);
  assert.equal(image.data.toString("base64"), bytes);
  const parent = await f.account("guardian@pdf.test", "parent", {
    studentId: c.student,
  });
  assert.equal(
    (
      await f.request(
        `/api/branches/${f.branch}/evidence/${evidence}`,
        undefined,
        parent,
      )
    ).status,
    403,
  );
});

test("PDF v3: 100-student opt-in demo, real role login, distribution confirmations, revision and period locks", async (t) => {
  const f = await fixture(t);
  await f.ok("loadPdfDemo", { password });
  const state = readState(f.db, f.branch);
  assert.equal(state.ops.students.length, 100);
  assert.equal(state.ops.teachers.length, 7);
  assert.equal(state.warehouse, null);
  assert.equal((await f.action("loadPdfDemo", { password })).status, 400);
  const login = async (email) => {
    const r = await f.request("/api/login", { email, password });
    assert.equal(r.status, 200);
    return { cookie: r.cookie, csrf: r.data.csrf };
  };
  const lan = await login("lan.pdf@demo.invalid"),
    tuan = await login("tuan.pdf@demo.invalid"),
    teacher = await login("ha.pdf@demo.invalid");
  const lesson = state.ops.lessons.find(
    (l) =>
      l.teacherId === "GV-1" &&
      !state.ops.checkins.some((c) => c.lessonId === l.id),
  );
  await f.ok("checkin", { lessonId: lesson.id, simulate: true }, teacher);
  const m = today().slice(0, 7),
    share = await f.ok("prepareDistribution", { period: m });
  assert.equal(
    (await f.action("finalizeDistribution", { id: share })).status,
    400,
  );
  await f.ok("confirmShare", { id: share, note: "Owner reviewed" });
  await f.ok("confirmShare", { id: share, note: "Lan reviewed" }, lan);
  await f.ok("confirmShare", { id: share, note: "Tuan reviewed" }, tuan);
  assert.equal(
    (await f.action("finalizeDistribution", { id: share }, lan)).status,
    403,
  );
  await f.ok("expense", {
    category: "Khác",
    amount: 12345,
    date: today(),
    description: "New costs",
    method: "Tiền mặt",
  });
  assert.equal(
    (await f.action("finalizeDistribution", { id: share })).status,
    400,
  );
  await f.ok("refreshDistribution", { id: share });
  assert.equal(
    f.db.prepare("SELECT revision FROM profit_periods WHERE id=?").get(share)
      .revision,
    2,
  );
  assert.equal(
    (await f.action("finalizeDistribution", { id: share })).status,
    400,
  );
  for (const auth of [f.owner, lan, tuan])
    await f.ok(
      "confirmShare",
      { id: share, note: "Reviewed revised calculation" },
      auth,
    );
  await f.ok("finalizeDistribution", { id: share });
  assert.equal(
    f.db.prepare("SELECT count(*) n FROM profit_confirmations").get().n,
    6,
  );
  await f.ok("lockPeriod", { period: m, reason: "Reviewed and closed" });
  const invoice = state.ops.invoices[0];
  assert.equal(
    (
      await f.action("payment", {
        invoiceId: invoice.id,
        amount: 1,
        method: "Tiền mặt",
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await f.action("expense", {
        category: "Khác",
        amount: 1,
        date: today(),
        description: "Blocked",
        method: "Tiền mặt",
      })
    ).status,
    400,
  );
  assert.equal((await f.action("createPayroll", { month: m })).status, 400);
  const request = await f.ok(
    "requestReopen",
    { period: m, reason: "Correct a receipt" },
    lan,
  );
  assert.equal(
    (await f.action("approveReopen", { id: request }, lan)).status,
    403,
  );
  await f.ok("approveReopen", { id: request });
  await f.ok("expense", {
    category: "Khác",
    amount: 1,
    date: today(),
    description: "Allowed after approval",
    method: "Tiền mặt",
  });
  assert.equal(
    f.db.prepare("SELECT status FROM period_locks").get().status,
    "open",
  );
  await f.ok("refreshDistribution", { id: share });
  assert.equal(
    f.db.prepare("SELECT count(*) n FROM profit_revisions").get().n,
    3,
  );
  await f.ok("careSchedule", { enabled: "yes" });
  assert.deepEqual(runWeeklyCare(f.db), [f.branch]);
  assert.deepEqual(runWeeklyCare(f.db), []);
  assert.equal(f.db.prepare("SELECT count(*) n FROM care_runs").get().n, 1);
  assert.equal(careWeek(new Date("2026-11-29T18:00:00Z")), "2026-11-30");
  await f.ok("careSchedule", { enabled: "no" });
  assert.deepEqual(runWeeklyCare(f.db, new Date("2026-12-07T00:00:00Z")), []);
  await f.ok("agent", {});
  const snapshot = await f.request(
    `/api/branches/${f.branch}/state`,
    undefined,
    f.owner,
  );
  assert.equal(
    snapshot.data.presentation.analysis.sourceRevision,
    snapshot.data.state.ops.revision,
  );
  assert(
    snapshot.data.state.ops.drafts.length +
      snapshot.data.state.ops.tasks.length >
      0,
  );
  const work = await f.course();
  assert.equal((await f.action("loadPdfDemo", { password })).status, 400);
});

test("PDF v3: simulation is blocked in a non-demo branch and no account can confirm another allocation", async (t) => {
  const f = await fixture(t),
    c = await f.course(),
    teacher = await f.account("teacher@pdf.test", "teacher", {
      teacherId: c.teacher,
    });
  assert.equal(
    (
      await f.action(
        "checkin",
        { lessonId: c.lesson.id, simulate: true },
        teacher,
      )
    ).status,
    400,
  );
  const unrelated = await f.account("unrelated@pdf.test", "director");
  const member = await f.ok("member", {
    name: "Owner",
    contribution: "capital",
    capital: 100000,
    ownership: 100,
    responsibility: "Operate",
    accountId: f.owner.id,
  });
  await f.ok("agreement", {
    name: "Single owner",
    effective: today(),
    terms: "All profit",
    benefits: [{ memberId: member, percent: 100 }],
  });
  const share = await f.ok("prepareDistribution", {
    period: today().slice(0, 7),
  });
  assert.equal(
    (await f.action("confirmShare", { id: share, note: "Attempt" }, unrelated))
      .status,
    400,
  );
  await f.ok("contribution", {
    memberId: member,
    kind: "labor",
    amount: 10000,
    percent: 0,
    date: today(),
    terms: "No automatic ownership",
  });
  assert.equal(f.db.prepare("SELECT count(*) n FROM contributions").get().n, 1);
});
