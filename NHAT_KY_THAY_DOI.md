# Nhật ký thay đổi — Trung tâm Tri Thức Việt

File này tập trung ghi những thay đổi đã thực hiện trong project. Mỗi đợt sửa tiếp theo bổ sung một mục mới gồm: nội dung, tệp liên quan, kiểm tra và giới hạn còn lại.

## Đợt nâng cấp theo PDF v3 — 27/11/2026

Phạm vi: chỉnh sửa trực tiếp thư mục `Trung_tam_tri_thuc_Viet`, nâng phiên bản package từ **2.1.0 lên 3.0.0**.

### 1. Giao diện và điều hướng

- Sắp xếp lại thành 5 phân hệ nghiệp vụ: **Tài chính; Góp vốn và phân chia; Giáo viên và lương; Học viên và lớp học; Báo cáo và chăm sóc**. Quản trị hệ thống là mục riêng.
- Trang `/` và `/quan-tri` mở bản quản trị có đăng nhập.
- Chuyển bản demo localStorage cũ sang `/demo-v2`, giữ dữ liệu cũ riêng biệt. Trang đăng ký tư vấn vẫn ở `/dang-ky`.
- Thêm biểu mẫu, bảng thông tin, trạng thái dữ liệu giả lập và khu vực đồng bộ nháp.
- Tệp chính: `src/main.tsx`, `src/manage/ServerApp.tsx`, `forms.ts`, `presentationForms.ts`, `PresentationPanels.tsx`, `manage.css`.

### 2. Báo cáo dùng chung cơ sở dữ liệu

- Báo cáo quản trị và dữ liệu phân tích được tính từ dữ liệu nghiệp vụ hiện tại; không cần bấm Chạy ETL.
- API quản trị trả `state.warehouse = null`. Hàm phân tích cũ được tái sử dụng trên dữ liệu tạm trong bộ nhớ, không tạo kho dữ liệu riêng.
- Bổ sung sĩ số, chuyên cần theo lớp và gợi ý mở lớp theo danh sách chờ.
- Chỉ tiêu chia lợi nhuận dùng **thực thu thuần − chi phí**, gồm lương đã duyệt; doanh thu dịch vụ ghi nhận được giữ như chỉ tiêu bổ sung.
- Tệp chính: `src/directReports.ts`, `server/service.mjs`, `src/manage/ServerApp.tsx`.

### 3. Góp vốn, góp công và chia lợi nhuận

- Thêm nhật ký phần góp: thành viên, hình thức, giá trị quy đổi, tỷ lệ thỏa thuận, ngày và căn cứ.
- Liên kết thành viên với tài khoản xác nhận và hồ sơ giáo viên nếu có.
- Tách quyền sở hữu khỏi tỷ lệ hưởng lợi; ghi góp công không tự tạo quyền sở hữu hoặc thay thỏa thuận phân chia.
- Thêm luồng lập kỳ chia → từng thành viên xác nhận phần mình → người đứng tên chốt.
- Kiểm tra đủ xác nhận và số thu/chi/dự phòng chưa đổi trước khi chốt.
- Tính lại tăng lần tính, giữ snapshot và xác nhận cũ, yêu cầu xác nhận lại. Chốt phương án không thực hiện chuyển tiền.
- Tệp chính: `server/presentation.mjs`, `server/security.mjs`, các bảng `contributions`, `profit_periods`, `profit_confirmations`, `profit_revisions`.

### 4. Khóa kỳ và duyệt mở lại

- Chỉ tài khoản được chỉ định là người đứng tên được khóa kỳ và duyệt mở lại.
- Chặn tại API các thao tác liên quan kỳ khóa: thu/chi, lương, điều chỉnh, check-in/điểm danh, thay lịch và phát sinh phí.
- Lưu đề nghị sửa sau khóa; người đứng tên duyệt mới mở lại. Kỳ chia đã chốt cần tính lại sau sửa thì lấy xác nhận lại.
- Tệp chính: `server/presentation.mjs`, `server/service.mjs`; bảng `period_locks`, `reopen_requests`.

### 5. Thu học phí, sao kê và chứng từ

- Dùng cùng mã đối soát `TTV...` cho QR và khớp nội dung sao kê.
- Thêm nhập sao kê, gợi ý khớp khoản thu và bước duyệt ghi thu. Nhập sao kê chưa làm giảm công nợ.
- Kiểm tra mã giao dịch duy nhất, số tiền không vượt công nợ và ngăn ghi thu lại dòng đã xử lý.
- Thêm ảnh chứng từ chi PNG/JPEG/WebP tối đa 3 MiB, kiểm tra loại/header, lưu hash và nội dung trong SQLite.
- Endpoint xem ảnh kiểm tra phiên đăng nhập, cơ sở và quyền tài chính.
- Giữ các luồng thu tiền mặt, biên nhận, điều chỉnh/hoàn tiền và kiểm kê quỹ của bản trước.
- Tệp chính: `server/presentation.mjs`, `server/app.mjs`, `src/manage/PresentationPanels.tsx`, `src/directReports.ts`.

### 6. Phụ huynh và chăm sóc

- Ghi nhận đồng ý liên hệ: người giám hộ, mục đích, thời điểm, người ghi và kênh Zalo/SMS/phiếu giấy.
- Hàng đợi thông báo thể hiện rõ chờ đồng ý hoặc chưa cấu hình kênh gửi; bổ sung in phiếu thông báo.
- Tác tử dùng dữ liệu hiện tại, ưu tiên công nợ trước lời mời học tiếp; tạo nháp hoặc công việc cần xử lý.
- Thêm lịch chăm sóc có thể bật/tắt theo cơ sở, tối đa một lượt mỗi tuần theo giờ Việt Nam khi máy chủ chạy. Khởi động lại chỉ chạy bù tuần hiện tại và chống trùng lượt.
- Tác tử không tự gửi tin hoặc sửa học phí; người dùng phải duyệt bản nháp.
- Tệp chính: `src/types.ts`, `src/agent.ts`, `server/database.mjs`, `server/weeklyCare.mjs`, `server/presentation.mjs`.

### 7. Nháp khi mất kết nối

- Lưu nháp thu tiền mặt và điểm danh trên trình duyệt khi gặp lỗi kết nối.
- Phân vùng nháp theo tài khoản và cơ sở, giữ nguyên khóa chống trùng khi đồng bộ.
- Nháp chưa ghi sổ, chưa cập nhật công nợ. Server kiểm tra lại quyền, kỳ khóa và tính hợp lệ khi nhận.
- Giữ nháp nếu đồng bộ thất bại; có nút bỏ từng nháp sau đối chiếu.
- Tệp chính: `src/offlineDrafts.ts`, `src/manage/ServerApp.tsx`, `tests/offline.test.mjs`.

### 8. Bộ dữ liệu thuyết trình

- Thêm chức năng nạp mẫu có chủ đích cho cơ sở hoàn toàn trống: **100 học viên, 7 giáo viên, 14 lớp, 3 thành viên**.
- Mẫu minh họa sở hữu 60/40/0 và quyền lợi theo thỏa thuận 50/30/20, dự phòng 10%.
- Tạo tài khoản mẫu Chị Lan, Anh Tuấn, Cô Hà; mật khẩu do người nạp tự chọn, không có mật khẩu mặc định công khai.
- Cho phép giả lập check-in/điểm danh khác ngày chỉ trong cơ sở đã nạp mẫu và có nhãn demo. API chặn giả lập ở cơ sở thường.
- Tệp chính: `src/presentationSeed.ts`, `server/presentationDemo.mjs`.

### 9. Cơ sở dữ liệu và tương thích

- Thêm migration `server/migrations/005_presentation_v3.sql`: phần góp, kỳ chia/xác nhận/lịch sử, khóa kỳ/đề nghị mở, chứng từ, sao kê, lịch chăm sóc; thêm chỉ định signer và cờ demo cho cơ sở, kênh cho outbox.
- Giữ xác thực, CSRF, phân quyền backend, chống ghi trùng, transaction, backup và phục hồi của bản trước.
- Migration cho cơ sở cũ chọn signer từ tài khoản owner sớm nhất thuộc cơ sở; cần kiểm tra lại chỉ định trước khi dùng thực tế.
- Trong đợt xây dựng này, kiểm thử dùng DB memory/tạm riêng; không xóa hoặc reset DB nghiệp vụ hiện có, không xóa localStorage demo cũ.

### 10. Tài liệu đã thêm/cập nhật

| Tệp | Nội dung |
| --- | --- |
| `README.md` | Điểm bắt đầu cho bản 3.0, cách chạy, nạp mẫu và giới hạn |
| `HUONG_DAN_DEMO_PDF_V3.md` | Kịch bản thuyết trình 6 bước, tài khoản, thao tác, lời dẫn và kết quả cần quan sát |
| `docs/DOI_CHIEU_PDF_V3.md` | Đối chiếu slide với tính năng, mã nguồn, kiểm thử và phần chưa triển khai |
| `docs/API_PDF_V3.md` | API mới, payload, quyền, khóa kỳ, sao kê, nháp và lịch tuần |
| `docs/README_V2_LUU_TRU.md` | Lưu nội dung README bản trước |
| `HUONG_DAN_DEMO.md` và các tài liệu quản trị/API/kết quả/thiết kế cũ | Thêm ghi chú dẫn sang tài liệu v3, giữ nội dung cũ để tham khảo |
| `package.json`, `package-lock.json` | Đổi phiên bản thành 3.0.0 |
| `NHAT_KY_THAY_DOI.md` | Tập trung ghi lại nội dung thay đổi theo yêu cầu của người dùng |

### 11. Kết quả kiểm tra của đợt nâng cấp

- `npm test`: **27/27** kiểm thử qua, gồm nghiệp vụ cũ, API, phân quyền, sao kê, chứng từ, dữ liệu mẫu, xác nhận/khóa kỳ, lịch tuần và nháp offline.
- `node scripts/check-render-v3.mjs`: render thành công **6 phân hệ và 59 biểu mẫu** của owner.
- `node scripts/check-render.mjs`: render thành công **14 màn hình** bản lưu v2.
- `npm run build`: TypeScript và Vite thành công. Vite còn cảnh báo bundle lớn, chưa tối ưu tải theo màn hình.
- Kiểm tra HTTP bằng máy chủ dùng DB memory: `/`, `/quan-tri`, `/demo-v2`, `/dang-ky`, `/api/status` đều trả 200.
- `git diff --check`: không có lỗi khoảng trắng tại lần kiểm tra cuối đợt nâng cấp.

Các kết quả trên thuộc đợt nâng cấp phần mềm. Lần bổ sung file nhật ký này chỉ thay tài liệu, không chạy lại toàn bộ kiểm thử ứng dụng.

### 12. Giới hạn và trạng thái bàn giao

- Chưa nối gửi Zalo OA/SMS, webhook ngân hàng hoặc LLM thật. Sao kê nhập thủ công có duyệt; tác tử dùng quy tắc.
- Chưa cấu hình HTTPS public, mã hóa DB at rest và sao lưu tự động mỗi đêm ngoài máy. Có chức năng tải backup nhất quán và phục hồi ra DB mới.
- Lịch tuần cần bật và giữ Node server chạy. Nháp offline cần trang đã tải trước; chưa có PWA mở mới hoàn toàn mất mạng.
- Ghi đồng ý phụ huynh là hồ sơ nhân viên nhập, chưa có xác minh/chữ ký điện tử. Chứng từ ảnh không được chứng thực nội dung; biên nhận không thay hóa đơn điện tử.
- Computer Use trên Windows bị dừng vì không xác định chắc chắn URL, nên chưa xác minh trực quan bố cục/thao tác. Render trong Node không thay kiểm tra trình duyệt.
- Kết thúc đợt chỉnh sửa phần mềm, các thay đổi nằm ở working tree nhánh `version-2`. Đợt bàn giao GitHub được ghi riêng bên dưới. Chưa triển khai production.

## Bàn giao mã nguồn lên GitHub — 27/11/2026

- Theo yêu cầu của người dùng, commit toàn bộ bản 3.0.0, tài liệu demo, API, đối chiếu PDF và nhật ký thay đổi.
- Nhánh bàn giao: `version-2`, remote `https://github.com/troll9x/lumina-center.git`.
- Tái sử dụng kết quả kiểm thử/build đã hoàn tất ở đợt nâng cấp; lần bàn giao chỉ cập nhật ghi chú tài liệu và kiểm tra diff trước commit.
- File DB, backup, cấu hình môi trường, dependency và output build vẫn được bỏ qua bởi `.gitignore`.
- Mã commit và kết quả đồng bộ được kiểm chứng bằng Git sau thao tác push. Bàn giao mã nguồn không triển khai ứng dụng production.
