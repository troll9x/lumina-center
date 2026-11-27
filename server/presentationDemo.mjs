import { seedPresentationState } from "../src/presentationSeed.ts";
import { id, timestamp } from "./database.mjs";
import { passwordHash } from "./security.mjs";
import { ensure, today } from "../src/utils.ts";
export function loadPresentationDemo(db, branch, actor, state, p) {
  ensure(
    Object.entries(state.ops)
      .filter(
        ([key, value]) =>
          Array.isArray(value) && !["users", "audit"].includes(key),
      )
      .every(([, value]) => value.length === 0) &&
      db.prepare("SELECT count(*) n FROM records WHERE branch_id=?").get(branch)
        .n === 0,
    "Chỉ nạp mẫu khi cơ sở hoàn toàn trống; không ghi đè dữ liệu đang có.",
  );
  const hash = passwordHash(p.password);
  const accounts = [actor.account_id];
  for (const [name, email] of [
    ["Chị Lan", "lan.pdf@demo.invalid"],
    ["Anh Tuấn", "tuan.pdf@demo.invalid"],
  ]) {
    ensure(
      !db.prepare("SELECT 1 FROM accounts WHERE email=?").get(email),
      "Email mẫu đã tồn tại. Tạo cơ sở demo riêng trong DB khác nếu cần.",
    );
    const key = id("demo-account");
    db.prepare("INSERT INTO accounts VALUES(?,?,?,?,1,?)").run(
      key,
      email,
      name,
      hash,
      timestamp(),
    );
    db.prepare("INSERT INTO grants VALUES(?,?,'director',NULL,NULL)").run(
      key,
      branch,
    );
    accounts.push(key);
  }
  const teacherAccount = id("demo-teacher");
  ensure(
    !db
      .prepare("SELECT 1 FROM accounts WHERE email=?")
      .get("ha.pdf@demo.invalid"),
    "Email giáo viên mẫu đã tồn tại.",
  );
  db.prepare("INSERT INTO accounts VALUES(?,?,?,?,1,?)").run(
    teacherAccount,
    "ha.pdf@demo.invalid",
    "Cô Hà (demo)",
    hash,
    timestamp(),
  );
  db.prepare("INSERT INTO grants VALUES(?,?,'teacher',?,NULL)").run(
    teacherAccount,
    branch,
    "GV-1",
  );
  const members = [];
  for (const [i, name] of ["Anh Minh", "Chị Lan", "Anh Tuấn"].entries()) {
    const key = id("member"),
      cash = [60000000, 40000000, 0][i];
    members.push(key);
    db.prepare("INSERT INTO records VALUES(?,?,?,?,?,?)").run(
      key,
      branch,
      "member",
      JSON.stringify({
        name,
        contribution: i === 2 ? "labor" : "capital",
        capital: cash,
        ownership: [60, 40, 0][i],
        responsibility:
          i === 2
            ? "Góp công vận hành theo thỏa thuận mẫu"
            : "Góp vốn và điều hành theo thỏa thuận mẫu",
        accountId: accounts[i],
        teacherId: i === 2 ? "GV-2" : "",
      }),
      actor.account_id,
      timestamp(),
    );
    db.prepare("INSERT INTO contributions VALUES(?,?,?,?,?,?,?,?,?,?)").run(
      id("contribution"),
      branch,
      key,
      i === 2 ? "labor" : "capital",
      i === 2 ? 25000000 : cash,
      [50, 30, 20][i],
      today(),
      "Giá trị/tỷ lệ quy đổi do các bên thỏa thuận trong dữ liệu mẫu; không tự tạo quyền sở hữu.",
      actor.account_id,
      timestamp(),
    );
  }
  db.prepare("INSERT INTO records VALUES(?,?,?,?,?,?)").run(
    id("agreement"),
    branch,
    "agreement",
    JSON.stringify({
      name: "Thỏa thuận mẫu PDF v3",
      effective: today(),
      terms:
        "Chia 50/30/20 sau dự phòng 10%; góp công và quyền sở hữu là hai dữ liệu riêng.",
      benefits: members.map((memberId, i) => ({
        memberId,
        name: ["Anh Minh", "Chị Lan", "Anh Tuấn"][i],
        percent: [50, 30, 20][i],
      })),
    }),
    actor.account_id,
    timestamp(),
  );
  db.prepare("UPDATE branches SET is_demo=1 WHERE id=?").run(branch);
  return seedPresentationState();
}
