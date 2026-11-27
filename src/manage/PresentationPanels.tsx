import { useState } from "react";
import { Panel, Field } from "../components";
import { money, dateLabel } from "../utils";
type Row = Record<string, any>;
export function PresentationPanels({
  data,
  branch,
  busy,
  command,
  view,
}: {
  data: Row;
  branch: string;
  busy: boolean;
  command: (action: string, p: Row, key: string) => Promise<any>;
  view: string;
}) {
  const [expenseId, setExpense] = useState(""),
    [file, setFile] = useState<File | null>(null),
    [csv, setCsv] = useState(""),
    [error, setError] = useState("");
  const p = data.presentation;
  const run = async (a: string, payload: Row) => {
    setError("");
    try {
      await command(a, payload, crypto.randomUUID());
    } catch (e) {
      setError((e as Error).message);
    }
  };
  async function upload() {
    if (!file || !expenseId) return;
    setError("");
    if (file.size > 3 * 1024 * 1024) {
      setError("Ảnh tối đa 3 MiB.");
      return;
    }
    const bytes = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    await run("attachEvidence", {
      expenseId,
      filename: file.name,
      mime: file.type,
      base64: bytes,
    });
  }
  function importCsv() {
    try {
      const lines = csv.trim().split(/\r?\n/);
      const rows = lines.slice(1).map((line) => {
        const [reference, date, amount, ...description] = line.split(",");
        return {
          reference: reference?.trim(),
          date: date?.trim(),
          amount: Number(amount),
          description: description.join(",").trim(),
        };
      });
      run("importBankStatement", { rows });
    } catch {
      setError("Không đọc được CSV. Kiểm tra 4 cột theo hướng dẫn.");
    }
  }
  if (!p) return null;
  return (
    <div className="manage-panels">
      {error && (
        <p role="alert" className="manage-alert error">
          {error}
        </p>
      )}
      {view === "organization" && (
        <Panel
          title="Kỳ chia lợi nhuận và xác nhận"
          description="Lãi lấy từ phiếu thu trừ khoản chi, gồm lương đã duyệt. Tỷ lệ theo thỏa thuận, phần lẻ giữ lại."
        >
          {!p.profitPeriods.length ? (
            <p className="manage-note">
              Chưa lập kỳ chia. Liên kết tài khoản cho từng thành viên, lưu thỏa
              thuận rồi lập kỳ.
            </p>
          ) : (
            p.profitPeriods.map((period: Row) => (
              <article key={period.id} className="v3-period">
                <header>
                  <strong>
                    Kỳ {period.period} · lần tính {period.revision}
                  </strong>
                  <span>
                    {period.status === "confirmed"
                      ? "Người đứng tên đã chốt"
                      : "Đang lấy xác nhận"}
                  </span>
                </header>
                <p>
                  Thu {money(period.income)} − chi {money(period.expenses)} =
                  lãi {money(period.profit)}. Dự phòng {money(period.reserve)}.
                  Có thể chia {money(period.distributable)}.
                </p>
                {period.allocations.map((a: Row) => (
                  <div className="v3-allocation" key={a.memberId}>
                    <strong>{a.name}</strong>
                    <span>
                      {a.percent}% · {money(a.amount)}
                    </span>
                    <span>
                      {period.confirmations.some(
                        (c: Row) =>
                          c.member_id === a.memberId &&
                          c.revision === period.revision,
                      )
                        ? "Đã xác nhận"
                        : "Chờ xác nhận"}
                    </span>
                  </div>
                ))}
                <small>
                  Mã kỳ: {period.id}. Phần lẻ giữ lại: {money(period.remainder)}
                  .
                </small>
                <details>
                  <summary>
                    Lịch sử các lần tính ({period.history.length})
                  </summary>
                  {period.history.map((h: Row) => (
                    <p key={h.revision}>
                      Lần {h.revision}: thu {money(h.snapshot.income)} − chi{" "}
                      {money(h.snapshot.expenses)} = lãi{" "}
                      {money(h.snapshot.profit)}, chia{" "}
                      {money(h.snapshot.distributable)} · {h.created_at}
                    </p>
                  ))}
                </details>
              </article>
            ))
          )}
        </Panel>
      )}
      {view === "finance" && data.permissions.includes("attachEvidence") && (
        <Panel
          title="Chứng từ khoản chi"
          description="Ảnh gốc lưu cùng dữ liệu, không xóa khoản chi. Chỉ tài khoản được quyền tài chính xem được ảnh."
        >
          <div className="v3-tools">
            <Field label="Khoản chi">
              <select
                value={expenseId}
                onChange={(e) => setExpense(e.target.value)}
              >
                <option value="">Chọn khoản chi</option>
                {data.state.ops.expenses.map((e: Row) => (
                  <option value={e.id} key={e.id}>
                    {e.description} · {money(e.amount)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Ảnh PNG/JPEG/WebP, tối đa 3 MiB">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </Field>
            <button
              className="btn primary"
              disabled={busy || !file || !expenseId}
              onClick={upload}
            >
              Lưu chứng từ
            </button>
          </div>
          <div className="v3-evidence">
            {p.evidence.map((e: Row) => (
              <a
                href={`/api/branches/${branch}/evidence/${e.id}`}
                target="_blank"
                rel="noreferrer"
                key={e.id}
              >
                {e.filename} · {Math.ceil(e.size / 1024)} KB
              </a>
            ))}
          </div>
        </Panel>
      )}
      {view === "finance" &&
        data.permissions.includes("importBankStatement") && (
          <Panel
            title="Đối soát sao kê chuyển khoản"
            description="Nhập sao kê đã kiểm tra. Hệ thống khớp mã khoản thu, người thu duyệt mới lập phiếu. Chưa nối API ngân hàng."
          >
            <div className="v3-tools">
              <Field label="CSV: reference,date,amount,description" wide>
                <textarea
                  rows={5}
                  value={csv}
                  onChange={(e) => setCsv(e.target.value)}
                  placeholder={
                    "reference,date,amount,description\nGD001,2026-11-27,500000,TTV..."
                  }
                />
              </Field>
              <button
                className="btn secondary"
                disabled={busy || !csv.trim()}
                onClick={importCsv}
              >
                Nhập và khớp sao kê
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Mã ngân hàng</th>
                    <th>Ngày</th>
                    <th>Số tiền</th>
                    <th>Đối soát</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {p.bankRows.map((r: Row) => (
                    <tr key={r.id}>
                      <td>{r.reference}</td>
                      <td>{dateLabel(r.received_date)}</td>
                      <td>{money(r.amount)}</td>
                      <td>
                        {r.receipt_id
                          ? "Đã lập phiếu"
                          : r.matched_invoice_id
                            ? "Đã khớp khoản thu"
                            : "Chưa khớp — đối chiếu thủ công"}
                      </td>
                      <td>
                        {!r.receipt_id && r.matched_invoice_id && (
                          <button
                            className="btn primary small"
                            disabled={busy}
                            onClick={() => run("postBankMatch", { id: r.id })}
                          >
                            Duyệt ghi thu
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}
      {view === "security" && (
        <Panel
          title="Trạng thái khóa sổ"
          description="Chỉ tài khoản người đứng tên được khóa sổ và duyệt mở lại. Giao dịch sau khóa bị chặn tại API."
        >
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kỳ</th>
                  <th>Trạng thái</th>
                  <th>Lý do</th>
                </tr>
              </thead>
              <tbody>
                {p.locks.map((r: Row) => (
                  <tr key={r.period}>
                    <td>{r.period}</td>
                    <td>
                      {r.status === "locked" ? "Đã khóa" : "Đã mở lại có duyệt"}
                    </td>
                    <td>{r.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );
}
