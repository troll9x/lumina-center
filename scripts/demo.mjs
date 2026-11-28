import {
  existsSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  unlinkSync,
} from "node:fs";
import { resolve, dirname } from "node:path";
import { spawn } from "node:child_process";
import { openDatabase, backupDatabase } from "../server/database.mjs";
import { prepareReadyDemo } from "../server/readyDemo.mjs";
const fresh = process.argv.includes("--fresh");
mkdirSync("data", { recursive: true });
let active = "data/demo-tri-thuc-viet.sqlite";
if (!fresh && existsSync("data/demo-active.json")) {
  const saved = JSON.parse(readFileSync("data/demo-active.json", "utf8")).file;
  if (
    typeof saved !== "string" ||
    dirname(resolve(saved)) !== resolve("data") ||
    !resolve(saved).includes("demo-tri-thuc-viet")
  )
    throw new Error("Đường dẫn DB demo không hợp lệ.");
  active = saved;
}
const file = resolve(
  fresh ? `data/demo-tri-thuc-viet-${Date.now()}.sqlite` : active,
);
const isNew = !existsSync(file);
const working = isNew
  ? resolve(`data/demo-building-${Date.now()}.sqlite`)
  : file;
const db = openDatabase(working);
let info;
try {
  info = prepareReadyDemo(db);
  if (isNew) await backupDatabase(db, file);
} finally {
  db.close();
  if (isNew && dirname(working) === resolve("data"))
    for (const suffix of ["", "-wal", "-shm"]) {
      const target = working + suffix;
      if (existsSync(target)) unlinkSync(target);
    }
}
writeFileSync(
  "data/demo-active.json",
  JSON.stringify({ file }, null, 2),
  "utf8",
);
writeFileSync(
  "data/THONG_TIN_DEMO.txt",
  `DB: ${file}\nNgày mẫu: ${info.preparedAt}\nMật khẩu chung chỉ dùng cho demo: ${info.password}\n${info.accounts.map((a) => a.name + " · " + a.email).join("\n")}\n`,
  "utf8",
);
console.log("Dữ liệu demo đã sẵn sàng:", file);
console.log("Mở http://127.0.0.1:5176/ — chọn vai trò để đăng nhập.");
if (info.reused)
  console.log(
    "Giữ nguyên dữ liệu demo đã thao tác. Muốn bộ mới: npm run demo:fresh (tạo DB mới, không xóa DB cũ).",
  );
if (!process.argv.includes("--prepare-only")) {
  const child = spawn(process.execPath, ["scripts/dev.mjs"], {
    stdio: "inherit",
    windowsHide: true,
    env: {
      ...process.env,
      TTV_DATABASE: file,
      TTV_PORT: "3042",
      TTV_WEB_PORT: "5176",
      TTV_DEMO_MODE: "1",
    },
  });
  child.on("exit", (code) => {
    process.exitCode = code || 0;
  });
  child.on("error", (e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
  process.on("SIGINT", () => child.kill());
  process.on("SIGTERM", () => child.kill());
}
