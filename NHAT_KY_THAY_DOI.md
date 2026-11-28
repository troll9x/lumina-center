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

## Rà soát và chuẩn bị demo sẵn — 27/11/2026, phiên bản 3.1.0

### Vấn đề phát hiện và xử lý

- Quá nhiều nút cùng xuất hiện: mặc định chỉ hiện thao tác chính, có nút Xem tất cả chức năng; ẩn một số bảng phụ trong chế độ gọn.
- Bảng lịch/học viên quá dài: phân trang 25 dòng, giữ tìm kiếm toàn bộ dữ liệu; ẩn lịch chi tiết ở báo cáo gọn.
- Đổi vai trò vẫn mở màn hình cũ: chuyển màn hình theo vai trò giáo viên/kế toán/thành viên; không thay quyền backend.
- Chưa có hướng dẫn ngay trên giao diện: thêm dải demo 6 bước, lời nhắc vai trò và các nút mở phần lương/phân chia.
- Mất thời gian nhập khi trình bày: điền sẵn ví dụ học viên, lớp chờ, buổi điểm danh, khoản thu 100.000đ và giáo viên lập lương. Người dùng vẫn kiểm tra và xác nhận trước khi ghi.
- API status còn báo phiên bản 2.1: cập nhật thành 3.1.0, đồng bộ phiên bản package.
- QR phụ thuộc dịch vụ ngoài: cơ sở demo tạo QR minh họa cục bộ, không chuyển tiền hoặc gửi dữ liệu đến VietQR.io.

### Dữ liệu và cách chạy

- Thêm `server/readyDemo.mjs`, `scripts/demo.mjs`: chuẩn bị DB demo riêng với 100 học viên, 7 giáo viên, 14 lớp, 3 thành viên, 8 tài khoản; thêm phòng/chương trình/nhân sự/tư vấn/kiểm tra đầu vào/công việc.
- Có buổi DEMO-BUOI-HOM-NAY, lớp LOP-08 chờ học viên thứ 3, một dòng sao kê DEMO-CK-001 đã khớp nhưng chưa ghi thu, các nháp chăm sóc và công việc để minh họa.
- Đã chạy chuẩn bị dữ liệu trên máy, không reset DB `data/tri-thuc-viet.sqlite` hiện có. DB thường lúc kiểm tra có 0 tài khoản/0 cơ sở; các tiến trình ở cổng 3040/5174 được giữ nguyên.
- `npm run demo`: chuẩn bị hoặc mở lại dữ liệu demo, chạy cổng 3042/5176. `npm run demo:fresh`: tạo file DB mới, giữ DB cũ và cập nhật đường dẫn bộ đang dùng. Tạo dữ liệu mới qua DB tạm, backup nhất quán thành DB đích sau khi chuẩn bị thành công.
- Thông tin đăng nhập nhanh chỉ công khai trong chế độ demo được bật bằng lệnh demo và DB có hồ sơ mẫu; vẫn đăng nhập bằng API và kiểm tra quyền, không có cơ chế bỏ qua xác thực cho DB thường.
- Mật khẩu cố định chỉ dùng cho dữ liệu giả lập. DB và thông tin sinh trong `data/` vẫn nằm ngoài Git.
- Tệp giao diện: `src/manage/DemoGuide.tsx`, `ServerApp.tsx`, `manage.css`. Điều chỉnh cổng trong `scripts/dev.mjs`, `vite.config.ts` và Origin API theo cấu hình launcher.
- Thêm [DEMO_NHANH.md](DEMO_NHANH.md); cập nhật README và đầu hướng dẫn PDF v3 để ưu tiên cách chạy đơn giản.

### Kiểm tra

- Thêm `tests/ready-demo.test.mjs`: kiểm thử qua HTTP đủ 8 vai trò và trọn vòng 6 bước, gồm mở lớp, công, điểm danh, thu tiền, sao kê, lương, ba người xác nhận, chốt kỳ, AI, duyệt tin và khóa sổ; kiểm tra chuẩn bị lại không ghi đè dữ liệu.
- `npm test`: 29/29 qua. Build TypeScript/Vite thành công. Kiểm tra render các phân hệ/biểu mẫu được chạy lại.
- Đã mở ứng dụng trên Edge, kiểm tra màn hình đăng nhập nhanh, menu, dải 6 bước, dữ liệu phần góp, chuyển sang Cô Hà, phân trang và biểu mẫu check-in tự chọn đúng DEMO-BUOI-HOM-NAY. Phát hiện vấn đề màn hình sau đổi vai trò qua kiểm tra này và sửa.
- Zalo/SMS, ngân hàng và LLM thật chưa kết nối. Không tuyên bố đã kiểm tra hoàn hảo mọi thao tác/trình duyệt; báo cáo kiểm tra chi tiết trong tài liệu demo nhanh.
- Chưa commit/push các thay đổi 3.1.0 trong đợt này.

## Viết lại hướng dẫn demo hoàn chỉnh — 27/11/2026

- Viết lại `DEMO_NHANH.md` thành tài liệu thống nhất cho bản 3.1: chuẩn bị/chạy/tạo bộ sạch, 8 tài khoản, hướng dẫn giao diện, 6 bước thao tác, lời dẫn thuyết trình, kết quả cần quan sát, tình huống mở rộng, xử lý lỗi, hỏi đáp, phân chia thời gian và checklist.
- Đối chiếu tên nút, biểu mẫu và cách đổi vai trò với mã nguồn hiện tại. Làm rõ buổi DEMO-BUOI-HOM-NAY thuộc lớp Toán 8 mở rộng, khác LOP-08; phân biệt Chị Lan thành viên và Kế toán Lan Anh; tổng lương gồm mọi check-in chưa lập trong kỳ.
- Giữ đường dẫn `DEMO_NHANH.md` để các liên kết hiện có tiếp tục hoạt động. Chỉ sửa tài liệu và nhật ký, không thay mã ứng dụng hay dữ liệu, không chạy lại bộ kiểm thử phần mềm.

## Bỏ nội dung “DỮ LIỆU GIẢ LẬP” trong mã nguồn — 28/11/2026

- Xóa dòng banner chứa cụm này trên giao diện quản trị và CSS riêng không còn dùng.
- Bỏ câu chứa cụm này ở khối đăng nhập nhanh.
- Đổi mô tả trong bộ khởi tạo dữ liệu thành “Phục vụ thuyết trình”.
- Chỉ chỉnh nội dung hiển thị/mô tả, không sửa dữ liệu SQLite hiện có hoặc thay đổi nghiệp vụ.

## Bàn giao bản 3.1 lên GitHub — 28/11/2026

- Commit bản demo chuẩn bị sẵn dữ liệu, hướng dẫn 6 bước, đổi vai trò nhanh, biểu mẫu điền sẵn và giao diện thu gọn/phân trang.
- Bao gồm hướng dẫn demo hoàn chỉnh và việc bỏ nội dung “DỮ LIỆU GIẢ LẬP” khỏi mã nguồn theo yêu cầu.
- Nhánh bàn giao: `version-2`, repository `troll9x/lumina-center`.
- Kết quả đã có: 29/29 kiểm thử nghiệp vụ/API qua ở đợt rà soát; build thành công sau thay đổi nội dung gần nhất. Lần bàn giao này cập nhật tài liệu và kiểm tra diff trước commit.
- Các file SQLite, thông tin tài khoản sinh trong `data/`, dependency và thư mục build vẫn được bỏ qua bởi Git; mã nguồn tạo bộ demo được bàn giao để có thể chạy `npm run demo` trên máy khác.
- Kết quả push và mã commit được đối chiếu bằng Git; không triển khai production.
