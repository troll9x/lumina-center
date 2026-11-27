import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
export const hashToken = (value) =>
  createHash("sha256").update(value).digest("hex");
export function passwordHash(password) {
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128
  )
    throw new Error("Mật khẩu cần từ 12 đến 128 ký tự.");
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}
export function verifyPassword(password, stored) {
  const [salt, key] = stored.split(":");
  const actual = scryptSync(String(password).slice(0, 128), salt, 64);
  const expected = Buffer.from(key, "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
export const roleLabels = {
  owner: "Người đứng tên / chủ sở hữu",
  director: "Thành viên điều hành",
  branch_manager: "Quản lý cơ sở",
  accountant: "Kế toán",
  admissions: "Tuyển sinh",
  teacher: "Giáo viên",
  student: "Học viên",
  parent: "Phụ huynh",
};
const leadership = ["owner", "director", "branch_manager"];
const policies = {
  careSchedule: ["owner", "director", "branch_manager"],
  loadPdfDemo: ["owner"],
  linkMember: ["owner"],
  contribution: ["owner", "director"],
  prepareDistribution: ["owner", "director"],
  refreshDistribution: ["owner"],
  confirmShare: ["owner", "director"],
  finalizeDistribution: ["owner"],
  lockPeriod: ["owner"],
  requestReopen: [...leadership, "accountant"],
  approveReopen: ["owner"],
  attachEvidence: [...leadership, "accountant"],
  importBankStatement: [...leadership, "accountant"],
  postBankMatch: [...leadership, "accountant"],
  guardianConsent: [...leadership, "admissions"],
  completeWork: [...leadership, "admissions", "accountant", "teacher"],
  student: [...leadership, "admissions"],
  enroll: [...leadership, "admissions"],
  studentStatus: [...leadership, "admissions"],
  teacher: leadership,
  course: leadership,
  openCourse: leadership,
  substitute: leadership,
  checkin: ["teacher"],
  attendance: ["teacher"],
  reminder: [...leadership, "teacher", "accountant"],
  payment: [...leadership, "accountant"],
  createPayroll: [...leadership, "accountant"],
  approvePayroll: ["owner", "director"],
  payPayroll: [...leadership, "accountant"],
  expense: [...leadership, "accountant"],
  approveDraft: leadership,
  skipDraft: leadership,
  saveDraft: leadership,
  completeTask: [...leadership, "admissions"],
  settings: leadership,
  subject: leadership,
  etl: [],
  adjustment: [...leadership, "accountant"],
  approveAdjustment: ["owner", "director"],
  rejectAdjustment: ["owner", "director"],
  lifecycle: [...leadership, "admissions"],
  reschedule: leadership,
  bookRoom: leadership,
  agent: leadership,
  member: ["owner"],
  memberChange: ["owner"],
  agreement: ["owner", "director"],
  decision: ["owner", "director"],
  staff: leadership,
  contract: leadership,
  work: [...leadership, "admissions"],
  lead: [...leadership, "admissions"],
  assessment: [...leadership, "admissions"],
  program: leadership,
  room: leadership,
  equipment: leadership,
  reconciliation: [...leadership, "accountant"],
  recognition: [...leadership, "accountant"],
  distribution: [],
  bank: ["owner", "director"],
  addSubject: leadership,
  createStaffPayroll: [...leadership, "accountant"],
  approveStaffPayroll: ["owner", "director"],
  payStaffPayroll: [...leadership, "accountant"],
  enquiryConvert: [...leadership, "admissions"],
  leadUpdate: [...leadership, "admissions"],
  billMonth: [...leadership, "accountant"],
};
export function allowed(role, action) {
  return (policies[action] || []).includes(role);
}
export function check(role, action) {
  if (!allowed(role, action))
    throw Object.assign(
      new Error("Bạn không có quyền thực hiện thao tác này."),
      { status: 403 },
    );
}
export function session(db, req) {
  const cookie = String(req.headers.cookie || "")
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith("ttv_session="));
  if (!cookie) return null;
  const token = cookie.slice("ttv_session=".length);
  return db
    .prepare(
      "SELECT s.*,a.name,a.email FROM sessions s JOIN accounts a ON a.id=s.account_id WHERE token_hash=? AND expires_at>? AND a.active=1",
    )
    .get(hashToken(token), Date.now());
}
export function newSession(db, account) {
  const token = randomBytes(32).toString("hex"),
    csrf = randomBytes(24).toString("hex");
  db.prepare("DELETE FROM sessions WHERE expires_at<=?").run(Date.now());
  db.prepare("INSERT INTO sessions VALUES(?,?,?,?)").run(
    hashToken(token),
    account,
    csrf,
    Date.now() + 8 * 60 * 60 * 1000,
  );
  return { token, csrf };
}
export function grant(db, account, branch) {
  const row = db
    .prepare("SELECT * FROM grants WHERE account_id=? AND branch_id=?")
    .get(account, branch);
  if (!row)
    throw Object.assign(new Error("Không có quyền truy cập cơ sở này."), {
      status: 403,
    });
  return row;
}
export const permissions = (role) =>
  Object.keys(policies).filter((a) => allowed(role, a));
