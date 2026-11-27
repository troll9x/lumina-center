import type { FormSpec, InputSpec } from "./forms";
const f = (
  key: string,
  label: string,
  type = "text",
  rest: Partial<InputSpec> = {},
): InputSpec => ({ key, label, type, ...rest });
const s = (key: string, label: string, source: string, optional = false) =>
  f(key, label, "select", { source, optional });
export const presentationForms: FormSpec[] = [
  {
    action: "careSchedule",
    title: "Lịch tác tử hằng tuần",
    module: "intelligence",
    fields: [
      f("enabled", "Tự lập nháp mỗi tuần khi máy chủ đang chạy", "select", {
        options: ["yes|Bật lịch", "no|Tắt lịch"],
      }),
    ],
  },
  {
    action: "loadPdfDemo",
    title: "Nạp mẫu thuyết trình PDF v3",
    module: "security",
    fields: [
      f(
        "password",
        "Mật khẩu cho các tài khoản mẫu (12–128 ký tự)",
        "password",
      ),
    ],
  },
  {
    action: "linkMember",
    title: "Liên kết tài khoản thành viên",
    module: "organization",
    fields: [
      s("memberId", "Thành viên", "member"),
      s("accountId", "Tài khoản xác nhận phần chia", "accounts"),
      s("teacherId", "Đồng thời là giáo viên (nếu có)", "teachers", true),
    ],
  },
  {
    action: "contribution",
    title: "Ghi một lần góp vốn / góp công",
    module: "organization",
    fields: [
      s("memberId", "Thành viên", "member"),
      f("kind", "Hình thức", "select", {
        options: ["capital|Góp vốn", "labor|Góp công quy đổi theo thỏa thuận"],
      }),
      f("amount", "Giá trị phần góp (đ)", "number"),
      f("percent", "Tỷ lệ quyền lợi thỏa thuận (%)", "number"),
      f("date", "Ngày ghi nhận", "date"),
      f("terms", "Căn cứ, điều kiện và trách nhiệm", "textarea"),
    ],
  },
  {
    action: "prepareDistribution",
    title: "Lập kỳ chia lợi nhuận",
    module: "organization",
    fields: [f("period", "Kỳ tháng", "month")],
  },
  {
    action: "confirmShare",
    title: "Xác nhận phần chia của tôi",
    module: "organization",
    fields: [
      s("id", "Kỳ đang chờ xác nhận", "profitPeriods"),
      f("note", "Ý kiến xác nhận", "textarea"),
    ],
  },
  {
    action: "refreshDistribution",
    title: "Lập lại kỳ chia sau đối chiếu / mở sổ",
    module: "organization",
    fields: [s("id", "Kỳ chia cần tính lại", "refreshPeriods")],
  },
  {
    action: "finalizeDistribution",
    title: "Người đứng tên chốt kỳ chia",
    module: "organization",
    fields: [s("id", "Kỳ đã đủ xác nhận", "profitPeriods")],
  },
  {
    action: "lockPeriod",
    title: "Khóa sổ cuối kỳ",
    module: "security",
    fields: [
      f("period", "Kỳ tháng", "month"),
      f("reason", "Căn cứ khóa sổ", "textarea"),
    ],
  },
  {
    action: "requestReopen",
    title: "Đề nghị sửa sau khóa sổ",
    module: "security",
    fields: [
      f("period", "Kỳ đã khóa", "month"),
      f("reason", "Nội dung cần sửa và lý do", "textarea"),
    ],
  },
  {
    action: "approveReopen",
    title: "Người đứng tên duyệt mở sổ",
    module: "security",
    fields: [s("id", "Đề nghị mở sổ", "reopenRequests")],
  },
  {
    action: "guardianConsent",
    title: "Đồng ý của phụ huynh và kênh liên hệ",
    module: "students",
    fields: [
      s("studentId", "Học viên", "students"),
      f("guardian", "Người giám hộ xác nhận"),
      f("consent", "Tình trạng đồng ý", "select", {
        options: ["yes|Đã ghi nhận đồng ý", "no|Chưa đồng ý"],
      }),
      f("channel", "Kênh nhận thông tin", "select", {
        options: ["zalo|Zalo", "sms|SMS", "paper|Phiếu giấy"],
      }),
      f("purpose", "Mục đích được đồng ý", "textarea"),
    ],
  },
];
