import { useEffect, useState } from "react";
export const demoSteps = [
  {
    title: "1. Phần góp",
    view: "organization",
    role: "Anh Minh",
    actions: ["contribution"],
    text: "Đã có 3 thành viên và thỏa thuận 50/30/20. Chỉ nhật ký phần góp, ghi thêm một phần góp nếu muốn.",
  },
  {
    title: "2. Mở lớp",
    view: "students",
    role: "Anh Minh",
    actions: ["student", "openCourse", "guardianConsent"],
    text: "LOP-08 có 2 người chờ. Thêm Nguyễn Demo Việt, khối 9, vào LOP-08; rồi mở lớp. Lịch và học phí tự sinh.",
  },
  {
    title: "3. Điểm danh",
    view: "students",
    role: "Cô Hà",
    actions: ["checkin", "attendance"],
    text: "Đổi sang Cô Hà. Check-in buổi DEMO-BUOI-HOM-NAY, sau đó điểm danh và nhập điểm. Cho một em vắng để tạo thông báo.",
  },
  {
    title: "4. Thu học phí",
    view: "finance",
    role: "Kế toán",
    actions: ["payment", "reconciliation"],
    text: "Chọn khoản còn nợ để thu 100.000đ tiền mặt và in phiếu. Dòng DEMO-CK-001 đã khớp sẵn: bấm Duyệt ghi thu để minh họa chuyển khoản.",
  },
  {
    title: "5. Lương và phân chia",
    view: "staff",
    role: "Anh Minh → Lan → Tuấn",
    actions: [
      "createPayroll",
      "approvePayroll",
      "payPayroll",
      "prepareDistribution",
      "confirmShare",
      "finalizeDistribution",
    ],
    text: "Anh Minh lập và duyệt lương Cô Hà. Sang Góp vốn và phân chia để lập kỳ, đổi lần lượt Minh/Lan/Tuấn xác nhận, Minh chốt cuối.",
  },
  {
    title: "6. Báo cáo và AI",
    view: "intelligence",
    role: "Anh Minh",
    actions: ["agent", "saveDraft", "approveDraft"],
    text: "Đã có nháp mời học tiếp, nhắc học phí, chờ lớp và việc gọi hỏi thăm. Chỉ rủi ro, sửa một nháp rồi duyệt vào hàng đợi.",
  },
];
export const simpleActions: Record<string, string[]> = {
  organization: [
    "contribution",
    "prepareDistribution",
    "confirmShare",
    "finalizeDistribution",
  ],
  staff: ["createPayroll", "approvePayroll", "payPayroll"],
  students: [
    "student",
    "enroll",
    "openCourse",
    "checkin",
    "attendance",
    "guardianConsent",
  ],
  finance: ["payment", "expense", "reconciliation"],
  intelligence: ["agent", "saveDraft", "approveDraft", "completeTask"],
  security: ["lockPeriod", "requestReopen", "approveReopen"],
};
export function DemoAccounts({
  demo,
  busy,
  onLogin,
  currentEmail,
}: {
  currentEmail?: string;
  demo: any;
  busy: boolean;
  onLogin: (email: string) => Promise<void>;
}) {
  const [email, setEmail] = useState(currentEmail || demo.accounts[0].email);
  useEffect(() => {
    if (currentEmail) setEmail(currentEmail);
  }, [currentEmail]);
  return (
    <div className="demo-accounts">
      <label>
        Đổi vai trò demo{" "}
        <select
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={busy}
        >
          {demo.accounts.map((a: any) => (
            <option key={a.email} value={a.email}>
              {a.name}
            </option>
          ))}
        </select>
      </label>
      <button
        className="btn primary small"
        disabled={busy}
        onClick={() => onLogin(email)}
      >
        Vào vai trò này
      </button>
    </div>
  );
}
export function DemoGuide({
  step,
  onStep,
  onView,
  view,
}: {
  step: number;
  onStep: (s: number) => void;
  onView: (v: string) => void;
  view: string;
}) {
  const current = demoSteps[step];
  return (
    <section className="demo-guide" aria-label="Kịch bản demo sáu bước">
      <div className="demo-step-tabs">
        {demoSteps.map((s, i) => (
          <button
            className={step === i ? "active" : ""}
            key={s.title}
            onClick={() => {
              onStep(i);
              onView(s.view);
            }}
            aria-current={step === i ? "step" : undefined}
          >
            {s.title}
          </button>
        ))}
      </div>
      <div className="demo-step-detail">
        <strong>
          {current.title} · Vai trò: {current.role}
        </strong>
        <p>{current.text}</p>
        <div>
          {step === 4 && (
            <>
              <button
                className="btn secondary small"
                onClick={() => onView("staff")}
              >
                Lập / duyệt lương
              </button>{" "}
              <button
                className="btn secondary small"
                onClick={() => onView("organization")}
              >
                Xác nhận phân chia
              </button>{" "}
            </>
          )}
          {step < 5 && (
            <button
              className="btn primary small"
              onClick={() => {
                onStep(step + 1);
                onView(demoSteps[step + 1].view);
              }}
            >
              Bước tiếp theo →
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
