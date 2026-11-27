> **Cập nhật PDF v3:** tài liệu bên dưới mô tả bản trước. Hướng dẫn hiện hành: [demo PDF v3](../HUONG_DAN_DEMO_PDF_V3.md) và [API PDF v3](API_PDF_V3.md). Quản trị hiện ở `/` hoặc `/quan-tri`; bản demo ETL cũ ở `/demo-v2`.

# Kết quả rà soát và nâng cấp cục bộ

Ngày: 23/11/2026. Thư mục: `Trung_tam_tri_thuc_Viet`. Phạm vi đã làm: một đợt nâng cấp nền tảng vận hành và nghiệp vụ ưu tiên từ bản demo 2.0 sang 2.1. **Chưa coi toàn bộ prompt hệ thống hoàn chỉnh là đã đạt; các hạng mục tồn đọng được liệt kê cụ thể bên dưới.** Không triển khai production, không đẩy bản này lên GitHub, không xóa dữ liệu người dùng, không ghi đè localStorage mẫu.

## 1. Hiện có và đã bổ sung

| Phân hệ           | Tận dụng từ bản trước                                            | Phần bổ sung hoạt động qua UI/API/SQLite                                                                                                                                                                             |
| ----------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tổ chức           | Khái niệm quản lý và phân chia                                   | Cơ sở độc lập, thành viên vốn/công, sở hữu và lịch sử thay đổi, thỏa thuận quyền hưởng lợi riêng với sở hữu, quyết định, chốt phân chia                                                                              |
| Nhân sự           | Giáo viên, check-in, bảng lương buổi, duyệt tạo chi              | Nhân viên toàn/bán thời gian/cộng tác, hợp đồng, giao việc; đơn giá buổi/giờ theo hợp đồng; lương cố định tháng phân bổ ngày lịch, phụ cấp/thưởng/khấu trừ, duyệt/trả và chống tính trùng                            |
| Tuyển sinh        | Hồ sơ học viên/giám hộ, xếp lớp, trạng thái                      | Đăng ký công khai có bật/tắt và đồng ý liên hệ; tiếp nhận thành tư vấn; lịch sử tiến trình; đầu vào; bảo lưu, thôi, chuyển, tiếp tục và đăng ký lại                                                                  |
| Đào tạo           | Môn, lớp, ngưỡng mở, lịch, dạy thay, điểm                        | Danh mục chương trình, phòng/thiết bị, xếp phòng kiểm tra trùng/sức chứa, đổi ngày/học bù; máy chủ không cho giả lập check-in                                                                                        |
| Học phí           | Học phí khóa theo số buổi, ưu đãi nhiều môn, phiếu/thu nhiều lần | Thu tháng theo buổi có lịch, chống lập lại theo đăng ký/kỳ; idempotency và mã ngân hàng độc nhất; đề nghị/duyệt hoàn/giảm/tăng khác người tạo; không xóa phiếu gốc; ảnh QR từ cấu hình thật qua dịch vụ theo nút bấm |
| Tài chính         | Thu, chi, lương, lãi/lỗ lớp trên thực thu                        | Tách phải thu/thực thu/doanh thu ghi nhận/chi phí/dòng tiền; ghi nhận theo căn cứ dịch vụ; quỹ tiền mặt và chênh lệch kiểm kê; kỳ tháng/quý/năm, biểu đồ ba tháng; chốt phân chia dựa trên thỏa thuận                |
| Bảo mật           | Quy tắc nghiệp vụ ở hàm thuần                                    | Tám vai trò, grant theo cơ sở và giáo viên/học viên; session HttpOnly, scrypt, CSRF/Origin, rate limit, thu hồi phiên, transaction, constraints, audit append-only, backup và restore offline sang tệp mới           |
| Hỗ trợ quyết định | ETL, kho, rủi ro và tác tử quy tắc                               | Chạy trên dữ liệu nhập thực của cơ sở; lọc quyền tại backend; duyệt vào outbox pending_configuration, không giả kết quả gửi ra ngoài                                                                                 |

Không nhập mẫu vào DB mới. Các dữ liệu giả trong `tests` chỉ dùng database tạm của kiểm thử. Bộ mẫu cũ vẫn tồn tại trong demo phục vụ học thuật, được phân biệt rõ với chế độ vận hành.

## 2. Mã nguồn và migration

### Tệp thêm

- `server/app.mjs`: HTTP API, login/setup, CSRF/Origin, phân tuyến, phục vụ build, backup và tiếp nhận công khai.
- `server/security.mjs`: scrypt, session, ma trận quyền và grant.
- `server/database.mjs`: migration, SQLite transaction, adapter AppState, projection và outbox.
- `server/service.mjs`: phạm vi đọc, nghiệp vụ mở rộng, idempotency, báo cáo và sổ điều chỉnh.
- `server/migrations/001_core.sql`: accounts/branches/grants/sessions, branch_state, financial projections, requests/audit/records/adjustments/outbox/events.
- `server/migrations/002_payment_references.sql`: mã giao dịch ngân hàng duy nhất, phiếu gốc của hoàn tiền và xếp phòng.
- `server/migrations/003_staff_payroll.sql`: lương cố định tháng và unique nhân sự/cơ sở/kỳ.
- `server/migrations/004_admissions.sql`: cấu hình tiếp nhận và đăng ký trực tuyến có consent.
- `src/manage/ServerApp.tsx`, `forms.ts`, `manage.css`: giao diện quản trị, đăng nhập, tiếp nhận công khai và biểu mẫu nghiệp vụ theo quyền.
- `scripts/dev.mjs`: chạy hai tiến trình cục bộ, dừng tiến trình do script tạo.
- `scripts/restore-db.mjs`: kiểm tra bản sao, phục hồi sang đường dẫn mới và xóa phiên cũ trong bản phục hồi.
- `tests/server.test.mjs`: kiểm thử HTTP/SQLite và nghiệp vụ mở rộng.
- `docs/GAP_ANALYSIS.md`, `API.md`, `THIET_KE_MIS.md`, `HUONG_DAN_QUAN_TRI.md`, tài liệu này.

### Tệp cập nhật

- `src/main.tsx`: phân biệt `/`, `/quan-tri`, `/dang-ky`.
- `src/types.ts`: trạng thái vòng đời, thu tháng, hoàn tiền, nguồn chi và nháp đã duyệt.
- `src/domain.ts`: thêm thu tháng tùy chọn, cho đăng ký lại khi đã thôi/chuyển; mặc định nghiệp vụ cũ giữ nguyên.
- `src/finance.ts`: số dư và thực thu có hoàn tiền.
- `src/agent.ts`: không nhân đôi nháp đã duyệt trong chế độ máy chủ.
- `src/utils.ts`: dùng UUID đầy đủ cho ID mới thay vì cắt còn 8 ký tự.
- `vite.config.ts`: proxy API cục bộ, base `/` cho nhiều đường dẫn.
- `package.json`, `package-lock.json`: phiên bản 2.1, Node 24+, scripts vận hành/kiểm thử; không thêm framework thay thế.
- `.gitignore`: loại DB, WAL và backup khỏi Git.
- `README.md`: hướng dẫn hai chế độ và liên kết tài liệu.

`HUONG_DAN_DEMO.md` đã có thay đổi từ yêu cầu viết hướng dẫn trước đợt này; giữ lại, không ghi đè nội dung đó. Khi review Git cần phân biệt thay đổi tài liệu có sẵn này với mã nâng cấp.

Schema thực là mô hình lai: trạng thái nghiệp vụ tương thích nằm trong JSON `branch_state`, kết hợp bảng quan hệ xác thực, giao dịch/projection tài chính và nghiệp vụ mới. Chưa chuẩn hóa toàn bộ học viên/lớp/buổi thành bảng SQL. Các quan hệ trong JSON được kiểm tra ở service; FK SQL không bao phủ toàn bộ mô hình nghiệp vụ. Đây là giới hạn kiến trúc có chủ đích để giữ domain hiện tại, cần chuẩn hóa thêm khi quy mô tăng.

Migration chạy đúng một lần theo `schema_migrations`; không DROP hay RESET dữ liệu. DB/backup không được commit. Khôi phục bản sao phải theo hướng dẫn offline, không copy tùy tiện DB đang chạy.

## 3. API, quyền, sơ đồ

- [API và payload, mã lỗi, idempotency, quyền tám vai](API.md).
- [Phân cấp, Use Case tổng thể/theo phân hệ, Activity, bốn Sequence, Class, ERD, DFD, Component, Deployment](THIET_KE_MIS.md).
- [Thiết lập và dùng từng luồng, backup/restore](HUONG_DAN_QUAN_TRI.md).

Mỗi grant gắn một cơ sở. Giáo viên gắn teacher_id; học viên/phụ huynh gắn student_id. Kế toán/tuyển sinh không được nâng quyền bằng nội dung POST. Quyền nhạy cảm điều chỉnh tiền và duyệt lương được tách; điều chỉnh tiền bắt buộc người tạo khác người duyệt. Chủ sở hữu có quyền backup toàn DB nên là vai quản trị hệ thống, không phải vai giới hạn cho chi nhánh.

## 4. Kiểm thử thực tế

Lệnh kiểm chứng:

```powershell
npm.cmd test
node scripts/check-render.mjs
npm.cmd run build
```

Kết quả đợt nâng cấp: **23 kiểm thử tự động đạt** gồm 12 cũ và 11 tích hợp mới; kiểm tra render **14 màn hình/vai trò của bản demo cũ** đạt; TypeScript và Vite build đạt. HTTP thực `/quan-tri` trả 200, `/api/status` xác nhận cơ sở dữ liệu mới cần setup. Chưa tạo tài khoản vận hành hay dữ liệu người dùng trong DB local khi kiểm tra.

| Kiểm thử mới        | Chứng cứ nghiệp vụ                                                                                                                       |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Khởi tạo/xác thực   | DB trống, không setup lần hai, 401/403, CSRF/Origin, mật khẩu ngắn không tạo dở tài khoản                                                |
| Thu tiền            | Retry cùng key cùng phiếu, khác body không dùng lại key, mã ngân hàng không lặp, thu quá mức rollback                                    |
| Điều chỉnh          | Người tạo không tự duyệt, vượt thực thu không hoàn được, không duyệt lần hai, công nợ/thực thu cập nhật đúng                             |
| Phân quyền          | Giáo viên/phụ huynh không thấy học viên không liên quan, không có chi phí chung; tuyển sinh không nhận invoice; chéo cơ sở bị 403        |
| Governance/vòng đời | Góp công không tự có sở hữu, lịch sử vốn giữ lại, bảo lưu/tiếp tục, kho không chứa tên học viên                                          |
| Phòng/lịch          | Trùng phòng bị chặn; đổi lịch thất bại giữ ngày cũ và booking                                                                            |
| Tài chính           | Doanh thu khác thực thu, dòng tiền khác lợi nhuận, chi chuyển khoản không trừ quỹ tiền mặt, quý/năm và phân chia không chốt trùng        |
| Lưu trữ/backup      | Mở thêm kết nối còn dữ liệu, migration không chạy lại, backup SQLite hợp lệ, restore sang tệp mới đọc đúng dữ liệu, logout vô hiệu phiên |
| Lương               | Theo giờ 1,5 giờ × 200.000 = 300.000; lương cố định + phụ cấp − khấu trừ, duyệt tự sinh chi và không duyệt/tính lần hai                  |
| Đăng ký trực tuyến  | Chỉ cơ sở bật mới tiếp nhận, bắt buộc consent, chuyển sang tư vấn một lần, giữ tiến trình, thu hồi quyền vô hiệu phiên                   |
| Thu tháng           | Tính theo số buổi của tháng, lập tháng sau, không trùng đăng ký/kỳ                                                                       |

Computer Use bị dừng vì không xác định chắc chắn URL hiện tại của Chrome trên Windows. Không tiếp tục thao tác UI sau chặn. **Chưa xác minh giao diện quản trị mới bằng tương tác trình duyệt/screenshot, chưa có browser E2E hoặc accessibility audit.** Các render check cũ không được trình bày như chứng cứ browser cho phần mới. Chưa quét QR/ngân hàng thật hoặc gửi tin ra ngoài.

## 5. Chưa triển khai đủ và lý do

| Phần còn thiếu                               | Trạng thái / lý do                                                                                                                                                                      |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hệ thống production                          | Chưa triển khai theo chỉ dẫn người dùng. Chưa TLS/reverse proxy, load test, monitoring, DB encryption, backup tự động ngoài máy, MFA, quên mật khẩu và quản trị vòng đời dữ liệu đầy đủ |
| Tích hợp ngân hàng/cổng thanh toán           | Chưa có nhà cung cấp, thông tin hợp đồng/API/webhook hợp lệ. Chỉ xác nhận thủ công bởi người có quyền; QR không thay thế đối soát                                                       |
| Zalo/email/SMS thật, lịch chạy tuần, AI/LLM  | Chưa cấu hình kênh/khóa/lịch; outbox giữ pending_configuration, tác tử vẫn là quy tắc. Không tạo callback hoặc kết quả gửi giả                                                          |
| Trả trước, thanh toán thừa, thu khác học phí | Chưa có ví/tín dụng học viên và phân bổ tiền thừa; không chấp nhận thu vượt công nợ. Chưa có sổ thu dịch vụ khác                                                                        |
| Chính sách giá nâng cao                      | Có khóa theo số buổi, tháng theo buổi lịch và giảm tiền có duyệt; chưa có catalog học bổng, gói buổi tự chọn, giá tháng cố định hay thu theo từng mốc tùy ý                             |
| Ghi nhận doanh thu/điều chỉnh nâng cao       | Ghi nhận thủ công có căn cứ; chưa tự phân bổ theo nghĩa vụ dịch vụ, chưa có bút đảo doanh thu, khóa kỳ và hệ thống kế toán kép/hóa đơn điện tử                                          |
| Tổ chức và tài chính hợp nhất                | Có nhiều cơ sở, lịch sử vốn, thỏa thuận và chốt phân chia; chưa có hợp nhất báo cáo, chuyển tiền liên cơ sở hay thực hiện chi trả phân phối                                             |
| Nhân sự nâng cao                             | Có hồ sơ/hợp đồng/công việc và lương; chưa có pipeline tuyển dụng/ứng viên, chấm công nhân viên ngoài giảng dạy, KPI tự động, thuế và bảo hiểm                                          |
| Đào tạo nâng cao                             | Chương trình là danh mục, chưa gắn cấu trúc bài học/tiến độ vào lớp; điểm theo buổi, chưa có ngân hàng bài thi/thang trọng số hoặc hủy buổi có hoàn phí tự động                         |
| Tỷ lệ duy trì học viên                       | Có trạng thái/học lịch và tỷ lệ học viên đang học; chưa tính retention theo cohort/chuyển trạng thái lịch sử đầy đủ. Không gọi tỷ lệ hiện tại là xác suất duy trì                       |
| Phụ huynh nhiều con, phân quyền tùy chỉnh    | Hiện một liên kết học viên trên grant; chưa có bảng guardian nhiều-nhiều hoặc tự định nghĩa quyền chi tiết ngoài tám vai cố định                                                        |
| Quy mô DB và đồng thời                       | Transaction nhất quán trong một SQLite; chưa phân trang toàn bộ snapshot hay chuẩn hóa tất cả thực thể. Chưa đánh giá tải lớn/nhiều tiến trình                                          |
| Tuân thủ pháp lý                             | Chưa đánh giá pháp lý đầy đủ, cơ sở xử lý dữ liệu, lưu/xóa/xuất dữ liệu theo chủ thể. Consent của biểu mẫu không đồng nghĩa đã đáp ứng mọi quy định                                     |

## 6. Thứ tự tiếp theo

1. Browser E2E toàn luồng, kiểm thử bất đồng bộ mất kết nối và kiểm tra người dùng trên máy trình chiếu.
2. Chuẩn hóa schema nghiệp vụ, thêm phiên bản migration dữ liệu từ JSON và kiểm tra số dư trước/sau; không nhập localStorage tự động.
3. Ví/tín dụng học viên, thu dịch vụ khác, đảo/khóa kỳ, guardian nhiều con và báo cáo hợp nhất.
4. Quy trình lưu/xóa dữ liệu, cấp lại tài khoản, kiểm toán bảo mật và kế hoạch backup ngoài máy.
5. Chọn nhà cung cấp hợp lệ để triển khai webhook ký số/đối soát và adapter thông báo; sau đó mới chạy lịch định kỳ hoặc thêm LLM.
