import QRCode from "qrcode";
import { DemoGuide, DemoAccounts, simpleActions } from "./DemoGuide";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Building2,
  Users,
  BookOpen,
  Wallet,
  ShieldCheck,
  GraduationCap,
  LogOut,
  RefreshCw,
  Download,
  Plus,
  Printer,
} from "lucide-react";
import { Panel, PageHeader, Metric, Empty, Field, Badge } from "../components";
import { money, today, dateLabel } from "../utils";
import { invoiceBalance } from "../finance";
import { risks, suggestedClasses } from "../warehouse";
import { forms, type FormSpec } from "./forms";
import { PresentationPanels } from "./PresentationPanels";
import { transferReference } from "../directReports";
import {
  readDrafts,
  saveDraft,
  discardDraft,
  syncDrafts,
} from "../offlineDrafts";
import "./manage.css";

type Row = Record<string, any>;
type Session = {
  id: string;
  name: string;
  email: string;
  csrf: string;
  branches: Row[];
  roles: Record<string, string>;
};
type Snapshot = {
  state: Row;
  extra: Record<string, Row[]>;
  permissions: string[];
  role: string;
  branch: Row;
  report: Row | null;
  adjustments: Row[];
  logs: Row[];
  bank: Row | null;
  bookings: Row[];
  outbox: Row[];
  accounts: Row[];
  staffPayrolls: Row[];
  directory: Row[];
  presentation: Row | null;
};
const modules = [
  ["finance", "Tài chính", Wallet],
  ["organization", "Góp vốn và phân chia", Building2],
  ["staff", "Giáo viên và lương", GraduationCap],
  ["students", "Học viên và lớp học", Users],
  ["intelligence", "Báo cáo và chăm sóc", BookOpen],
  ["security", "Quản trị hệ thống", ShieldCheck],
] as const;
async function api(path: string, csrf = "", body?: any, key?: string) {
  const response = await fetch(path, {
    credentials: "same-origin",
    ...(body === undefined
      ? {}
      : {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": csrf,
            ...(key ? { "Idempotency-Key": key } : {}),
          },
          body: JSON.stringify(body),
        }),
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.error || "Không thực hiện được yêu cầu.");
  return data;
}
export function EnquiryForm() {
  const branch = new URLSearchParams(location.search).get("co-so") || "";
  const [name, setName] = useState(""),
    [error, setError] = useState(""),
    [sent, setSent] = useState(false),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    api(`/api/enquiry-info?branch=${encodeURIComponent(branch)}`)
      .then((r) => setName(r.name))
      .catch((e) => setError(e.message));
  }, [branch]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await api("/api/enquiries", "", {
        ...Object.fromEntries(fd),
        branchId: branch,
        consent: fd.get("consent") === "on",
      });
      setSent(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="manage-auth">
      <section className="manage-auth-card">
        <BookOpen size={36} />
        <h1>{name || "Đăng ký tư vấn"}</h1>
        <p>
          Thông tin được gửi đến bộ phận tuyển sinh để liên hệ và tư vấn lớp phù
          hợp. Đây chưa phải xác nhận ghi danh hoặc thanh toán.
        </p>
        {error && (
          <p role="alert" className="negative">
            {error}
          </p>
        )}
        {sent ? (
          <p role="status">
            Trung tâm đã tiếp nhận thông tin đăng ký. Bộ phận tuyển sinh sẽ xem
            xét và liên hệ với Anh/Chị.
          </p>
        ) : (
          name && (
            <form onSubmit={submit}>
              <Field label="Họ tên học viên">
                <input name="applicant" required maxLength={100} />
              </Field>
              <Field label="Phụ huynh/người giám hộ">
                <input name="guardian" required maxLength={100} />
              </Field>
              <Field label="Số liên hệ">
                <input name="phone" type="tel" pattern="0[0-9]{9}" required />
              </Field>
              <Field label="Môn, khối và nhu cầu tư vấn">
                <textarea name="message" required maxLength={1000} rows={4} />
              </Field>
              <label className="checkbox-row">
                <input
                  style={{ width: "auto" }}
                  name="consent"
                  type="checkbox"
                  required
                />
                Tôi đồng ý để trung tâm lưu thông tin trên và liên hệ về yêu cầu
                đăng ký này.
              </label>
              <button className="btn primary" disabled={busy}>
                {busy ? "Đang gửi…" : "Gửi đăng ký tư vấn"}
              </button>
            </form>
          )
        )}
      </section>
    </main>
  );
}
export default function ServerApp() {
  const [status, setStatus] = useState<Row | null>(null),
    [me, setMe] = useState<Session | null>(null),
    [branch, setBranch] = useState(""),
    [view, setView] = useState("intelligence"),
    [data, setData] = useState<Snapshot | null>(null),
    [period, setPeriod] = useState(today().slice(0, 7)),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [form, setForm] = useState<FormSpec | null>(null),
    [search, setSearch] = useState(""),
    [draftRevision, setDraftRevision] = useState(0),
    [showAll, setShowAll] = useState(false),
    [demoStep, setDemoStep] = useState(0);
  const seq = useRef(0);
  async function loadSession() {
    const s = await api("/api/status");
    setStatus(s);
    try {
      const m = await api("/api/me");
      setMe(m);
      if (s.demo && !me) {
        const role = m.branches[0]?.role;
        setView(
          ["teacher", "parent", "student", "admissions"].includes(role)
            ? "students"
            : role === "accountant"
              ? "finance"
              : "organization",
        );
        if (role === "teacher") setDemoStep(2);
        else if (role === "accountant") setDemoStep(3);
      }
      setBranch((b) =>
        m.branches.some((x: Row) => x.id === b) ? b : m.branches[0]?.id || "",
      );
    } catch {
      setMe(null);
    }
  }
  useEffect(() => {
    loadSession().catch((e) => setError(e.message));
  }, []);
  function selectForm(f: FormSpec) {
    if (!status?.demo) {
      setForm(f);
      return;
    }
    const scenario = status.demo.scenario;
    const defaults: Record<string, Row> = {
      student: {
        name: "Nguyễn Demo Việt",
        parent: "Phụ huynh Demo Việt",
        zalo: "0909000099",
        grade: "9",
        birth: "2011-05-05",
        school: "Trường minh họa",
        courseId: "LOP-08",
      },
      openCourse: { id: "LOP-08" },
      payment: {
        invoiceId: scenario.cashInvoiceId,
        amount: "100000",
        method: "Tiền mặt",
      },
      checkin: { lessonId: scenario.lessonId },
      attendance: { lessonId: scenario.lessonId },
      createPayroll: { teacherId: "GV-1", adjustment: "0" },
      contribution: {
        kind: "capital",
        amount: "1000000",
        percent: "50",
        terms: "Ghi nhận bổ sung phần góp minh họa",
      },
    };
    setForm({
      ...f,
      fields: f.fields.map((field) => ({
        ...field,
        value: defaults[f.action]?.[field.key] ?? field.value,
      })),
    });
  }
  async function demoLogin(email: string) {
    if (!status?.demo) return;
    setBusy(true);
    setError("");
    try {
      if (me) await api("/api/logout", me.csrf, {});
      await api("/api/login", "", { email, password: status.demo.password });
      setData(null);
      setForm(null);
      await loadSession();
      const role = status.demo.accounts.find(
        (a: Row) => a.email === email,
      )?.role;
      if (role === "teacher") {
        setDemoStep(2);
        setView("students");
      } else if (role === "accountant") {
        setDemoStep(3);
        setView("finance");
      } else if (role === "director") {
        setDemoStep(4);
        setView("organization");
      } else if (["parent", "student", "admissions"].includes(role)) {
        setView("students");
      } else if (role === "owner") {
        if (demoStep === 4) setView("organization");
        else {
          setDemoStep(0);
          setView("organization");
        }
      }
    } catch (e) {
      setError((e as Error).message);
      await loadSession();
    } finally {
      setBusy(false);
    }
  }
  async function refresh() {
    if (!branch || !me) return;
    const token = ++seq.current;
    try {
      const s = await api(
        `/api/branches/${encodeURIComponent(branch)}/state?period=${period}`,
      );
      if (token === seq.current) setData(s);
    } catch (e) {
      if (token === seq.current) setError((e as Error).message);
    }
  }
  useEffect(() => {
    setData(null);
    setForm(null);
    setSearch("");
    refresh();
    return () => {
      seq.current++;
    };
  }, [branch, period, me?.id]);
  async function perform(action: string, payload: Row, key: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const datedPayload =
        action === "payment" ? { date: today(), ...payload } : payload;
      const result = await api(
        `/api/branches/${branch}/actions`,
        me!.csrf,
        { action, payload: datedPayload },
        key,
      );
      await refresh();
      setNotice(`Đã ghi nhận thành công · ${result.value}`);
      setForm(null);
    } catch (e) {
      if (
        e instanceof TypeError &&
        (action === "attendance" ||
          (action === "payment" && payload.method === "Tiền mặt"))
      ) {
        try {
          saveDraft(localStorage, me!.id, branch, {
            key,
            action,
            payload:
              action === "payment" ? { date: today(), ...payload } : payload,
            savedAt: new Date().toISOString(),
          });
          setDraftRevision((v) => v + 1);
          setNotice(
            "Mất kết nối. Đã lưu nháp trên máy này; chưa ghi sổ, chưa cập nhật công nợ. Đồng bộ khi có mạng.",
          );
          setForm(null);
          return;
        } catch (storageError) {
          setError(`Không lưu được nháp: ${(storageError as Error).message}`);
          throw storageError;
        }
      }
      setError((e as Error).message);
      throw e;
    } finally {
      setBusy(false);
    }
  }
  async function synchronize() {
    setBusy(true);
    setError("");
    try {
      await syncDrafts(localStorage, me!.id, branch, (d) =>
        api(
          `/api/branches/${branch}/actions`,
          me!.csrf,
          { action: d.action, payload: d.payload },
          d.key,
        ),
      );
      await refresh();
      setNotice("Đã đồng bộ nháp vào dữ liệu máy chủ.");
    } catch (e) {
      setError(
        `Chưa đồng bộ xong; nháp còn lại được giữ nguyên: ${(e as Error).message}`,
      );
    } finally {
      setDraftRevision((v) => v + 1);
      setBusy(false);
    }
  }
  async function special(path: string, body: Row) {
    setBusy(true);
    setError("");
    try {
      await api(path, me?.csrf, body);
      await loadSession();
      await refresh();
      setNotice("Đã lưu thay đổi.");
      setForm(null);
    } catch (e) {
      setError((e as Error).message);
      throw e;
    } finally {
      setBusy(false);
    }
  }
  async function backup() {
    setBusy(true);
    try {
      const r = await fetch("/api/backup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": me!.csrf,
        },
        body: "{}",
      });
      if (!r.ok) throw new Error((await r.json()).error);
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `tri-thuc-viet-${today()}.sqlite`;
      a.click();
      URL.revokeObjectURL(url);
      setNotice("Đã tải bản sao. Lưu ở nơi có quyền truy cập phù hợp.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!status)
    return (
      <main className="manage-auth">
        <p role="status">Đang kết nối hệ thống…</p>
        {error && <p role="alert">{error}</p>}
      </main>
    );
  if (!me)
    return (
      <>
        <Auth
          setup={status.setupRequired}
          onSuccess={loadSession}
          demo={status.demo}
          busyDemo={busy}
          onDemoLogin={demoLogin}
        />
        {error && (
          <p role="alert" className="manage-alert error">
            {error}
          </p>
        )}
      </>
    );
  const o = data?.state.ops;
  void draftRevision;
  const offline = readDrafts(localStorage, me.id, branch);
  const visible = modules.filter(
    ([key]) =>
      key === "intelligence" ||
      key === "security" ||
      forms.some(
        (f) => f.module === key && data?.permissions.includes(f.action),
      ) ||
      (["students", "finance", "staff"].includes(key) &&
        ["teacher", "parent", "student"].includes(data?.role || "")),
  );
  const display = modules.find((m) => m[0] === view)?.[1] || "Tổng quan";
  return (
    <div className="manage-app">
      <aside className="manage-sidebar">
        <a className="manage-brand" href="/quan-tri">
          <span className="icon-box blue">
            <BookOpen />
          </span>
          <strong>
            TRI THỨC VIỆT<small>Quản trị trung tâm</small>
          </strong>
        </a>
        <nav aria-label="Các phân hệ quản trị">
          <small className="v3-nav-label">QUẢN TRỊ KINH DOANH</small>
          {visible.map(([key, title, Icon]) => (
            <button
              key={key}
              disabled={busy}
              className={view === key ? "selected" : ""}
              onClick={() => {
                setView(key);
                setForm(null);
                setSearch("");
              }}
            >
              <Icon size={19} />
              {title}
            </button>
          ))}
        </nav>
        <a href="/demo-v2">Mở bản demo v2 lưu cục bộ</a>
        <p>
          Chế độ máy chủ
          <br />
          Dữ liệu của cơ sở được chọn
        </p>
      </aside>
      <div className="manage-body">
        <header className="manage-top">
          <label>
            Cơ sở
            <select
              aria-label="Chọn cơ sở"
              disabled={busy}
              value={branch}
              onChange={(e) => {
                setBranch(e.target.value);
                setView("intelligence");
              }}
            >
              {me.branches.map((b) => (
                <option value={b.id} key={b.id}>
                  {b.name} · {me.roles[b.role]}
                </option>
              ))}
            </select>
          </label>
          <div>
            <strong>{me.name}</strong>
            <small>{me.email}</small>
          </div>
          <button
            className="btn secondary small"
            disabled={busy}
            onClick={() => special("/api/logout", {}).catch(() => {})}
          >
            <LogOut size={16} />
            Đăng xuất
          </button>
        </header>
        <main className="manage-content">
          {status.demo && (
            <>
              <DemoAccounts
                demo={status.demo}
                currentEmail={me.email}
                busy={busy}
                onLogin={demoLogin}
              />
              <DemoGuide
                step={demoStep}
                onStep={setDemoStep}
                onView={(v) => {
                  setView(v);
                  setForm(null);
                  setSearch("");
                }}
                view={view}
              />
            </>
          )}
          <PageHeader
            eyebrow="HỆ THỐNG THÔNG TIN QUẢN TRỊ"
            title={display}
            description={
              data
                ? `${data.branch.name} · ${me.roles[data.role]}`
                : "Đang nạp dữ liệu cơ sở…"
            }
          >
            <button className="btn secondary" disabled={busy} onClick={refresh}>
              <RefreshCw size={17} />
              Cập nhật
            </button>
          </PageHeader>
          {error && (
            <div className="manage-alert error" role="alert">
              {error}
              <button onClick={() => setError("")} aria-label="Đóng lỗi">
                ×
              </button>
            </div>
          )}
          {notice && (
            <div className="manage-alert" role="status">
              {notice}
              <button onClick={() => setNotice("")} aria-label="Đóng thông báo">
                ×
              </button>
            </div>
          )}
          {data && o && (
            <>
              {offline.length > 0 && (
                <Panel
                  title={`Nháp chờ đồng bộ trên máy này (${offline.length})`}
                  description="Nháp chưa ghi sổ. Chỉ đồng bộ trong tài khoản và cơ sở hiện tại; máy chủ kiểm tra lại quyền, công nợ và khóa kỳ."
                >
                  <button
                    className="btn primary"
                    disabled={busy}
                    onClick={synchronize}
                  >
                    Đồng bộ nháp
                  </button>
                  {offline.map((d) => (
                    <div className="v3-allocation" key={d.key}>
                      <span>
                        {d.action === "payment" ? "Thu tiền mặt" : "Điểm danh"}{" "}
                        · {d.savedAt} ·{" "}
                        {d.payload.amount
                          ? money(d.payload.amount)
                          : d.payload.lessonId}
                      </span>
                      <button
                        className="btn secondary small"
                        disabled={busy}
                        onClick={() => {
                          discardDraft(localStorage, me.id, branch, d.key);
                          setDraftRevision((v) => v + 1);
                        }}
                      >
                        Bỏ nháp này
                      </button>
                    </div>
                  ))}
                </Panel>
              )}
              {(view === "intelligence" || view === "finance") && (
                <>
                  <div className="manage-period">
                    <Field label="Kỳ báo cáo">
                      <select
                        aria-label="Loại kỳ báo cáo"
                        value={
                          period.includes("-Q")
                            ? "quarter"
                            : period.length === 4
                              ? "year"
                              : "month"
                        }
                        onChange={(e) =>
                          setPeriod(
                            e.target.value === "month"
                              ? today().slice(0, 7)
                              : e.target.value === "year"
                                ? today().slice(0, 4)
                                : today().slice(0, 4) +
                                  "-Q" +
                                  Math.ceil(Number(today().slice(5, 7)) / 3),
                          )
                        }
                      >
                        <option value="month">Tháng</option>
                        <option value="quarter">Quý</option>
                        <option value="year">Năm</option>
                      </select>
                      {period.includes("-Q") ? (
                        <select
                          aria-label="Quý báo cáo"
                          value={period}
                          onChange={(e) => setPeriod(e.target.value)}
                        >
                          {[0, 1, 2]
                            .flatMap((offset) =>
                              [1, 2, 3, 4].map(
                                (q) =>
                                  `${Number(today().slice(0, 4)) - offset}-Q${q}`,
                              ),
                            )
                            .map((p) => (
                              <option key={p}>{p}</option>
                            ))}
                        </select>
                      ) : (
                        <input
                          aria-label="Kỳ báo cáo"
                          type={period.length === 4 ? "number" : "month"}
                          value={period}
                          onChange={(e) => setPeriod(e.target.value)}
                        />
                      )}
                    </Field>
                    <p>
                      Lợi nhuận quản trị = thực thu thuần − chi phí, gồm lương
                      đã duyệt. Dòng tiền chỉ trừ khoản chi đã trả. Báo cáo cập
                      nhật từ dữ liệu dùng chung.
                    </p>
                  </div>
                  {data.report ? (
                    <>
                      <div className="metrics">
                        {[
                          ["Phải thu phát sinh", data.report.billed],
                          ["Thực thu thuần", data.report.income],
                          ["Doanh thu ghi nhận", data.report.recognized],
                          ["Chi phí", data.report.expenses],
                          ["Lợi nhuận quản trị", data.report.net],
                          ["Dòng tiền thuần", data.report.cashFlow],
                          ["Công nợ hiện tại", data.report.debt],
                          ["Nợ quá hạn", data.report.overdue],
                        ].map(([label, value]) => (
                          <Metric
                            key={label}
                            label={label}
                            value={money(value)}
                            detail={period}
                            icon={Wallet}
                          />
                        ))}
                      </div>
                      {(showAll || view === "intelligence") && (
                        <>
                          <Panel
                            title="Tài chính ba tháng gần đây"
                            description="Tiền thực thu, doanh thu dịch vụ đã ghi nhận và chi phí được theo dõi riêng."
                          >
                            <div style={{ height: 310, padding: 20 }}>
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={data.report.trend}>
                                  <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                  />
                                  <XAxis dataKey="month" />
                                  <YAxis
                                    tickFormatter={(v) => `${v / 1000000} tr`}
                                  />
                                  <Tooltip
                                    formatter={(value: any) =>
                                      money(Number(value))
                                    }
                                  />
                                  <Legend />
                                  <Bar
                                    name="Thực thu thuần"
                                    dataKey="income"
                                    fill="#3d6db4"
                                  />
                                  <Bar
                                    name="Doanh thu ghi nhận"
                                    dataKey="recognized"
                                    fill="#399d87"
                                  />
                                  <Bar
                                    name="Chi phí"
                                    dataKey="expenses"
                                    fill="#d9a056"
                                  />
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          </Panel>
                          <Panel
                            title="Lãi/lỗ theo lớp trên cơ sở thực thu"
                            description="Thu và chi được phân bổ về từng lớp; chi chung phân bổ theo buổi học."
                          >
                            <DataTable
                              rows={data.report.rows}
                              columns={[
                                "name",
                                "sessions",
                                "revenue",
                                "salary",
                                "shared",
                                "profit",
                              ]}
                              data={data}
                            />
                          </Panel>
                        </>
                      )}
                    </>
                  ) : (
                    <div className="metrics">
                      <Metric
                        label="Học viên trong phạm vi"
                        value={o.students.length}
                        detail="Được lọc theo vai trò"
                        icon={Users}
                      />
                      <Metric
                        label="Lớp trong phạm vi"
                        value={o.courses.length}
                        detail="Danh sách được phân quyền"
                        icon={BookOpen}
                      />
                      <Metric
                        label="Buổi học"
                        value={o.lessons.length}
                        detail="Lịch được phân công/liên quan"
                        icon={GraduationCap}
                      />
                    </div>
                  )}
                </>
              )}
              <div className="demo-action-toggle">
                <strong>
                  {showAll ? "Tất cả nghiệp vụ" : "Thao tác chính"}
                </strong>
                <button
                  className="btn secondary small"
                  onClick={() => setShowAll((v) => !v)}
                >
                  {showAll ? "Thu gọn thao tác" : "Xem tất cả chức năng"}
                </button>
              </div>
              <section className="manage-actions">
                {forms
                  .filter(
                    (f) =>
                      f.module === view &&
                      data.permissions.includes(f.action) &&
                      (showAll ||
                        (simpleActions[view] || []).includes(f.action)),
                  )
                  .map((f) => (
                    <button
                      key={f.action}
                      className={`btn ${form?.action === f.action ? "primary" : "secondary"} small`}
                      disabled={busy}
                      onClick={() => {
                        selectForm(f);
                        setError("");
                      }}
                    >
                      <Plus size={15} />
                      {f.title}
                    </button>
                  ))}
                {showAll && view === "students" && data.role === "owner" && (
                  <>
                    <button
                      className="btn secondary small"
                      onClick={() =>
                        setForm({
                          action: "$admissions",
                          title: "Bật/tắt đăng ký trực tuyến",
                          module: view,
                          fields: [
                            {
                              key: "enabled",
                              label: "Tiếp nhận công khai",
                              type: "select",
                              options: ["true|Bật", "false|Tắt"],
                            },
                          ],
                        })
                      }
                    >
                      Cấu hình đăng ký trực tuyến
                    </button>
                    {!!data.branch.public_enquiries_enabled && (
                      <a
                        className="btn secondary small"
                        href={`/dang-ky?co-so=${branch}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Mở biểu mẫu đăng ký
                      </a>
                    )}
                  </>
                )}
                {showAll &&
                  view === "organization" &&
                  data.role === "owner" && (
                    <button
                      className="btn secondary small"
                      onClick={() =>
                        setForm({
                          action: "$branch",
                          title: "Tạo cơ sở mới",
                          module: view,
                          fields: [
                            { key: "name", label: "Tên cơ sở" },
                            { key: "address", label: "Địa chỉ" },
                            {
                              key: "legalForm",
                              label: "Loại hình pháp lý theo hồ sơ trung tâm",
                            },
                          ],
                        })
                      }
                    >
                      Tạo cơ sở
                    </button>
                  )}
                {showAll && view === "security" && (
                  <>
                    <button
                      className="btn secondary small"
                      onClick={() =>
                        setForm({
                          action: "$password",
                          title: "Đổi mật khẩu và thu hồi phiên",
                          module: view,
                          fields: [
                            {
                              key: "oldPassword",
                              label: "Mật khẩu hiện tại",
                              type: "password",
                            },
                            {
                              key: "password",
                              label: "Mật khẩu mới (12–128 ký tự)",
                              type: "password",
                            },
                          ],
                        })
                      }
                    >
                      Đổi mật khẩu
                    </button>
                    {data.role === "owner" && (
                      <>
                        <button
                          className="btn secondary small"
                          onClick={() =>
                            setForm({
                              action: "$account",
                              title: "Tạo tài khoản",
                              module: view,
                              fields: accountFields(me),
                            })
                          }
                        >
                          Tạo tài khoản
                        </button>
                        <button
                          className="btn secondary small"
                          onClick={() =>
                            setForm({
                              action: "$grant",
                              title: "Gán quyền và phạm vi cơ sở",
                              module: view,
                              fields: [
                                {
                                  key: "accountId",
                                  label:
                                    "Mã tài khoản đã tạo (có thể từ cơ sở khác)",
                                },
                                ...accountFields(me).filter((f) =>
                                  ["role", "teacherId", "studentId"].includes(
                                    f.key,
                                  ),
                                ),
                              ],
                            })
                          }
                        >
                          Gán quyền
                        </button>
                        <button
                          className="btn secondary small"
                          onClick={backup}
                          disabled={busy}
                        >
                          <Download size={16} />
                          Sao lưu cơ sở dữ liệu
                        </button>
                        <button
                          className="btn secondary small"
                          onClick={() =>
                            setForm({
                              action: "$revoke",
                              title: "Thu hồi quyền tại cơ sở hiện tại",
                              module: view,
                              fields: [
                                {
                                  key: "accountId",
                                  label: "Tài khoản bị thu hồi",
                                  type: "select",
                                  source: "accounts",
                                },
                              ],
                            })
                          }
                        >
                          Thu hồi quyền
                        </button>
                      </>
                    )}
                  </>
                )}
              </section>
              {form && (
                <ActionForm
                  key={branch + form.action}
                  spec={form}
                  data={data}
                  me={me}
                  busy={busy}
                  onCancel={() => setForm(null)}
                  onSubmit={async (p, k) => {
                    if (form.action === "$admissions")
                      return special(
                        `/api/branches/${branch}/admissions-settings`,
                        p,
                      );
                    if (form.action === "$branch")
                      return special("/api/branches", p);
                    if (form.action === "$account")
                      return special(`/api/branches/${branch}/accounts`, p);
                    if (form.action === "$grant")
                      return special(`/api/branches/${branch}/grants`, p);
                    if (form.action === "$revoke")
                      return special(`/api/branches/${branch}/revoke`, p);
                    if (form.action === "$password")
                      return special("/api/password", p);
                    return perform(
                      form.action,
                      {
                        ...p,
                        ...(["checkin", "attendance"].includes(form.action) &&
                        data.branch.is_demo === 1
                          ? { simulate: true }
                          : {}),
                      },
                      k,
                    );
                  }}
                />
              )}
              <div className="manage-search">
                <input
                  aria-label="Tìm trong danh sách đang xem"
                  placeholder="Tìm theo tên, mã hoặc nội dung…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <ModuleData
                view={view}
                data={data}
                search={search}
                compact={!showAll}
              />
              <PresentationPanels
                key={branch + view}
                data={data}
                branch={branch}
                busy={busy}
                command={perform}
                view={view}
              />
            </>
          )}
        </main>
      </div>
    </div>
  );
}
function accountFields(me: Session) {
  return [
    { key: "name", label: "Họ tên" },
    { key: "email", label: "Email", type: "email" },
    {
      key: "password",
      label: "Mật khẩu ban đầu (12–128 ký tự)",
      type: "password",
    },
    {
      key: "role",
      label: "Vai trò",
      type: "select",
      options: Object.entries(me.roles).map(([k, v]) => `${k}|${v}`),
    },
    {
      key: "teacherId",
      label: "Liên kết giáo viên (vai giáo viên)",
      type: "select",
      source: "teachers",
      optional: true,
    },
    {
      key: "studentId",
      label: "Liên kết học viên (vai học viên/phụ huynh)",
      type: "select",
      source: "students",
      optional: true,
    },
  ];
}
function Auth({
  setup,
  onSuccess,
  demo,
  busyDemo,
  onDemoLogin,
}: {
  setup: boolean;
  demo?: Row;
  busyDemo?: boolean;
  onDemoLogin?: (email: string) => Promise<void>;
  onSuccess: () => Promise<void>;
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const p = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      await api(setup ? "/api/setup" : "/api/login", "", p);
      await onSuccess();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="manage-auth">
      <div className="manage-auth-card">
        <BookOpen size={36} />
        <span className="eyebrow">TRUNG TÂM TRI THỨC VIỆT</span>
        <h1>{setup ? "Thiết lập quản trị lần đầu" : "Đăng nhập quản trị"}</h1>
        <p>
          {setup
            ? "Tạo chủ sở hữu và cơ sở đầu tiên. Dữ liệu nghiệp vụ bắt đầu trống."
            : "Đăng nhập bằng tài khoản được cấp. Phạm vi dữ liệu được kiểm tra tại máy chủ."}
        </p>
        {demo && onDemoLogin && (
          <div className="demo-login">
            <strong>DEMO ĐÃ CÓ SẴN DỮ LIỆU</strong>
            <p>
              100 học viên · 7 giáo viên · 3 thành viên. Chọn vai trò bên dưới
              để vào ngay.
            </p>
            <DemoAccounts demo={demo} busy={!!busyDemo} onLogin={onDemoLogin} />
            <small>
              Mật khẩu mẫu: {demo.password} · Chỉ dùng cho bản demo cục bộ.
            </small>
          </div>
        )}
        <form onSubmit={submit}>
          {setup && (
            <>
              <Field label="Tên chủ sở hữu">
                <input name="name" required maxLength={100} />
              </Field>
              <Field label="Tên trung tâm/cơ sở">
                <input name="centerName" required maxLength={150} />
              </Field>
              <Field label="Địa chỉ">
                <input name="address" />
              </Field>
              <Field label="Loại hình pháp lý theo hồ sơ">
                <input
                  name="legalForm"
                  required
                  placeholder="Nhập theo hồ sơ thực tế"
                />
              </Field>
            </>
          )}
          <Field label="Email">
            <input type="email" name="email" autoComplete="username" required />
          </Field>
          <Field label={setup ? "Mật khẩu (12–128 ký tự)" : "Mật khẩu"}>
            <input
              type="password"
              name="password"
              minLength={setup ? 12 : undefined}
              maxLength={128}
              required
              autoComplete={setup ? "new-password" : "current-password"}
            />
          </Field>
          {error && (
            <p role="alert" className="negative">
              {error}
            </p>
          )}
          <button className="btn primary" disabled={busy}>
            {busy ? "Đang xử lý…" : setup ? "Tạo hệ thống" : "Đăng nhập"}
          </button>
        </form>
        <a href="/demo-v2">Xem bản demo v2 lưu cục bộ</a>
      </div>
    </main>
  );
}
function options(source: string, data: Snapshot, me: Session): Row[] {
  const o = data.state.ops;
  if (source === "refreshPeriods")
    return (data.presentation?.profitPeriods || []).map((p: Row) => ({
      ...p,
      name: `${p.period} · ${p.id}`,
    }));
  if (source === "profitPeriods")
    return (data.presentation?.profitPeriods || [])
      .filter((p: Row) => p.status === "awaiting_confirmation")
      .map((p: Row) => ({ ...p, name: `${p.period} · ${p.id}` }));
  if (source === "reopenRequests")
    return (data.presentation?.reopenRequests || [])
      .filter((p: Row) => p.status === "pending")
      .map((p: Row) => ({ ...p, name: `${p.period} · ${p.reason}` }));
  if (source === "todayLessons") {
    const teacher = me.branches.find(
      (b) => b.id === data.branch.id,
    )?.teacher_id;
    return o.lessons.filter(
      (l: Row) =>
        (l.date === today() || data.branch.is_demo === 1) &&
        l.teacherId === teacher &&
        !o.checkins.some((c: Row) => c.lessonId === l.id),
    );
  }
  if (source === "checkedLessons")
    return o.lessons.filter((l: Row) =>
      o.checkins.some((c: Row) => c.lessonId === l.id),
    );
  if (source === "unmarkedLessons")
    return o.lessons.filter(
      (l: Row) => !o.checkins.some((c: Row) => c.lessonId === l.id),
    );
  if (source === "fixedContracts")
    return (data.extra.contract || []).filter((r) => r.basis === "fixed");
  if (source === "staffPayrollDrafts")
    return data.staffPayrolls.filter((r) => r.status === "draft");
  if (source === "staffPayrollApproved")
    return data.staffPayrolls.filter((r) => r.status === "approved");
  if (source === "enquiries")
    return (data.extra.enquiries || [])
      .filter((r) => !r.converted_record_id)
      .map((r) => ({ ...r, name: r.applicant }));
  if (source === "monthlyCourses")
    return data.state.ops.courses.filter(
      (c: Row) => c.billingMode === "month" && c.status === "Đang mở",
    );
  if (source === "planned")
    return o.courses.filter((r: Row) => r.status === "Dự kiến");
  if (source === "people") return [...(data.extra.staff || []), ...o.teachers];
  if (source === "payrollDrafts")
    return o.payrolls.filter((r: Row) => r.status === "Nháp");
  if (source === "payrollApproved")
    return o.payrolls.filter((r: Row) => r.status === "Đã duyệt");
  if (source === "adjustments")
    return data.adjustments.filter((r) => r.status === "pending");
  if (source === "drafts")
    return o.drafts.filter((r: Row) => r.status === "Chờ duyệt");
  if (source === "accounts")
    return data.directory.length ? data.directory : [me];
  if (source === "pendingWork")
    return (data.extra.work || []).filter((w) => w.status !== "done");
  return o[source] || data.extra[source] || [];
}
function choiceLabel(r: Row, data: Snapshot) {
  const o = data.state.ops;
  return (
    r.name ||
    `${r.id}${r.studentId ? " · " + (o.students.find((s: Row) => s.id === r.studentId)?.name || "") : ""}${r.courseId ? " · " + (o.courses.find((s: Row) => s.id === r.courseId)?.name || "") : ""}${r.date ? " · " + dateLabel(r.date) : ""}${r.month ? " · " + r.month : ""}${r.kind ? " · " + r.kind : ""}${r.status ? " · " + r.status : ""}`
  );
}
export function ActionForm({
  spec,
  data,
  me,
  busy,
  onSubmit,
  onCancel,
}: {
  spec: FormSpec;
  data: Snapshot;
  me: Session;
  busy: boolean;
  onSubmit: (p: Row, key: string) => Promise<any>;
  onCancel: () => void;
}) {
  const [lesson, setLesson] = useState(
      spec.fields.find((f) => f.key === "lessonId")?.value || "",
    ),
    [benefits, setBenefits] = useState<{ memberId: string; percent: string }[]>(
      [{ memberId: data.extra.member?.[0]?.id || "", percent: "100" }],
    );
  const retry = useRef({ payload: "", key: crypto.randomUUID() });
  const selected = data.state.ops.lessons.find((l: Row) => l.id === lesson);
  const students = data.state.ops.enrollments
    .filter(
      (e: Row) => e.courseId === selected?.courseId && e.status === "Đang học",
    )
    .map((e: Row) =>
      data.state.ops.students.find((s: Row) => s.id === e.studentId),
    );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const p: Row = Object.fromEntries(fd);
    for (const field of spec.fields) {
      if (field.type === "multi" || field.type === "days")
        p[field.key] = fd
          .getAll(field.key)
          .map((v) => (field.type === "days" ? Number(v) : v));
      if (field.type === "benefits")
        p[field.key] = benefits.map((b) => ({
          ...b,
          percent: Number(b.percent),
        }));
      if (field.type === "attendance")
        p.records = students.map((s: Row) => ({
          studentId: s.id,
          status: fd.get(`status-${s.id}`),
          score: fd.get(`score-${s.id}`) || "",
        }));
    }
    const serialized = JSON.stringify(p);
    if (retry.current.payload !== serialized)
      retry.current = { payload: serialized, key: crypto.randomUUID() };
    try {
      await onSubmit(p, retry.current.key);
    } catch {
      /* Parent displays server errors; preserve key for a safe retry. */
    }
  }
  return (
    <Panel
      title={spec.title}
      description="Kiểm tra thông tin trước khi xác nhận."
      className="manage-form-panel"
    >
      <form onSubmit={submit}>
        <div className="form-grid">
          {spec.fields.map((field) => (
            <Field
              key={field.key}
              label={field.label}
              wide={[
                "textarea",
                "benefits",
                "attendance",
                "multi",
                "days",
              ].includes(field.type || "")}
            >
              {field.type === "select" ? (
                <select
                  name={field.key}
                  required={!field.optional}
                  defaultValue={field.value || ""}
                  onChange={
                    field.key === "lessonId"
                      ? (e) => setLesson(e.target.value)
                      : undefined
                  }
                >
                  <option value="">Chọn…</option>
                  {field.options
                    ? field.options.map((option) => {
                        const [v, label] = option.split("|");
                        return (
                          <option key={v} value={v}>
                            {label || v}
                          </option>
                        );
                      })
                    : options(field.source!, data, me).map((r) => (
                        <option key={r.id} value={r.id}>
                          {choiceLabel(r, data)}
                        </option>
                      ))}
                </select>
              ) : field.type === "textarea" ? (
                <textarea
                  name={field.key}
                  required={!field.optional}
                  rows={3}
                  maxLength={2500}
                />
              ) : field.type === "multi" || field.type === "days" ? (
                <span className="checkbox-row">
                  {(field.type === "days"
                    ? Array.from({ length: 7 }, (_, i) => ({
                        id: i,
                        name: i === 0 ? "Chủ nhật" : `Thứ ${i + 1}`,
                      }))
                    : options(field.source!, data, me)
                  ).map((r) => (
                    <label key={r.id}>
                      <input type="checkbox" name={field.key} value={r.id} />
                      {r.name}
                    </label>
                  ))}
                </span>
              ) : field.type === "benefits" ? (
                <div>
                  {benefits.map((b, i) => (
                    <div className="manage-benefit" key={i}>
                      <select
                        aria-label={`Thành viên ${i + 1}`}
                        value={b.memberId}
                        required
                        onChange={(e) =>
                          setBenefits((x) =>
                            x.map((v, j) =>
                              j === i ? { ...v, memberId: e.target.value } : v,
                            ),
                          )
                        }
                      >
                        <option value="">Chọn thành viên</option>
                        {(data.extra.member || []).map((r) => (
                          <option value={r.id} key={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                      <input
                        aria-label={`Tỷ lệ ${i + 1}`}
                        type="number"
                        step="0.01"
                        min="0.01"
                        max="100"
                        value={b.percent}
                        onChange={(e) =>
                          setBenefits((x) =>
                            x.map((v, j) =>
                              j === i ? { ...v, percent: e.target.value } : v,
                            ),
                          )
                        }
                      />
                      <button
                        type="button"
                        className="text-btn"
                        onClick={() =>
                          setBenefits((x) => x.filter((_, j) => j !== i))
                        }
                      >
                        Bỏ
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() =>
                      setBenefits((x) => [...x, { memberId: "", percent: "" }])
                    }
                  >
                    Thêm thành viên
                  </button>
                </div>
              ) : field.type === "attendance" ? (
                <div key={lesson}>
                  {students.length ? (
                    students.map((s: Row) => (
                      <div className="manage-benefit" key={s.id}>
                        <strong>{s.name}</strong>
                        <select
                          aria-label={`Điểm danh ${s.name}`}
                          name={`status-${s.id}`}
                        >
                          <option>Có mặt</option>
                          <option>Vắng</option>
                          <option>Muộn</option>
                        </select>
                        <input
                          aria-label={`Điểm ${s.name}`}
                          type="number"
                          name={`score-${s.id}`}
                          placeholder="Điểm"
                          min="0"
                          max="10"
                          step="0.1"
                        />
                      </div>
                    ))
                  ) : (
                    <p>Chọn buổi có học viên đang học.</p>
                  )}
                </div>
              ) : (
                <input
                  name={field.key}
                  type={field.type || "text"}
                  required={!field.optional}
                  step={field.type === "number" ? "any" : undefined}
                  defaultValue={
                    field.value ||
                    (field.type === "date"
                      ? today()
                      : field.type === "month"
                        ? today().slice(0, 7)
                        : undefined)
                  }
                  minLength={field.type === "password" ? 12 : undefined}
                  maxLength={field.type === "password" ? 128 : undefined}
                />
              )}
            </Field>
          ))}
        </div>
        <div className="modal-buttons">
          <button
            type="button"
            className="btn secondary"
            disabled={busy}
            onClick={onCancel}
          >
            Đóng
          </button>
          <button className="btn primary" disabled={busy}>
            {busy ? "Đang ghi nhận…" : "Xác nhận"}
          </button>
        </div>
      </form>
    </Panel>
  );
}

const labels: Record<string, string> = {
  member_id: "Thành viên",
  agreed_percent: "Quyền lợi thỏa thuận (%)",
  effective_date: "Ngày ghi nhận",
  channel: "Kênh gửi",
  contactChannel: "Kênh liên hệ",
  guardianConsent: "Đồng ý liên hệ",
  title: "Đề xuất",
  count: "Số lượng",
  applicant: "Học viên đăng ký",
  guardian: "Người giám hộ",
  message: "Nhu cầu",
  converted_record_id: "Hồ sơ đã tiếp nhận",
  staff_id: "Mã nhân sự",
  base: "Lương cơ bản",
  allowance: "Phụ cấp/thưởng",
  deduction: "Khấu trừ",
  total: "Tổng lương",
  price: "Đơn giá",
  lessonId: "Buổi học",
  invoice_id: "Khoản phải thu",
  student_id: "Học viên",
  level: "Mức rủi ro",
  attendance: "Chuyên cần (%)",
  overdue: "Nợ quá hạn",
  changeReason: "Căn cứ thay đổi",
  id: "Mã",
  name: "Tên",
  parent: "Phụ huynh",
  zalo: "Liên hệ",
  grade: "Khối",
  status: "Trạng thái",
  courseId: "Lớp",
  studentId: "Học viên",
  teacherId: "Giáo viên",
  subjectId: "Môn",
  sessions: "Số buổi",
  time: "Giờ học",
  start: "Bắt đầu",
  end: "Kết thúc",
  date: "Ngày",
  amount: "Số tiền",
  gross: "Học phí gốc",
  discount: "Miễn/giảm",
  due: "Hạn",
  method: "Hình thức",
  invoiceId: "Khoản phải thu",
  balance: "Còn nợ",
  ownership: "Sở hữu (%)",
  capital: "Vốn góp",
  contribution: "Hình thức",
  responsibility: "Trách nhiệm",
  benefits: "Phân chia",
  effective: "Hiệu lực",
  terms: "Điều khoản",
  employment: "Loại hợp tác",
  position: "Chức vụ",
  phone: "Điện thoại",
  staffId: "Nhân sự",
  basis: "Cơ sở",
  rate: "Đơn giá",
  month: "Kỳ",
  adjustment: "Điều chỉnh",
  note: "Ghi chú",
  assignee: "Phụ trách",
  notes: "Nội dung",
  stage: "Giai đoạn",
  source: "Nguồn",
  score: "Điểm",
  recommendation: "Đề xuất",
  capacity: "Sức chứa",
  location: "Vị trí",
  roomId: "Phòng",
  quantity: "Số lượng",
  condition: "Tình trạng",
  description: "Mô tả",
  category: "Loại",
  paid: "Đã trả",
  recognized: "Doanh thu ghi nhận",
  counted: "Thực kiểm",
  expected: "Sổ theo dõi",
  difference: "Chênh lệch",
  period: "Kỳ",
  distributable: "Có thể chia",
  revenue: "Thực thu",
  salary: "Lương",
  shared: "Chi phí chung",
  profit: "Lãi/lỗ",
  kind: "Loại",
  reason: "Lý do",
  requested_by: "Người tạo",
  approved_by: "Người duyệt",
  created_at: "Thời điểm",
  actor: "Người thực hiện",
  action: "Thao tác",
  detail: "Chi tiết",
  content: "Nội dung",
  type: "Loại tin",
  email: "Email",
  role: "Vai trò",
  active: "Hoạt động",
  bankCode: "BIN ngân hàng",
  accountNumber: "Số tài khoản",
  accountName: "Chủ tài khoản",
};
const values: Record<string, string> = {
  owner: "Người đứng tên / chủ sở hữu",
  director: "Thành viên điều hành",
  branch_manager: "Quản lý cơ sở",
  accountant: "Kế toán",
  admissions: "Tuyển sinh",
  teacher: "Giáo viên",
  student: "Học viên",
  parent: "Phụ huynh",
  draft: "Nháp",
  paid: "Đã trả",
  capital: "Góp vốn",
  labor: "Góp công",
  operator: "Điều hành",
  founder: "Sáng lập",
  full_time: "Toàn thời gian",
  part_time: "Bán thời gian",
  collaborator: "Cộng tác viên",
  session: "Theo buổi",
  hour: "Theo giờ",
  fixed: "Cố định mỗi tháng",
  new: "Mới",
  consulted: "Đã tư vấn",
  tested: "Đã kiểm tra",
  registered: "Đã đăng ký",
  closed: "Đóng",
  online: "Trực tuyến",
  direct: "Trực tiếp",
  pending: "Chờ xử lý",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  refund: "Hoàn tiền",
  increase: "Tăng phải thu",
  discount: "Giảm phải thu",
  pending_configuration: "Chưa cấu hình kênh gửi",
  done: "Hoàn thành",
  awaiting_consent: "Chờ đồng ý liên hệ",
  zalo: "Zalo",
  sms: "SMS",
  paper: "Phiếu giấy",
};
function DataTable({
  rows,
  columns,
  data,
  search = "",
}: {
  rows: Row[];
  columns: string[];
  data: Snapshot;
  search?: string;
}) {
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [search]);
  const filtered = rows.filter((r) =>
    JSON.stringify(r).toLocaleLowerCase().includes(search.toLocaleLowerCase()),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 25));
  const currentPage = Math.min(page, pages - 1);
  const all = [
    ...(Object.values(data.state.ops).filter(Array.isArray).flat() as Row[]),
    ...Object.values(data.extra).flat(),
    ...data.accounts,
    ...data.directory,
  ];
  function format(key: string, value: any): string {
    if (value === undefined || value === null) return "—";
    if (key === "guardianConsent")
      return value.granted ? `Đã đồng ý · ${value.guardian}` : "Chưa đồng ý";
    if (Array.isArray(value))
      return value
        .map((v) =>
          typeof v === "object"
            ? `${v.name || all.find((a) => a.id === v.memberId)?.name || ""}: ${v.percent}%${v.amount !== undefined ? " (" + money(v.amount) + ")" : ""}`
            : String(v),
        )
        .join("; ");
    if (typeof value === "boolean") return value ? "Có" : "Chưa";
    if (
      [
        "base",
        "allowance",
        "deduction",
        "total",
        "amount",
        "gross",
        "discount",
        "capital",
        "rate",
        "adjustment",
        "counted",
        "expected",
        "difference",
        "revenue",
        "salary",
        "shared",
        "profit",
        "balance",
        "distributable",
      ].includes(key)
    )
      return money(Number(value));
    if (
      key === "date" ||
      key === "due" ||
      key === "start" ||
      key === "end" ||
      key === "effective"
    )
      return dateLabel(value);
    if (key === "action")
      return forms.find((f) => f.action === value)?.title || String(value);
    if (
      key.endsWith("Id") ||
      [
        "staff_id",
        "member_id",
        "invoice_id",
        "student_id",
        "requested_by",
        "approved_by",
      ].includes(key)
    )
      return all.find((a) => a.id === value)?.name || String(value);
    return values[value] || String(value);
  }
  if (!filtered.length)
    return (
      <Empty
        title={search ? "Không tìm thấy kết quả" : "Chưa có dữ liệu"}
        description="Nhập hồ sơ hoặc thực hiện nghiệp vụ ở các chức năng phía trên."
      />
    );
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c}>{labels[c] || c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filtered
            .slice(currentPage * 25, (currentPage + 1) * 25)
            .map((r, i) => (
              <tr key={r.id || i}>
                {columns.map((c) => (
                  <td key={c}>
                    {c === "status" ? (
                      <Badge>{format(c, r[c])}</Badge>
                    ) : (
                      format(c, r[c])
                    )}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
      <div className="table-pagination">
        <span>
          {currentPage * 25 + 1}–
          {Math.min((currentPage + 1) * 25, filtered.length)} /{" "}
          {filtered.length} dòng
        </span>
        {pages > 1 && (
          <>
            <button
              className="btn secondary small"
              disabled={currentPage === 0}
              onClick={() => setPage(currentPage - 1)}
            >
              ← Trước
            </button>
            <span>
              Trang {currentPage + 1}/{pages}
            </span>
            <button
              className="btn secondary small"
              disabled={currentPage === pages - 1}
              onClick={() => setPage(currentPage + 1)}
            >
              Sau →
            </button>
          </>
        )}
      </div>
    </div>
  );
}
export function ModuleData({
  view,
  data,
  search,
  compact = false,
}: {
  view: string;
  data: Snapshot;
  search: string;
  compact?: boolean;
}) {
  const o = data.state.ops,
    x = data.extra;
  const secondary = [
    "Lịch học trong phạm vi",
    "Lịch sử vốn/sở hữu",
    "Quyết định tổ chức",
    "Nhân sự",
    "Hợp đồng (lưu hồ sơ)",
    "Lương cố định theo hợp đồng",
    "Phân công công việc",
    "Đăng ký trực tuyến",
    "Nhật ký tư vấn",
    "Kiểm tra đầu vào",
    "Môn học",
    "Chương trình",
    "Thiết bị",
    "Xếp phòng",
    "Doanh thu dịch vụ đã ghi nhận",
    "Lịch sử hoàn tiền",
  ];
  const panel = (title: string, rows: Row[], columns: string[]) =>
    compact && secondary.includes(title) ? null : (
      <Panel key={title} title={title}>
        <DataTable rows={rows} columns={columns} data={data} search={search} />
      </Panel>
    );
  const invoiceRows = o.invoices.map((i: Row) => ({
    ...i,
    balance: invoiceBalance(o, i as any),
  }));
  return (
    <div className="manage-panels">
      {view === "intelligence" && (
        <>
          {panel("Lịch học trong phạm vi", o.lessons, [
            "date",
            "courseId",
            "teacherId",
          ])}
          {panel("Công việc cần xử lý", x.work || [], [
            "name",
            "assignee",
            "due",
            "status",
          ])}
        </>
      )}
      {view === "organization" && (
        <>
          {panel("Thành viên và phần sở hữu", x.member || [], [
            "name",
            "contribution",
            "capital",
            "ownership",
            "responsibility",
          ])}
          {panel(
            "Nhật ký góp vốn / góp công",
            data.presentation?.contributions || [],
            [
              "member_id",
              "kind",
              "amount",
              "agreed_percent",
              "effective_date",
              "terms",
            ],
          )}
          {panel("Lịch sử vốn/sở hữu", x.memberHistory || [], [
            "id",
            "name",
            "capital",
            "ownership",
            "changeReason",
          ])}
          {panel("Lịch sử thỏa thuận", x.agreement || [], [
            "name",
            "effective",
            "benefits",
            "terms",
          ])}
          {panel("Quyết định tổ chức", x.decision || [], [
            "name",
            "effective",
            "terms",
          ])}
        </>
      )}
      {view === "staff" && (
        <>
          {panel("Nhân sự", x.staff || [], [
            "name",
            "employment",
            "position",
            "phone",
          ])}
          {panel("Giáo viên", o.teachers, ["id", "name", "rate", "phone"])}
          {panel("Hợp đồng (lưu hồ sơ)", x.contract || [], [
            "name",
            "staffId",
            "basis",
            "rate",
            "start",
            "end",
          ])}
          {panel("Check-in giảng dạy", o.checkins, [
            "id",
            "teacherId",
            "date",
            "rate",
          ])}
          {panel("Lương cố định theo hợp đồng", data.staffPayrolls, [
            "id",
            "staff_id",
            "period",
            "base",
            "allowance",
            "deduction",
            "total",
            "status",
          ])}
          {panel("Bảng lương", o.payrolls, [
            "id",
            "teacherId",
            "month",
            "adjustment",
            "status",
          ])}
          {panel("Phân công công việc", x.work || [], [
            "name",
            "assignee",
            "due",
            "status",
            "notes",
          ])}
        </>
      )}
      {view === "students" && (
        <>
          {panel("Đăng ký trực tuyến", x.enquiries || [], [
            "id",
            "applicant",
            "guardian",
            "phone",
            "message",
            "converted_record_id",
          ])}
          {panel("Nhật ký tư vấn", x.lead || [], [
            "name",
            "phone",
            "source",
            "stage",
            "notes",
          ])}
          {panel("Hồ sơ học viên", o.students, [
            "id",
            "name",
            "grade",
            "parent",
            "zalo",
            "contactChannel",
            "guardianConsent",
            "status",
          ])}
          {panel("Kiểm tra đầu vào", x.assessment || [], [
            "name",
            "studentId",
            "date",
            "score",
            "recommendation",
          ])}
          {panel("Lịch sử đăng ký", o.enrollments, [
            "id",
            "studentId",
            "courseId",
            "status",
          ])}
          {panel("Lịch sử học tập", o.attendance, [
            "studentId",
            "lessonId",
            "status",
            "score",
          ])}
        </>
      )}
      {view === "students" && (
        <>
          {panel("Môn học", o.subjects, ["id", "name", "price"])}
          {panel("Chương trình", x.program || [], [
            "name",
            "sessions",
            "description",
          ])}
          {panel("Lớp học", o.courses, [
            "id",
            "name",
            "teacherId",
            "capacity",
            "sessions",
            "price",
            "time",
            "status",
          ])}
          {panel("Lịch giảng dạy", o.lessons, [
            "id",
            "date",
            "courseId",
            "teacherId",
          ])}
          {panel("Phòng học", x.room || [], [
            "id",
            "name",
            "capacity",
            "location",
          ])}
          {panel(
            "Xếp phòng",
            data.bookings.map((b) => ({
              id: b.lesson_id,
              name: o.courses.find(
                (c: Row) =>
                  c.id ===
                  o.lessons.find((l: Row) => l.id === b.lesson_id)?.courseId,
              )?.name,
              roomId: b.room_id,
              date: o.lessons.find((l: Row) => l.id === b.lesson_id)?.date,
            })),
            ["id", "name", "date", "roomId"],
          )}
          {panel("Thiết bị", x.equipment || [], [
            "name",
            "roomId",
            "quantity",
            "condition",
          ])}
        </>
      )}
      {view === "finance" && (
        <>
          {panel("Khoản phải thu và công nợ", invoiceRows, [
            "id",
            "studentId",
            "courseId",
            "period",
            "gross",
            "discount",
            "amount",
            "balance",
            "due",
          ])}
          <PaymentTools data={data} />
          {panel("Phiếu thu gốc", o.receipts, [
            "id",
            "invoiceId",
            "amount",
            "date",
            "method",
          ])}
          {panel("Điều chỉnh và hoàn tiền", data.adjustments, [
            "id",
            "invoice_id",
            "kind",
            "amount",
            "reason",
            "status",
            "requested_by",
            "approved_by",
          ])}
          {panel("Lịch sử hoàn tiền", o.refunds || [], [
            "id",
            "invoiceId",
            "amount",
            "date",
            "method",
          ])}
        </>
      )}
      {view === "finance" && (
        <>
          {panel("Khoản chi (lương duyệt tự sinh)", o.expenses, [
            "id",
            "description",
            "category",
            "amount",
            "method",
            "date",
            "paid",
          ])}
          {panel("Doanh thu dịch vụ đã ghi nhận", x.recognition || [], [
            "name",
            "invoiceId",
            "amount",
            "date",
            "basis",
          ])}
          {panel("Kiểm kê quỹ", x.reconciliation || [], [
            "name",
            "date",
            "expected",
            "counted",
            "difference",
            "notes",
          ])}
          {panel("Phương án phân chia đã chốt", x.distribution || [], [
            "name",
            "period",
            "profit",
            "distributable",
            "benefits",
          ])}
          <p className="manage-note">
            Sổ quỹ theo dõi phiếu thu, hoàn tiền và khoản chi được chọn là tiền
            mặt, từ số dư mở đầu bằng 0. Khoản chi chuyển khoản không trừ quỹ
            này. Số kiểm kê thực tế và chênh lệch được lưu để đối chiếu.
          </p>
        </>
      )}
      {view === "intelligence" && (
        <>
          <p className="manage-note">
            Báo cáo đọc trực tiếp từ cơ sở dữ liệu dùng chung, không cần ETL.
            Tác tử sử dụng quy tắc, chưa tích hợp LLM. Duyệt tin chỉ đưa vào
            hàng đợi, không khẳng định đã gửi qua kênh bên ngoài. Lịch hằng
            tuần:{" "}
            {data.branch.care_enabled
              ? "đang bật (cần máy chủ chạy)"
              : "đang tắt"}
            .
          </p>
          {panel(
            "Rủi ro từ dữ liệu hiện tại",
            data.presentation?.analysis
              ? risks(data.presentation.analysis as any)
              : [],
            ["studentId", "score", "level", "attendance", "overdue"],
          )}
          {data.presentation?.analysis &&
            panel(
              "Gợi ý mở lớp theo danh sách chờ",
              suggestedClasses(data.presentation.analysis as any),
              ["title", "detail", "count", "type"],
            )}
          {data.presentation?.analysis &&
            panel(
              "Sĩ số và chuyên cần từng lớp",
              o.courses.map((c: Row) => {
                const students = o.enrollments.filter(
                  (e: Row) => e.courseId === c.id && e.status === "Đang học",
                );
                const learning = o.attendance.filter((a: Row) =>
                  o.lessons.some(
                    (l: Row) =>
                      l.id === a.lessonId &&
                      l.courseId === c.id &&
                      l.date <= today(),
                  ),
                );
                return {
                  name: c.name,
                  count: students.length,
                  attendance: learning.length
                    ? Math.round(
                        (learning.filter((a: Row) => a.status !== "Vắng")
                          .length *
                          100) /
                          learning.length,
                      )
                    : "Chưa có dữ liệu",
                };
              }),
              ["name", "count", "attendance"],
            )}
          {panel("Bản nháp chăm sóc", o.drafts, [
            "id",
            "studentId",
            "kind",
            "content",
            "status",
          ])}
          {panel("Công việc chăm sóc", o.tasks, [
            "id",
            "studentId",
            "reason",
            "status",
          ])}
          <MessagePrint data={data} />
          {panel("Hàng đợi thông báo", data.outbox, [
            "id",
            "student_id",
            "type",
            "content",
            "channel",
            "status",
          ])}
        </>
      )}
      {view === "security" && (
        <>
          {panel("Tài khoản tại cơ sở", data.accounts, [
            "id",
            "name",
            "email",
            "role",
            "active",
          ])}
          {panel("Nhật ký không xóa qua ứng dụng", data.logs, [
            "created_at",
            "actor",
            "action",
            "detail",
          ])}
        </>
      )}
    </div>
  );
}
function PaymentTools({ data }: { data: Snapshot }) {
  const [invoiceId, setInvoice] = useState(""),
    [receiptId, setReceipt] = useState(""),
    [qr, setQr] = useState(false),
    [demoQr, setDemoQr] = useState("");
  const o = data.state.ops,
    invoice = o.invoices.find((i: Row) => i.id === invoiceId),
    receipt = o.receipts.find((r: Row) => r.id === receiptId);
  const amount = invoice ? invoiceBalance(o, invoice) : 0;
  const ref = transferReference(invoiceId);
  useEffect(() => {
    let active = true;
    setDemoQr("");
    if (qr && data.branch.is_demo === 1 && invoice && amount > 0)
      QRCode.toDataURL(
        `DEMO ONLY | ${ref} | ${amount} VND | KHONG THANH TOAN`,
        { width: 270, margin: 2 },
      )
        .then((url) => {
          if (active) setDemoQr(url);
        })
        .catch(() => {
          if (active) setDemoQr("");
        });
    return () => {
      active = false;
    };
  }, [qr, ref, amount, data.branch.is_demo, !!invoice]);
  const qrUrl =
    data.bank && invoice && amount > 0
      ? `https://img.vietqr.io/image/${data.bank.bankCode}-${data.bank.accountNumber}-compact2.svg?${new URLSearchParams({ amount: String(amount), addInfo: ref, accountName: data.bank.accountName })}`
      : "";
  return (
    <Panel
      title="QR và biên nhận"
      description="Tạo QR không xác nhận đã thanh toán. Chỉ ghi nhận thu sau khi kiểm tra chứng từ."
    >
      <div className="manage-payment">
        <Field label="Khoản thu để tạo QR">
          <select
            value={invoiceId}
            onChange={(e) => {
              setInvoice(e.target.value);
              setQr(false);
            }}
          >
            <option value="">Chọn khoản thu</option>
            {o.invoices.map((i: Row) => (
              <option key={i.id} value={i.id}>
                {i.id} ·{" "}
                {o.students.find((s: Row) => s.id === i.studentId)?.name}
              </option>
            ))}
          </select>
        </Field>
        {invoice && (
          <p>
            Mã đối soát: <strong>{ref}</strong> · Còn phải thu {money(amount)}
          </p>
        )}
        {!data.bank ? (
          <p>
            Cần chủ sở hữu/giám đốc cấu hình tài khoản nhận tiền trước khi tạo
            QR.
          </p>
        ) : (
          invoice && (
            <>
              <p>
                {data.bank.accountName} · {data.bank.accountNumber}
                <br />
                {money(amount)} · Nội dung: {ref}
              </p>
              {qrUrl && (
                <>
                  <button className="btn secondary" onClick={() => setQr(true)}>
                    {data.branch.is_demo === 1
                      ? "Tạo QR minh họa (không chuyển tiền)"
                      : "Tạo QR qua VietQR.io"}
                  </button>
                  <small>
                    {data.branch.is_demo === 1
                      ? "QR demo tạo ngay trên máy, không gửi dữ liệu ra ngoài và không dùng chuyển tiền. Giao dịch được minh họa bằng dòng sao kê giả lập."
                      : "Gửi số tài khoản, số tiền và mã khoản thu đến VietQR.io để tạo ảnh. Không gửi tên học viên."}
                  </small>
                  {qr && (data.branch.is_demo !== 1 || demoQr) && (
                    <img
                      className="manage-qr"
                      src={data.branch.is_demo === 1 ? demoQr : qrUrl}
                      alt={
                        data.branch.is_demo === 1
                          ? "QR minh họa — không thanh toán"
                          : "QR chuyển khoản học phí"
                      }
                      referrerPolicy="no-referrer"
                    />
                  )}
                </>
              )}
            </>
          )
        )}
      </div>
      <div className="manage-payment">
        <Field label="Phiếu thu cần in">
          <select
            value={receiptId}
            onChange={(e) => setReceipt(e.target.value)}
          >
            <option value="">Chọn phiếu thu</option>
            {o.receipts.map((r: Row) => (
              <option key={r.id} value={r.id}>
                {r.id} · {money(r.amount)}
              </option>
            ))}
          </select>
        </Field>
        {receipt && (
          <>
            <button className="btn secondary" onClick={() => window.print()}>
              <Printer size={16} />
              In biên nhận
            </button>
            <div className="manage-receipt">
              <h2>{data.branch.name}</h2>
              <h3>BIÊN NHẬN HỌC PHÍ</h3>
              <p>Mã: {receipt.id}</p>
              <p>Khoản học phí: {receipt.invoiceId}</p>
              <p>
                Học viên:{" "}
                {
                  o.students.find(
                    (s: Row) =>
                      s.id ===
                      o.invoices.find((i: Row) => i.id === receipt.invoiceId)
                        ?.studentId,
                  )?.name
                }
              </p>
              <p>
                Ngày: {dateLabel(receipt.date)} · {receipt.method}
              </p>
              <strong>{money(receipt.amount)}</strong>
              <p>Người ghi nhận: {receipt.actor}</p>
              <small>
                Biên nhận thanh toán, không thay thế hóa đơn điện tử.
              </small>
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}

function MessagePrint({ data }: { data: Snapshot }) {
  const [id, setId] = useState("");
  const item = data.outbox.find((r) => r.id === id);
  return (
    <Panel
      title="In thông báo cho phụ huynh"
      description="Kênh phiếu giấy dành cho phụ huynh không dùng Zalo/SMS. Chọn đúng thông báo và kiểm tra trước khi in."
    >
      <div className="v3-tools">
        <Field label="Thông báo đã lập">
          <select value={id} onChange={(e) => setId(e.target.value)}>
            <option value="">Chọn thông báo</option>
            {data.outbox.map((r) => (
              <option key={r.id} value={r.id}>
                {r.student_id} · {r.type} · {r.channel}
              </option>
            ))}
          </select>
        </Field>
        {item && (
          <>
            <button className="btn secondary" onClick={() => window.print()}>
              In phiếu thông báo
            </button>
            <div className="manage-receipt">
              <h2>{data.branch.name}</h2>
              <h3>THÔNG BÁO ĐẾN PHỤ HUYNH</h3>
              <p>{item.content}</p>
              <small>
                Mã {item.id} · Trạng thái: {values[item.status] || item.status}.
                In phiếu không đồng nghĩa đã gửi hay đã thanh toán.
              </small>
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}
