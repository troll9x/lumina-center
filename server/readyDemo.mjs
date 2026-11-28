import { randomUUID } from "node:crypto";
import {
  readState,
  writeState,
  transaction,
  id,
  timestamp,
} from "./database.mjs";
import { createBranch, execute, addAccount } from "./service.mjs";
import { passwordHash } from "./security.mjs";
import { today } from "../src/utils.ts";
import { transferReference } from "../src/directReports.ts";
export const DEMO_PASSWORD = "DemoTTV!2026#";
export const DEMO_ACCOUNTS = [
  {
    name: "Anh Minh · người đứng tên",
    email: "minh.demo@demo.invalid",
    role: "owner",
  },
  { name: "Cô Hà · giáo viên", email: "ha.pdf@demo.invalid", role: "teacher" },
  {
    name: "Kế toán Lan Anh",
    email: "ketoan.demo@demo.invalid",
    role: "accountant",
  },
  {
    name: "Chị Lan · thành viên",
    email: "lan.pdf@demo.invalid",
    role: "director",
  },
  {
    name: "Anh Tuấn · thành viên",
    email: "tuan.pdf@demo.invalid",
    role: "director",
  },
  { name: "Tư vấn Mai", email: "tuvan.demo@demo.invalid", role: "admissions" },
  {
    name: "Phụ huynh Minh An",
    email: "phuhuynh.demo@demo.invalid",
    role: "parent",
  },
  {
    name: "Học viên Minh An",
    email: "hocvien.demo@demo.invalid",
    role: "student",
  },
];
export function readyDemoInfo(db, enabled = false) {
  if (!enabled) return null;
  const row = db
    .prepare(
      "SELECT r.data,r.branch_id FROM records r JOIN branches b ON b.id=r.branch_id WHERE r.kind='decision' AND json_extract(r.data,'$.demoProfile')='ready-v1' AND b.is_demo=1 LIMIT 1",
    )
    .get();
  if (!row) return null;
  return {
    ...JSON.parse(row.data),
    branchId: row.branch_id,
    accounts: DEMO_ACCOUNTS,
    password: DEMO_PASSWORD,
  };
}
export function prepareReadyDemo(db) {
  const existing = readyDemoInfo(db, true);
  if (existing) return { ...existing, reused: true };
  if (
    db.prepare("SELECT count(*) n FROM accounts").get().n ||
    db.prepare("SELECT count(*) n FROM branches").get().n
  )
    throw new Error(
      "DB đã có dữ liệu khác. Chỉ chuẩn bị demo trên DB riêng hoàn toàn trống.",
    );
  let owner, branch;
  transaction(db, () => {
    owner = id("demo-owner");
    db.prepare("INSERT INTO accounts VALUES(?,?,?,?,1,?)").run(
      owner,
      DEMO_ACCOUNTS[0].email,
      "Anh Minh",
      passwordHash(DEMO_PASSWORD),
      timestamp(),
    );
    branch = createBranch(db, {
      name: "Trung tâm Tri Thức Việt · DEMO",
      address: "Cơ sở minh họa",
      legalForm: "Phục vụ thuyết trình",
    });
    db.prepare("INSERT INTO grants VALUES(?,?,'owner',NULL,NULL)").run(
      owner,
      branch,
    );
    db.prepare("UPDATE branches SET signer_account_id=? WHERE id=?").run(
      owner,
      branch,
    );
  });
  const actor = { account_id: owner, role: "owner", name: "Anh Minh" };
  const run = (action, payload = {}) =>
    execute(db, branch, actor, action, payload, randomUUID()).value;
  run("loadPdfDemo", { password: DEMO_PASSWORD });
  for (const a of DEMO_ACCOUNTS.filter((a) =>
    ["accountant", "admissions", "parent", "student"].includes(a.role),
  )) {
    transaction(db, () =>
      addAccount(db, actor, branch, {
        ...a,
        password: DEMO_PASSWORD,
        ...(["parent", "student"].includes(a.role)
          ? { studentId: "HV-001" }
          : {}),
      }),
    );
  }
  const rooms = [
    "Phòng 101 · Toán",
    "Phòng 102 · Lý",
    "Phòng 103 · Hóa",
    "Phòng máy Coding",
  ].map((name) =>
    run("room", { name, capacity: 30, location: "Cơ sở minh họa" }),
  );
  run("program", {
    name: "Toán 9 · Củng cố và nâng cao",
    sessions: 16,
    description: "Ôn kiến thức, bài kiểm tra theo buổi và đánh giá cuối khóa.",
  });
  run("staff", {
    name: "Mai Thu · tư vấn viên",
    employment: "part_time",
    position: "Tư vấn tuyển sinh",
    phone: "0909000011",
  });
  run("lead", {
    name: "Phụ huynh Trần Demo Khánh",
    phone: "0909000012",
    source: "direct",
    stage: "consulted",
    notes: "Quan tâm Toán 9, muốn học thứ Ba và thứ Năm. Hồ sơ minh họa.",
  });
  run("assessment", {
    name: "Kiểm tra đầu vào Minh An",
    studentId: "HV-001",
    score: 8,
    date: today(),
    recommendation: "Tiếp tục lộ trình Toán 9 nâng cao.",
  });
  const adviser = db
    .prepare("SELECT id FROM accounts WHERE email=?")
    .get("tuvan.demo@demo.invalid");
  run("work", {
    name: "Gọi hỏi thăm học viên vắng nhiều",
    assignee: adviser.id,
    due: today(),
    status: "pending",
    notes:
      "Đối chiếu chuyên cần và trao đổi với phụ huynh trước khi đề xuất học tiếp.",
  });
  run("bank", {
    name: "Tài khoản DEMO — không chuyển tiền thật",
    bankCode: "970422",
    accountNumber: "0000000000",
    accountName: "TRUNG TAM TRI THUC VIET DEMO",
  });
  const state = readState(db, branch),
    o = state.ops;
  // A completed current-day lesson with attendance still unmarked for the live demo.
  const course = o.courses.find((c) => c.id === "PDF-LOP-1");
  const lessonId = "DEMO-BUOI-HOM-NAY";
  o.lessons.push({
    id: lessonId,
    courseId: course.id,
    date: today(),
    teacherId: "GV-1",
    substituteNote: "Buổi giả lập dành riêng cho thuyết trình",
  });
  course.start = today();
  const cash =
    o.invoices.find(
      (i) => i.studentId === "HV-005" && i.id.includes("LOP-01"),
    ) || o.invoices.find((i) => i.studentId === "HV-005");
  const bank = o.invoices.find((i) => i.courseId === "PDF-LOP-2");
  // Historical confirmations stay separate from the current month demonstration.
  transaction(db, () => writeState(db, branch, state));
  run("bookRoom", { lessonId, roomId: rooms[0] });
  run("importBankStatement", {
    rows: [
      {
        reference: "DEMO-CK-001",
        date: today(),
        amount: 50000,
        description: transferReference(bank.id),
      },
    ],
  });
  const bankRow = db
    .prepare(
      "SELECT id FROM bank_statement_rows WHERE branch_id=? AND reference='DEMO-CK-001'",
    )
    .get(branch);
  run("agent");
  const meta = {
    name: "Hồ sơ chuẩn bị demo",
    demoProfile: "ready-v1",
    effective: today(),
    terms: "Toàn bộ dữ liệu và thông tin đăng nhập chỉ dùng cho demo cục bộ.",
    preparedAt: today(),
    scenario: {
      lessonId,
      cashInvoiceId: cash.id,
      bankInvoiceId: bank.id,
      bankRowId: bankRow.id,
      waitingCourseId: "LOP-08",
      teacherId: "GV-1",
      month: today().slice(0, 7),
    },
  };
  transaction(db, () =>
    db
      .prepare("INSERT INTO records VALUES(?,?,?,?,?,?)")
      .run(
        id("demo-profile"),
        branch,
        "decision",
        JSON.stringify(meta),
        owner,
        timestamp(),
      ),
  );
  return readyDemoInfo(db, true);
}
