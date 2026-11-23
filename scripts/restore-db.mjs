import { DatabaseSync } from "node:sqlite";
import { existsSync, copyFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
// Offline, copy-to-new-path only. Never overwrite a running/live database.
const [source, target] = process.argv.slice(2);
if (!source || !target)
  throw new Error(
    "Cách dùng: node scripts/restore-db.mjs <backup.sqlite> <đường-dẫn-db-MỚI>",
  );
const from = resolve(source),
  to = resolve(target);
if (existsSync(to))
  throw new Error("Đích đã tồn tại. Chọn đường dẫn mới; không ghi đè dữ liệu.");
const db = new DatabaseSync(from, { readOnly: true });
try {
  if (db.prepare("PRAGMA integrity_check").get().integrity_check !== "ok")
    throw new Error("Bản sao lỗi toàn vẹn.");
  if (db.prepare("PRAGMA foreign_key_check").all().length)
    throw new Error("Bản sao lỗi khóa ngoại.");
  if (
    !db
      .prepare("SELECT 1 FROM sqlite_master WHERE name='schema_migrations'")
      .get()
  )
    throw new Error("Không phải DB của ứng dụng.");
} finally {
  db.close();
}
mkdirSync(dirname(to), { recursive: true });
copyFileSync(from, to);
const restored = new DatabaseSync(to);
try {
  restored.exec("DELETE FROM sessions");
} finally {
  restored.close();
}
console.log(
  "Đã phục hồi sang đường dẫn mới và thu hồi phiên cũ. Đặt TTV_DATABASE tới đường dẫn đó trước khi khởi động.",
);
