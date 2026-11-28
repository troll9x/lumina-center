import { readyDemoInfo } from "./readyDemo.mjs";
import { startWeeklyCare } from "./weeklyCare.mjs";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import {
  readFileSync,
  existsSync,
  mkdtempSync,
  unlinkSync,
  rmdirSync,
} from "node:fs";
import { resolve, extname, join, relative, isAbsolute } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import {
  openDatabase,
  transaction,
  timestamp,
  id,
  audit,
  backupDatabase,
} from "./database.mjs";
import {
  passwordHash,
  verifyPassword,
  newSession,
  session,
  grant,
  roleLabels,
  check,
} from "./security.mjs";
import { createBranch, addAccount, execute, snapshot } from "./service.mjs";

export function createApp({
  databasePath = "data/tri-thuc-viet.sqlite",
  db: provided,
  staticDir = "dist",
  demoMode = process.env.TTV_DEMO_MODE === "1",
  allowedOrigins = [
    "http://127.0.0.1:5174",
    "http://localhost:5174",
    `http://127.0.0.1:${process.env.TTV_WEB_PORT || 5174}`,
    `http://localhost:${process.env.TTV_WEB_PORT || 5174}`,
    `http://127.0.0.1:${process.env.TTV_PORT || 3040}`,
    `http://localhost:${process.env.TTV_PORT || 3040}`,
  ],
} = {}) {
  const db = provided || openDatabase(databasePath),
    attempts = new Map();
  const send = (res, status, data, headers = {}) => {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "same-origin",
      ...headers,
    });
    res.end(JSON.stringify(data));
  };
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://local");
      const path = url.pathname;
      if (!path.startsWith("/api/")) {
        const root = resolve(staticDir);
        let target = resolve(root, `.${decodeURIComponent(path)}`);
        const rel = relative(root, target);
        if (rel.startsWith("..") || isAbsolute(rel))
          return send(res, 404, { error: "Không tìm thấy." });
        if (!extname(path)) target = join(root, "index.html");
        if (!existsSync(target) || !extname(target))
          return send(res, 404, {
            error: "Chạy npm run build trước khi phục vụ giao diện.",
          });
        const mime = {
          ".html": "text/html; charset=utf-8",
          ".js": "text/javascript",
          ".css": "text/css",
          ".svg": "image/svg+xml",
          ".png": "image/png",
        };
        res.writeHead(200, {
          "Content-Type": mime[extname(target)] || "application/octet-stream",
          "X-Content-Type-Options": "nosniff",
          "X-Frame-Options": "DENY",
          "Content-Security-Policy":
            "default-src 'self'; img-src 'self' data: https://img.vietqr.io; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'",
        });
        res.end(readFileSync(target));
        return;
      }
      const mutating = !["GET", "HEAD"].includes(req.method);
      if (mutating && !allowedOrigins.includes(req.headers.origin))
        return send(res, 403, { error: "Nguồn yêu cầu không được phép." });
      let body = {};
      if (mutating) {
        if (
          !String(req.headers["content-type"] || "").startsWith(
            "application/json",
          )
        )
          return send(res, 415, { error: "Cần application/json." });
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > (path.endsWith("/actions") ? 5 : 1) * 1024 * 1024)
            return send(res, 413, { error: "Yêu cầu quá lớn." });
          chunks.push(chunk);
        }
        try {
          body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
        } catch {
          return send(res, 400, { error: "JSON không hợp lệ." });
        }
        if (!body || Array.isArray(body) || typeof body !== "object")
          return send(res, 400, { error: "Nội dung không hợp lệ." });
      }
      const accountCount = db
        .prepare("SELECT count(*) AS n FROM accounts")
        .get().n;
      if (path === "/api/status" && req.method === "GET")
        return send(res, 200, {
          setupRequired: accountCount === 0,
          version: "3.1.0",
          demo: readyDemoInfo(db, demoMode),
          mode: "server",
          roles: roleLabels,
        });
      if (path === "/api/enquiry-info" && req.method === "GET") {
        const b = db
          .prepare(
            "SELECT name FROM branches WHERE id=? AND public_enquiries_enabled=1",
          )
          .get(url.searchParams.get("branch") || "");
        return b
          ? send(res, 200, b)
          : send(res, 404, {
              error: "Cơ sở chưa mở tiếp nhận đăng ký trực tuyến.",
            });
      }
      if (path === "/api/enquiries" && req.method === "POST") {
        const b = db
          .prepare(
            "SELECT 1 FROM branches WHERE id=? AND public_enquiries_enabled=1",
          )
          .get(body.branchId || "");
        if (!b)
          return send(res, 404, {
            error: "Cơ sở chưa mở tiếp nhận trực tuyến.",
          });
        const key = "enquiry:" + req.socket.remoteAddress,
          now = Date.now();
        const previous = attempts.get(key);
        const rate =
          previous && previous.until > now
            ? previous
            : { n: 0, until: now + 15 * 60 * 1000 };
        if (rate.n >= 5)
          return send(res, 429, {
            error: "Đã tiếp nhận nhiều yêu cầu, vui lòng thử lại sau 15 phút.",
          });
        rate.n++;
        attempts.set(key, rate);
        if (
          body.consent !== true ||
          !/^0\d{9}$/.test(body.phone) ||
          !["applicant", "guardian", "message"].every(
            (k) =>
              typeof body[k] === "string" &&
              body[k].trim() &&
              body[k].length <= 1000,
          )
        )
          return send(res, 400, {
            error:
              "Nhập đủ thông tin, số liên hệ 10 chữ số và xác nhận đồng ý liên hệ.",
          });
        db.prepare(
          "INSERT INTO public_enquiries VALUES(?,?,?,?,?,?,?,?,NULL)",
        ).run(
          id("enquiry"),
          body.branchId,
          body.applicant.trim(),
          body.guardian.trim(),
          body.phone,
          body.message.trim(),
          timestamp(),
          timestamp(),
        );
        return send(res, 201, { ok: true });
      }
      if (
        (path === "/api/setup" || path === "/api/login") &&
        req.method === "POST"
      ) {
        const address = req.socket.remoteAddress || "local";
        const now = Date.now();
        for (const [key, val] of attempts)
          if (val.until < now) attempts.delete(key);
        const previous = attempts.get(address) || {
          n: 0,
          until: now + 15 * 60 * 1000,
        };
        if (previous.n >= 10)
          return send(res, 429, {
            error: "Quá nhiều lần thử. Vui lòng chờ 15 phút.",
          });
        previous.n++;
        attempts.set(address, previous);
        let account;
        if (path === "/api/setup") {
          if (accountCount)
            return send(res, 409, {
              error: "Hệ thống đã có tài khoản. Đăng nhập để tiếp tục.",
            });
          account = transaction(db, () => {
            if (db.prepare("SELECT count(*) AS n FROM accounts").get().n)
              throw new Error("Hệ thống đã được thiết lập.");
            const key = id("owner");
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))
              throw new Error("Email không hợp lệ.");
            if (!String(body.name || "").trim())
              throw new Error("Nhập tên chủ sở hữu.");
            db.prepare("INSERT INTO accounts VALUES(?,?,?,?,1,?)").run(
              key,
              body.email.toLowerCase(),
              body.name,
              passwordHash(body.password),
              timestamp(),
            );
            const branch = createBranch(db, {
              name: body.centerName,
              address: body.address || "",
              legalForm: body.legalForm,
            });
            db.prepare("INSERT INTO grants VALUES(?,?,'owner',NULL,NULL)").run(
              key,
              branch,
            );
            db.prepare(
              "UPDATE branches SET signer_account_id=? WHERE id=?",
            ).run(key, branch);
            audit(
              db,
              branch,
              key,
              "Thiết lập hệ thống",
              "Tạo cơ sở và tài khoản chủ sở hữu; dữ liệu trống.",
            );
            return { id: key };
          });
        } else {
          account = db
            .prepare(
              "SELECT * FROM accounts WHERE email=? COLLATE NOCASE AND active=1",
            )
            .get(String(body.email || ""));
          // Dummy derivation makes the missing-account path comparable in cost.
          const stored =
            account?.password_hash ||
            "00000000000000000000000000000000:" +
              Buffer.alloc(64).toString("hex");
          if (!verifyPassword(body.password, stored) || !account)
            return send(res, 401, { error: "Email hoặc mật khẩu không đúng." });
        }
        attempts.delete(address);
        const s = newSession(db, account.id);
        return send(
          res,
          200,
          { csrf: s.csrf },
          {
            "Set-Cookie": `ttv_session=${s.token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${process.env.TTV_SECURE_COOKIE === "1" ? "; Secure" : ""}`,
          },
        );
      }
      const auth = session(db, req);
      if (!auth) return send(res, 401, { error: "Vui lòng đăng nhập." });
      if (mutating && req.headers["x-csrf-token"] !== auth.csrf)
        return send(res, 403, {
          error: "Phiên xác thực yêu cầu không hợp lệ.",
        });
      if (path === "/api/me" && req.method === "GET") {
        const branches = db
          .prepare(
            "SELECT b.*,g.role,g.teacher_id,g.student_id FROM grants g JOIN branches b ON b.id=g.branch_id WHERE account_id=?",
          )
          .all(auth.account_id);
        return send(res, 200, {
          id: auth.account_id,
          name: auth.name,
          email: auth.email,
          csrf: auth.csrf,
          branches,
          roles: roleLabels,
        });
      }
      if (path === "/api/logout" && req.method === "POST") {
        db.prepare("DELETE FROM sessions WHERE token_hash=?").run(
          auth.token_hash,
        );
        return send(
          res,
          200,
          { ok: true },
          {
            "Set-Cookie":
              "ttv_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0",
          },
        );
      }
      if (path === "/api/password" && req.method === "POST") {
        const user = db
          .prepare("SELECT * FROM accounts WHERE id=?")
          .get(auth.account_id);
        if (!verifyPassword(body.oldPassword, user.password_hash))
          return send(res, 403, { error: "Mật khẩu hiện tại không đúng." });
        transaction(db, () => {
          db.prepare("UPDATE accounts SET password_hash=? WHERE id=?").run(
            passwordHash(body.password),
            user.id,
          );
          db.prepare("DELETE FROM sessions WHERE account_id=?").run(user.id);
          audit(db, null, user.id, "Đổi mật khẩu", "Thu hồi mọi phiên.");
        });
        return send(res, 200, { ok: true });
      }
      if (path === "/api/backup" && req.method === "POST") {
        if (
          !db
            .prepare("SELECT 1 FROM grants WHERE account_id=? AND role='owner'")
            .get(auth.account_id)
        )
          return send(res, 403, { error: "Chỉ chủ sở hữu sao lưu hệ thống." });
        const folder = mkdtempSync(join(tmpdir(), "ttv-backup-"));
        const target = join(folder, "backup.sqlite");
        try {
          audit(
            db,
            null,
            auth.account_id,
            "Sao lưu cơ sở dữ liệu",
            "Bao gồm dữ liệu tất cả cơ sở; bản sao chứa thông tin nhạy cảm.",
          );
          await backupDatabase(db, target);
          res.writeHead(200, {
            "Content-Type": "application/vnd.sqlite3",
            "Content-Disposition":
              'attachment; filename="tri-thuc-viet-backup.sqlite"',
            "Cache-Control": "no-store",
          });
          res.end(readFileSync(target));
        } finally {
          if (existsSync(target)) unlinkSync(target);
          rmdirSync(folder);
        }
        return;
      }
      if (path === "/api/branches" && req.method === "POST") {
        if (
          !db
            .prepare("SELECT 1 FROM grants WHERE account_id=? AND role='owner'")
            .get(auth.account_id)
        )
          return send(res, 403, { error: "Chỉ chủ sở hữu tạo cơ sở." });
        const key = transaction(db, () => {
          const key = createBranch(db, body);
          db.prepare("UPDATE branches SET signer_account_id=? WHERE id=?").run(
            auth.account_id,
            key,
          );
          db.prepare("INSERT INTO grants VALUES(?,?,'owner',NULL,NULL)").run(
            auth.account_id,
            key,
          );
          audit(db, key, auth.account_id, "Tạo cơ sở", body.name);
          return key;
        });
        return send(res, 201, { value: key });
      }
      const attachment = path.match(
        /^\/api\/branches\/([^/]+)\/evidence\/([^/]+)$/,
      );
      if (attachment && req.method === "GET") {
        const g = grant(db, auth.account_id, attachment[1]);
        check(g.role, "attachEvidence");
        const file = db
          .prepare("SELECT * FROM evidence WHERE branch_id=? AND id=?")
          .get(attachment[1], attachment[2]);
        if (!file) return send(res, 404, { error: "Không tìm thấy chứng từ." });
        res.writeHead(200, {
          "Content-Type": file.mime,
          "Content-Length": file.size,
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
          "Content-Disposition": "inline",
        });
        res.end(file.bytes);
        return;
      }
      const match = path.match(
        /^\/api\/branches\/([^/]+)\/(state|actions|accounts|grants|revoke|admissions-settings)$/,
      );
      if (match) {
        const branch = decodeURIComponent(match[1]),
          action = match[2],
          g = grant(db, auth.account_id, branch),
          actor = { ...g, name: auth.name };
        if (action === "state" && req.method === "GET")
          return send(
            res,
            200,
            snapshot(
              db,
              branch,
              actor,
              url.searchParams.get("period") || undefined,
            ),
          );
        if (action === "actions" && req.method === "POST")
          return send(
            res,
            200,
            execute(
              db,
              branch,
              actor,
              body.action,
              body.payload || {},
              req.headers["idempotency-key"],
            ),
          );
        if (action === "accounts" && req.method === "POST")
          return send(res, 201, {
            value: transaction(db, () => addAccount(db, actor, branch, body)),
          });
        if (action === "admissions-settings" && req.method === "POST") {
          if (g.role !== "owner")
            return send(res, 403, {
              error: "Chỉ chủ sở hữu bật/tắt tiếp nhận công khai.",
            });
          transaction(db, () => {
            db.prepare(
              "UPDATE branches SET public_enquiries_enabled=? WHERE id=?",
            ).run(body.enabled === "true" ? 1 : 0, branch);
            audit(
              db,
              branch,
              auth.account_id,
              "Cấu hình tiếp nhận trực tuyến",
              body.enabled === "true" ? "Bật" : "Tắt",
            );
          });
          return send(res, 200, { ok: true });
        }
        if (action === "revoke" && req.method === "POST") {
          if (g.role !== "owner")
            return send(res, 403, { error: "Chỉ chủ sở hữu thu hồi quyền." });
          if (body.accountId === auth.account_id)
            return send(res, 400, {
              error: "Không tự thu hồi quyền chủ sở hữu đang đăng nhập.",
            });
          transaction(db, () => {
            if (
              !db
                .prepare(
                  "SELECT 1 FROM grants WHERE account_id=? AND branch_id=?",
                )
                .get(body.accountId, branch)
            )
              throw new Error("Tài khoản không có quyền tại cơ sở này.");
            db.prepare(
              "DELETE FROM grants WHERE account_id=? AND branch_id=?",
            ).run(body.accountId, branch);
            db.prepare("DELETE FROM sessions WHERE account_id=?").run(
              body.accountId,
            );
            audit(
              db,
              branch,
              auth.account_id,
              "Thu hồi quyền cơ sở",
              body.accountId,
            );
          });
          return send(res, 200, { ok: true });
        }
        if (action === "grants" && req.method === "POST") {
          if (g.role !== "owner")
            return send(res, 403, { error: "Chỉ chủ sở hữu quản lý quyền." });
          if (body.accountId === auth.account_id)
            return send(res, 400, {
              error: "Không tự thay đổi quyền của phiên chủ sở hữu.",
            });
          if (!roleLabels[body.role])
            return send(res, 400, { error: "Vai trò không hợp lệ." });
          const state = snapshot(db, branch, actor).state;
          if (
            body.role === "teacher" &&
            !state.ops.teachers.some((t) => t.id === body.teacherId)
          )
            return send(res, 400, { error: "Chọn giáo viên thuộc cơ sở." });
          if (
            ["parent", "student"].includes(body.role) &&
            !state.ops.students.some((s) => s.id === body.studentId)
          )
            return send(res, 400, { error: "Chọn học viên thuộc cơ sở." });
          transaction(db, () => {
            if (
              !db
                .prepare("SELECT 1 FROM accounts WHERE id=?")
                .get(body.accountId)
            )
              throw new Error("Tài khoản không tồn tại.");
            db.prepare(
              "INSERT INTO grants VALUES(?,?,?,?,?) ON CONFLICT(account_id,branch_id) DO UPDATE SET role=excluded.role,teacher_id=excluded.teacher_id,student_id=excluded.student_id",
            ).run(
              body.accountId,
              branch,
              body.role,
              body.teacherId || null,
              body.studentId || null,
            );
            db.prepare("DELETE FROM sessions WHERE account_id=?").run(
              body.accountId,
            );
            audit(
              db,
              branch,
              auth.account_id,
              "Cập nhật quyền",
              `${body.accountId} · ${body.role}`,
            );
          });
          return send(res, 200, { ok: true });
        }
      }
      return send(res, 404, { error: "API không tồn tại." });
    } catch (e) {
      const known = e.code?.startsWith("ERR_SQLITE");
      send(res, e.status || 400, {
        error: known
          ? "Dữ liệu vi phạm ràng buộc hoặc đã tồn tại."
          : String(e.message || "Không thực hiện được yêu cầu.").slice(0, 500),
      });
    }
  });
  return { server, db };
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const port = Number(process.env.TTV_PORT || 3040);
  const { server, db } = createApp({
    databasePath: process.env.TTV_DATABASE || "data/tri-thuc-viet.sqlite",
  });
  const stopCare = startWeeklyCare(db);
  server.on("close", stopCare);
  server.listen(port, "127.0.0.1", () =>
    console.log(`Tri Thuc Viet API: http://127.0.0.1:${port}/quan-tri`),
  );
}
