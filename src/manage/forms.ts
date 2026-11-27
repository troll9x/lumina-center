import { presentationForms } from "./presentationForms";
export type InputSpec = {
  key: string;
  label: string;
  type?: string;
  source?: string;
  options?: string[];
  optional?: boolean;
  value?: string;
};
export type FormSpec = {
  action: string;
  title: string;
  module: string;
  fields: InputSpec[];
};
const f = (
  key: string,
  label: string,
  type = "text",
  rest: Partial<InputSpec> = {},
): InputSpec => ({ key, label, type, ...rest });
const select = (key: string, label: string, source: string, optional = false) =>
  f(key, label, "select", { source, optional });
const opts = (key: string, label: string, options: string[]) =>
  f(key, label, "select", { options });
const originalForms: FormSpec[] = [
  {
    action: "completeWork",
    title: "Hoàn thành công việc được giao",
    module: "staff",
    fields: [select("id", "Công việc đang mở", "pendingWork")],
  },
  {
    action: "billMonth",
    title: "Lập học phí tháng tiếp theo",
    module: "tuition",
    fields: [
      select("courseId", "Lớp thu theo tháng", "monthlyCourses"),
      f("period", "Tháng cần lập", "month"),
      f("due", "Hạn đóng", "date"),
    ],
  },
  {
    action: "enquiryConvert",
    title: "Tiếp nhận đăng ký trực tuyến",
    module: "students",
    fields: [select("enquiryId", "Đăng ký chưa tiếp nhận", "enquiries")],
  },
  {
    action: "leadUpdate",
    title: "Cập nhật tiến trình tư vấn",
    module: "students",
    fields: [
      select("leadId", "Hồ sơ tư vấn", "lead"),
      opts("stage", "Giai đoạn mới", [
        "new|Mới",
        "consulted|Đã tư vấn",
        "tested|Đã kiểm tra",
        "registered|Đã đăng ký",
        "closed|Đóng",
      ]),
      f("notes", "Nội dung tư vấn", "textarea"),
    ],
  },
  {
    action: "createStaffPayroll",
    title: "Lập lương cố định theo hợp đồng",
    module: "staff",
    fields: [
      select("contractId", "Hợp đồng cố định tháng", "fixedContracts"),
      f("period", "Kỳ lương", "month"),
      f("allowance", "Phụ cấp/thưởng (đ)", "number", { value: "0" }),
      f("deduction", "Khấu trừ (đ)", "number", { value: "0" }),
      f(
        "note",
        "Căn cứ tính lương; tự phân bổ theo ngày lịch có hiệu lực",
        "textarea",
      ),
    ],
  },
  {
    action: "approveStaffPayroll",
    title: "Duyệt lương cố định",
    module: "staff",
    fields: [select("id", "Bảng lương cố định nháp", "staffPayrollDrafts")],
  },
  {
    action: "payStaffPayroll",
    title: "Trả lương cố định",
    module: "staff",
    fields: [
      select("id", "Bảng lương cố định đã duyệt", "staffPayrollApproved"),
      opts("method", "Nguồn chi", ["Tiền mặt", "Chuyển khoản"]),
    ],
  },
  {
    action: "memberChange",
    title: "Cập nhật vốn và sở hữu (lưu lịch sử)",
    module: "organization",
    fields: [
      select("memberId", "Thành viên hiện tại", "member"),
      f("capital", "Vốn góp sau thay đổi", "number"),
      f("ownership", "Sở hữu sau thay đổi (%)", "number"),
      f("reason", "Quyết định/căn cứ thay đổi", "textarea"),
    ],
  },
  {
    action: "member",
    title: "Ghi nhận thành viên",
    module: "organization",
    fields: [
      f("name", "Họ tên"),
      opts("contribution", "Hình thức", [
        "capital|Góp vốn",
        "labor|Góp công",
        "operator|Điều hành",
        "founder|Sáng lập",
      ]),
      f("capital", "Vốn góp (đ)", "number", { value: "0" }),
      f("ownership", "Tỷ lệ sở hữu (%)", "number", { value: "0" }),
      f("responsibility", "Trách nhiệm", "textarea"),
    ],
  },
  {
    action: "agreement",
    title: "Thỏa thuận phân chia",
    module: "organization",
    fields: [
      f("name", "Tên thỏa thuận"),
      f("effective", "Ngày hiệu lực", "date"),
      f("terms", "Điều khoản, quyền lợi", "textarea"),
      f("benefits", "Thành viên và tỷ lệ hưởng lợi", "benefits"),
    ],
  },
  {
    action: "decision",
    title: "Ghi nhận quyết định",
    module: "organization",
    fields: [
      f("name", "Tên quyết định"),
      f("effective", "Ngày hiệu lực", "date"),
      f("terms", "Nội dung và căn cứ", "textarea"),
    ],
  },
  {
    action: "staff",
    title: "Tiếp nhận nhân sự",
    module: "staff",
    fields: [
      f("name", "Họ tên"),
      opts("employment", "Loại nhân sự", [
        "full_time|Toàn thời gian",
        "part_time|Bán thời gian",
        "collaborator|Cộng tác viên",
      ]),
      f("position", "Chức vụ"),
      f("phone", "Điện thoại", "tel", { optional: true }),
    ],
  },
  {
    action: "teacher",
    title: "Thêm giáo viên",
    module: "staff",
    fields: [
      f("name", "Họ tên"),
      f("subjectIds", "Môn được phân công", "multi", { source: "subjects" }),
      f("rate", "Lương mỗi buổi (đ)", "number"),
      f("phone", "Điện thoại", "tel", { optional: true }),
    ],
  },
  {
    action: "contract",
    title: "Lưu hợp đồng",
    module: "staff",
    fields: [
      f("name", "Mã/tên hợp đồng"),
      select("staffId", "Nhân viên/giáo viên", "people"),
      opts("basis", "Cơ sở thù lao", [
        "session|Theo buổi",
        "hour|Theo giờ",
        "fixed|Cố định mỗi tháng",
      ]),
      f("rate", "Mức thù lao (đ/buổi, đ/giờ hoặc đ/tháng)", "number"),
      f("start", "Bắt đầu", "date"),
      f("end", "Kết thúc", "date"),
      f("terms", "Nội dung hợp đồng", "textarea"),
    ],
  },
  {
    action: "work",
    title: "Giao công việc",
    module: "staff",
    fields: [
      f("name", "Tên công việc"),
      select("assignee", "Người phụ trách", "accounts"),
      f("due", "Hạn hoàn thành", "date"),
      opts("status", "Trạng thái", ["pending|Cần xử lý", "done|Hoàn thành"]),
      f("notes", "Mô tả", "textarea"),
    ],
  },
  {
    action: "createPayroll",
    title: "Lập bảng lương",
    module: "staff",
    fields: [
      select("teacherId", "Giáo viên", "teachers"),
      f("month", "Kỳ lương", "month"),
      f("adjustment", "Thưởng (+) / khấu trừ (-)", "number", { value: "0" }),
      f("note", "Ghi chú điều chỉnh", "textarea", { optional: true }),
    ],
  },
  {
    action: "approvePayroll",
    title: "Duyệt bảng lương",
    module: "staff",
    fields: [select("id", "Bảng nháp", "payrollDrafts")],
  },
  {
    action: "payPayroll",
    title: "Xác nhận trả lương",
    module: "staff",
    fields: [
      select("id", "Bảng đã duyệt", "payrollApproved"),
      opts("method", "Nguồn chi", ["Tiền mặt", "Chuyển khoản"]),
    ],
  },
  {
    action: "lead",
    title: "Ghi nhận tư vấn tuyển sinh",
    module: "students",
    fields: [
      f("name", "Tên người đăng ký"),
      f("phone", "Liên hệ"),
      opts("source", "Nguồn", [
        "direct|Trực tiếp",
        "online|Trực tuyến do nhân viên tiếp nhận",
      ]),
      opts("stage", "Giai đoạn", [
        "new|Mới",
        "consulted|Đã tư vấn",
        "tested|Đã kiểm tra",
        "registered|Đã đăng ký",
        "closed|Đóng",
      ]),
      f("notes", "Nội dung tư vấn", "textarea"),
    ],
  },
  {
    action: "student",
    title: "Thêm học viên và xếp lớp",
    module: "students",
    fields: [
      f("name", "Họ tên"),
      f("birth", "Ngày sinh", "date"),
      f("grade", "Khối (1–12)", "number", { value: "9" }),
      f("school", "Trường", "text", { optional: true }),
      f("parent", "Phụ huynh/người giám hộ"),
      f("zalo", "Số liên hệ (10 chữ số)"),
      select("courseId", "Lớp cùng khối (có thể để trống)", "courses", true),
    ],
  },
  {
    action: "assessment",
    title: "Ghi kiểm tra đầu vào",
    module: "students",
    fields: [
      f("name", "Bài kiểm tra"),
      select("studentId", "Học viên", "students"),
      f("score", "Điểm 0–10", "number"),
      f("date", "Ngày kiểm tra", "date"),
      f("recommendation", "Đề xuất xếp lớp", "textarea"),
    ],
  },
  {
    action: "enroll",
    title: "Xếp lớp / đăng ký tiếp",
    module: "students",
    fields: [
      select("studentId", "Học viên", "students"),
      select("courseId", "Lớp", "courses"),
    ],
  },
  {
    action: "lifecycle",
    title: "Bảo lưu / nghỉ / chuyển lớp",
    module: "students",
    fields: [
      select("enrollmentId", "Đăng ký", "enrollments"),
      opts("event", "Nghiệp vụ", [
        "suspend|Bảo lưu",
        "resume|Học lại sau bảo lưu",
        "withdraw|Thôi học",
        "transfer|Chuyển lớp",
      ]),
      select("courseId", "Lớp đích (khi chuyển lớp)", "courses", true),
      f("reason", "Lý do; khoản học phí xử lý riêng", "textarea"),
    ],
  },
  {
    action: "studentStatus",
    title: "Cập nhật tình trạng học viên",
    module: "students",
    fields: [
      select("id", "Học viên", "students"),
      opts("status", "Trạng thái", [
        "Tiềm năng",
        "Chờ lớp",
        "Đang học",
        "Sắp hết khóa",
        "Học tiếp",
        "Đã nghỉ",
      ]),
      f("reason", "Lý do nghỉ nếu có", "textarea", { optional: true }),
    ],
  },
  {
    action: "addSubject",
    title: "Thêm môn học",
    module: "training",
    fields: [
      f("name", "Tên môn"),
      f("price", "Đơn giá mặc định mỗi buổi", "number"),
    ],
  },
  {
    action: "program",
    title: "Lưu chương trình đào tạo",
    module: "training",
    fields: [
      f("name", "Tên chương trình"),
      f("sessions", "Số buổi", "number"),
      f("description", "Mục tiêu/nội dung", "textarea"),
    ],
  },
  {
    action: "course",
    title: "Tạo lớp dự kiến",
    module: "training",
    fields: [
      f("name", "Tên lớp"),
      opts("billingMode", "Cách lập khoản phải thu", [
        "course|Toàn khóa theo số buổi",
        "month|Theo buổi đã xếp lịch từng tháng",
      ]),
      select("subjectId", "Môn", "subjects"),
      f("grade", "Khối", "number", { value: "9" }),
      select("teacherId", "Giáo viên đúng môn", "teachers"),
      f("days", "Thứ học", "days"),
      f("time", "Giờ học (18:00-19:30)", "text", { value: "18:00-19:30" }),
      f("sessions", "Số buổi", "number", { value: "16" }),
      f("price", "Đơn giá mỗi buổi", "number"),
      f("capacity", "Sĩ số tối đa", "number", { value: "20" }),
      f("start", "Ngày bắt đầu dự kiến", "date"),
    ],
  },
  {
    action: "openCourse",
    title: "Mở lớp đủ điều kiện",
    module: "training",
    fields: [select("id", "Lớp dự kiến", "planned")],
  },
  {
    action: "room",
    title: "Thêm phòng học",
    module: "training",
    fields: [
      f("name", "Tên phòng"),
      f("capacity", "Sức chứa", "number"),
      f("location", "Vị trí"),
    ],
  },
  {
    action: "equipment",
    title: "Ghi thiết bị",
    module: "training",
    fields: [
      f("name", "Tên thiết bị"),
      select("roomId", "Phòng", "room"),
      f("quantity", "Số lượng", "number"),
      f("condition", "Tình trạng"),
    ],
  },
  {
    action: "bookRoom",
    title: "Xếp phòng cho buổi học",
    module: "training",
    fields: [
      select("lessonId", "Buổi học chưa check-in", "unmarkedLessons"),
      select("roomId", "Phòng", "room"),
    ],
  },
  {
    action: "reschedule",
    title: "Đổi ngày / học bù",
    module: "training",
    fields: [
      select("lessonId", "Buổi học chưa check-in", "unmarkedLessons"),
      f("date", "Ngày mới", "date"),
      f("reason", "Lý do", "textarea"),
    ],
  },
  {
    action: "substitute",
    title: "Phân công dạy thay",
    module: "training",
    fields: [
      select("lessonId", "Buổi học", "lessons"),
      select("teacherId", "Giáo viên thay", "teachers"),
      f("note", "Lý do", "textarea"),
    ],
  },
  {
    action: "checkin",
    title: "Check-in buổi dạy hôm nay",
    module: "training",
    fields: [select("lessonId", "Buổi được phân công", "todayLessons")],
  },
  {
    action: "attendance",
    title: "Lưu chuyên cần và điểm",
    module: "training",
    fields: [
      select("lessonId", "Buổi đã check-in", "checkedLessons"),
      f("records", "Học viên trong lớp", "attendance"),
    ],
  },
  {
    action: "payment",
    title: "Ghi nhận tiền thực thu",
    module: "tuition",
    fields: [
      select("invoiceId", "Khoản phải thu", "invoices"),
      f("amount", "Số tiền đã nhận (đ)", "number"),
      opts("method", "Hình thức", ["Tiền mặt", "Chuyển khoản"]),
      f(
        "reference",
        "Mã giao dịch ngân hàng (bắt buộc khi chuyển khoản)",
        "text",
        { optional: true },
      ),
    ],
  },
  {
    action: "adjustment",
    title: "Đề nghị điều chỉnh / hoàn tiền",
    module: "tuition",
    fields: [
      select("invoiceId", "Khoản phải thu", "invoices"),
      opts("kind", "Loại", [
        "refund|Hoàn tiền (mở lại công nợ)",
        "discount|Giảm phải thu / miễn giảm",
        "increase|Tăng phải thu",
      ]),
      select("receiptId", "Phiếu gốc (khi hoàn tiền)", "receipts", true),
      f("amount", "Số tiền", "number"),
      f("reason", "Căn cứ và lý do", "textarea"),
    ],
  },
  {
    action: "approveAdjustment",
    title: "Duyệt điều chỉnh của người khác",
    module: "tuition",
    fields: [select("id", "Yêu cầu chờ duyệt", "adjustments")],
  },
  {
    action: "rejectAdjustment",
    title: "Từ chối điều chỉnh",
    module: "tuition",
    fields: [select("id", "Yêu cầu chờ duyệt", "adjustments")],
  },
  {
    action: "expense",
    title: "Ghi nhận khoản chi",
    module: "finance",
    fields: [
      opts("category", "Loại chi", [
        "Mặt bằng",
        "Điện nước",
        "Quảng cáo",
        "Thiết bị",
        "Khác",
      ]),
      f("amount", "Số tiền", "number"),
      opts("method", "Nguồn chi", ["Tiền mặt", "Chuyển khoản"]),
      f("date", "Ngày chi", "date"),
      f("description", "Nội dung", "textarea"),
    ],
  },
  {
    action: "recognition",
    title: "Ghi nhận doanh thu dịch vụ",
    module: "finance",
    fields: [
      f("name", "Tên bút ghi nhận"),
      select("invoiceId", "Khoản học phí", "invoices"),
      f("amount", "Giá trị dịch vụ đã hoàn thành", "number"),
      f("date", "Ngày ghi nhận", "date"),
      f("basis", "Căn cứ hoàn thành dịch vụ", "textarea"),
    ],
  },
  {
    action: "reconciliation",
    title: "Kiểm kê quỹ",
    module: "finance",
    fields: [
      f("name", "Tên đợt kiểm kê"),
      f("date", "Đến ngày", "date"),
      f("counted", "Số tiền kiểm đếm thực tế", "number"),
      f("notes", "Ghi chú đối soát", "textarea"),
    ],
  },
  {
    action: "distribution",
    title: "Chốt phương án phân chia",
    module: "finance",
    fields: [
      f("name", "Tên quyết định"),
      f("period", "Kỳ tháng YYYY-MM", "month"),
      f("notes", "Căn cứ quyết định", "textarea"),
    ],
  },
  {
    action: "bank",
    title: "Cấu hình tài khoản nhận tiền",
    module: "tuition",
    fields: [
      f("name", "Tên cấu hình"),
      f("bankCode", "BIN ngân hàng (6 số)"),
      f("accountNumber", "Số tài khoản"),
      f("accountName", "Tên chủ tài khoản"),
    ],
  },
  { action: "etl", title: "Chạy ETL", module: "intelligence", fields: [] },
  {
    action: "agent",
    title: "Tạo đề xuất chăm sóc theo quy tắc",
    module: "intelligence",
    fields: [],
  },
  {
    action: "saveDraft",
    title: "Sửa bản nháp",
    module: "intelligence",
    fields: [
      select("id", "Bản nháp chờ duyệt", "drafts"),
      f("content", "Nội dung mới", "textarea"),
    ],
  },
  {
    action: "approveDraft",
    title: "Duyệt đưa vào hàng đợi thông báo",
    module: "intelligence",
    fields: [select("id", "Bản nháp chờ duyệt", "drafts")],
  },
  {
    action: "skipDraft",
    title: "Bỏ qua bản nháp",
    module: "intelligence",
    fields: [select("id", "Bản nháp chờ duyệt", "drafts")],
  },
  {
    action: "completeTask",
    title: "Hoàn thành việc chăm sóc",
    module: "intelligence",
    fields: [select("id", "Công việc", "tasks")],
  },
  {
    action: "settings",
    title: "Chính sách vận hành",
    module: "security",
    fields: [
      f("discountRate", "Ưu đãi khi học nhiều môn (%)", "number"),
      f("reserveRate", "Dự phòng lợi nhuận dương (%)", "number"),
    ],
  },
];

export const forms: FormSpec[] = [
  ...originalForms.filter((f) => !["etl", "distribution"].includes(f.action)),
  ...presentationForms,
].map((f) => ({
  ...f,
  module:
    f.module === "training"
      ? "students"
      : f.module === "tuition"
        ? "finance"
        : f.module,
}));
