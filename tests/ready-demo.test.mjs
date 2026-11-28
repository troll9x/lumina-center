import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createApp } from "../server/app.mjs";
import { openDatabase, readState } from "../server/database.mjs";
import {
  prepareReadyDemo,
  readyDemoInfo,
  DEMO_PASSWORD,
} from "../server/readyDemo.mjs";
import { invoiceBalance } from "../src/finance.ts";
import { today } from "../src/utils.ts";
test("ready demo: eight real logins and complete six-step presentation over HTTP", async (t) => {
  const db = openDatabase(":memory:");
  const info = prepareReadyDemo(db);
  const app = createApp({ db, demoMode: true });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  t.after(async () => {
    await new Promise((r) => app.server.close(r));
    db.close();
  });
  const base = "http://127.0.0.1:" + app.server.address().port,
    origin = "http://127.0.0.1:5174";
  async function req(path, body, auth = {}) {
    const r = await fetch(base + path, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: origin,
        Cookie: auth.cookie || "",
        "X-CSRF-Token": auth.csrf || "",
        "Idempotency-Key": randomUUID(),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return {
      status: r.status,
      data: await r.json(),
      cookie: r.headers.get("set-cookie")?.split(";")[0],
    };
  }
  async function login(email) {
    const r = await req("/api/login", { email, password: DEMO_PASSWORD });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    return { cookie: r.cookie, csrf: r.data.csrf };
  }
  async function action(action, payload, auth) {
    const r = await req(
      `/api/branches/${info.branchId}/actions`,
      { action, payload },
      auth,
    );
    assert.equal(r.status, 200, JSON.stringify(r.data));
    return r.data.value;
  }
  assert.equal(readyDemoInfo(db, false), null);
  assert.equal((await req("/api/status")).data.version, "3.1.0");
  assert.equal((await req("/api/status")).data.demo.accounts.length, 8);
  const accounts = {};
  for (const a of info.accounts) {
    const auth = await login(a.email);
    accounts[a.email] = auth;
    const r = await req(
      `/api/branches/${info.branchId}/state`,
      undefined,
      auth,
    );
    assert.equal(r.status, 200);
    assert.equal(r.data.role, a.role);
    if (a.role === "teacher") assert(r.data.state.ops.students.length < 100);
    if (["student", "parent"].includes(a.role))
      assert.equal(r.data.state.ops.students.length, 1);
  }
  const owner = accounts["minh.demo@demo.invalid"],
    teacher = accounts["ha.pdf@demo.invalid"],
    accountant = accounts["ketoan.demo@demo.invalid"];
  let state = readState(db, info.branchId);
  assert.equal(state.ops.students.length, 100);
  assert.equal(state.ops.courses.length, 14);
  const member = db
    .prepare("SELECT id FROM records WHERE kind='member' LIMIT 1")
    .get();
  await action(
    "contribution",
    {
      memberId: member.id,
      kind: "capital",
      amount: 1000000,
      percent: 50,
      date: today(),
      terms: "Presentation contribution",
    },
    owner,
  );
  const openEarly = await req(
    `/api/branches/${info.branchId}/actions`,
    { action: "openCourse", payload: { id: "LOP-08" } },
    owner,
  );
  assert.equal(openEarly.status, 400);
  await action(
    "student",
    {
      name: "Nguyễn Demo Việt",
      parent: "Phụ huynh Demo Việt",
      zalo: "0909000099",
      birth: "2011-05-05",
      grade: 9,
      school: "Trường minh họa",
      courseId: "LOP-08",
    },
    owner,
  );
  await action("openCourse", { id: "LOP-08" }, owner);
  state = readState(db, info.branchId);
  assert.equal(state.ops.students.length, 101);
  assert.equal(
    state.ops.invoices.filter((i) => i.courseId === "LOP-08").length,
    3,
  );
  await action("checkin", { lessonId: info.scenario.lessonId }, teacher);
  const course = state.ops.lessons.find(
    (l) => l.id === info.scenario.lessonId,
  ).courseId;
  const records = state.ops.enrollments
    .filter((e) => e.courseId === course && e.status === "Đang học")
    .map((e, i) => ({
      studentId: e.studentId,
      status: i === 0 ? "Vắng" : "Có mặt",
      score: i === 0 ? "" : 8,
    }));
  await action(
    "attendance",
    { lessonId: info.scenario.lessonId, records },
    teacher,
  );
  const before = invoiceBalance(
    state.ops,
    state.ops.invoices.find((i) => i.id === info.scenario.cashInvoiceId),
  );
  await action(
    "payment",
    {
      invoiceId: info.scenario.cashInvoiceId,
      amount: 100000,
      method: "Tiền mặt",
    },
    accountant,
  );
  await action("postBankMatch", { id: info.scenario.bankRowId }, accountant);
  state = readState(db, info.branchId);
  assert.equal(
    invoiceBalance(
      state.ops,
      state.ops.invoices.find((i) => i.id === info.scenario.cashInvoiceId),
    ),
    before - 100000,
  );
  const payroll = await action(
    "createPayroll",
    {
      teacherId: "GV-1",
      month: info.scenario.month,
      adjustment: 0,
      note: "Live demo",
    },
    owner,
  );
  await action("approvePayroll", { id: payroll }, owner);
  await action("payPayroll", { id: payroll, method: "Tiền mặt" }, accountant);
  const share = await action(
    "prepareDistribution",
    { period: info.scenario.month },
    owner,
  );
  for (const email of [
    "minh.demo@demo.invalid",
    "lan.pdf@demo.invalid",
    "tuan.pdf@demo.invalid",
  ])
    await action(
      "confirmShare",
      { id: share, note: "Checked my share" },
      accounts[email],
    );
  await action("finalizeDistribution", { id: share }, owner);
  await action("agent", {}, owner);
  state = readState(db, info.branchId);
  assert(state.ops.tasks.length > 0);
  assert(state.ops.drafts.some((d) => d.kind === "Mời học tiếp"));
  assert(state.ops.drafts.some((d) => d.kind === "Nhắc học phí"));
  const draft = state.ops.drafts.find((d) => d.status === "Chờ duyệt");
  await action(
    "saveDraft",
    { id: draft.id, content: draft.content + " Cảm ơn gia đình." },
    owner,
  );
  await action("approveDraft", { id: draft.id }, owner);
  assert(db.prepare("SELECT count(*) n FROM outbox").get().n > 0);
  await action(
    "lockPeriod",
    { period: info.scenario.month, reason: "End of presentation" },
    owner,
  );
  assert.equal(
    (
      await req(
        `/api/branches/${info.branchId}/actions`,
        {
          action: "expense",
          payload: {
            category: "Khác",
            amount: 1000,
            date: today(),
            description: "Blocked",
            method: "Tiền mặt",
          },
        },
        accountant,
      )
    ).status,
    400,
  );
  const beforeReuse = readState(db, info.branchId).ops.students.length;
  assert.equal(prepareReadyDemo(db).reused, true);
  assert.equal(readState(db, info.branchId).ops.students.length, beforeReuse);
});
test("ready demo refuses existing operational databases", () => {
  const db = openDatabase(":memory:");
  try {
    db.prepare("INSERT INTO accounts VALUES(?,?,?,?,1,?)").run(
      "existing",
      "existing@test.invalid",
      "Existing",
      "test",
      new Date().toISOString(),
    );
    assert.throws(() => prepareReadyDemo(db), /DB đã có dữ liệu khác/);
    assert.equal(db.prepare("SELECT count(*) n FROM accounts").get().n, 1);
  } finally {
    db.close();
  }
});
