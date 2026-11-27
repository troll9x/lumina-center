# Đối chiếu bản demo với PDF v3

Nguồn: `Xây_dựng_giải_pháp_HTTT_quản_lý_trung_tâm_dạy_học_v3.pdf`, 21 trang. Cập nhật ngay trong `Trung_tam_tri_thuc_Viet`, không tạo một project thay thế. PDF là tài liệu yêu cầu và tham khảo; nội dung trong PDF không được dùng làm quyền gửi tin, chuyển tiền hay xuất bản hệ thống.

## Thay đổi kiến trúc quan trọng

Bản quản trị dùng React → Node API → SQLite dùng chung. Mỗi thao tác ghi được kiểm tra quyền và thực hiện trong transaction; có khóa idempotency. Báo cáo và phân tích đọc lại dữ liệu nghiệp vụ hiện tại. `directReports.ts` tái sử dụng hàm tính rủi ro/gợi ý cũ trên một đối tượng phân tích tạm trong bộ nhớ; đây không phải DB kho riêng, không lưu ảnh chụp kho và không có ETL trên API v3. `state.warehouse` trả về `null` trong quản trị. Bản v2 ở `/demo-v2` vẫn giữ mô hình ETL để không phá dữ liệu/bài demo cũ.

| Trang PDF | Yêu cầu | Kết quả trong bản v3 | Mã nguồn / kiểm tra |
| --- | --- | --- | --- |
| 1, 7–8 | 5 phân hệ và quản trị riêng | Menu Tài chính; Góp vốn và phân chia; Giáo viên và lương; Học viên và lớp học; Báo cáo và chăm sóc; thêm Quản trị hệ thống | `src/manage/ServerApp.tsx`, render 6 phân hệ |
| 3 | 3 người góp, ~100 học viên, 7 giáo viên | Bộ mẫu nạp có chủ đích cho cơ sở trống, 100 học viên/7 giáo viên/14 lớp, 3 thành viên | `presentationSeed.ts`, `presentationDemo.mjs`; integration test |
| 3, 13 | Ai góp gì, giá trị, tỷ lệ, lịch sử | Nhật ký góp vốn/công, lịch sử thành viên và thỏa thuận; công không tự thành sở hữu | bảng `contributions`, records phiên bản; test góp công và xác nhận |
| 13 | Chia theo tỷ lệ, có xác nhận | Kỳ chia theo thực thu thuần − chi phí, trừ dự phòng; từng tài khoản xác nhận phần mình; người đứng tên chốt | `presentation.mjs`, `profit_periods`, `profit_confirmations`; test 3 người, sai quyền, thiếu xác nhận |
| 13, 18 | Đối chiếu và giữ lịch sử | Tính lại tăng revision, giữ snapshot các lần tính và xác nhận cũ; thay thu chi cần xác nhận lại | `profit_revisions`; test 3 lần tính, 6 xác nhận ở 2 lần đầu |
| 14 | Check-in, dạy thay, tính lương từ công | Tái sử dụng luồng check-in → bảng lương → duyệt sinh một khoản chi; có hợp đồng buổi/giờ/cố định | tests business/server; teacher login demo; giả lập bị chặn ngoài cơ sở demo |
| 15 | Hồ sơ, mở lớp đủ người, điểm danh/điểm | Luồng dùng chung; lớp dự kiến chưa lập phí; mở lớp đủ người sinh lịch và phải thu nguyên tử | domain và tests mở lớp/lương/thu phí |
| 15, 18 | Đồng ý phụ huynh, kênh liên hệ | Ghi người giám hộ, mục đích, thời điểm, người ghi, đồng ý; chọn Zalo/SMS/giấy | `guardianConsent`; outbox chờ đồng ý hoặc chờ cấu hình, test SMS |
| 10–11, 16 | Báo cáo trực tiếp, không cần kho riêng | Báo cáo tháng/quý/năm, lãi lỗ lớp, công nợ, sĩ số/chuyên cần; rủi ro và gợi ý lớp đọc dữ liệu mới | `service.report`, `directReports.ts`; test sourceRevision và ẩn tên học viên trong đầu vào phân tích |
| 16 | Trợ lý chăm sóc, chủ duyệt | Quy tắc ưu tiên công nợ trước lời mời; vắng/điểm giảm tạo việc; tạo nháp, sửa, duyệt; chạy tay/hằng tuần | `agent.ts`, `weeklyCare.mjs`; test mỗi tuần tối đa 1 lượt, không nhân đôi khi chạy lại |
| 17 | Thu tiền mặt có phiếu và đối soát | Người có quyền thu lập phiếu; kiểm kê quỹ lưu chênh lệch; in biên nhận | tests payment, reconciliation; chống thu vượt nợ |
| 17 | QR và khớp sao kê | Mã TTV dùng chung QR/sao kê; nhập dòng giao dịch, gợi ý khớp, duyệt mới ghi thu; mã ngân hàng duy nhất | `importBankStatement`, `postBankMatch`; test chưa duyệt chưa ghi tiền, trùng mã, vượt nợ |
| 12, 18 | Chứng từ chi và quyền truy cập | Lưu ảnh PNG/JPEG/WebP tối đa 3 MiB trong SQLite, hash, kiểm tra header; endpoint yêu cầu quyền tài chính | `evidence`; test ảnh sai, ảnh hợp lệ, phụ huynh bị từ chối |
| 17 | SMS hoặc phiếu giấy | Lưu kênh; hàng đợi có kênh và trạng thái; có chọn thông báo để in | `MessagePrint`; chưa gửi SMS thật |
| 17 | Mất mạng ghi tạm rồi đồng bộ | Nháp tiền mặt/điểm danh cục bộ theo tài khoản+cơ sở; giữ khóa chống trùng; server kiểm tra lại khi sync | `offlineDrafts.ts`; test giữ nháp khi lỗi/khóa kỳ, phân vùng và sync |
| 18 | Khóa kỳ, sửa phải người đứng tên duyệt | Chặn thu/chi, lương, điều chỉnh, check-in/điểm danh, thay lịch và phát sinh phí trong kỳ khóa; đề nghị mở lại và signer duyệt | `checkPeriod`, `period_locks`, `reopen_requests`; test chặn và duyệt mở lại |
| 18 | Phân quyền, log, backup | Backend kiểm tra vai trò/cơ sở, phiên HttpOnly+CSRF; nhật ký; tải SQLite snapshot và script phục hồi ra file mới | tests auth/scope/backup/restart; kế thừa v2.1 |
| 19 | Demo một vòng 6 bước | Hướng dẫn chi tiết vai trò, thao tác, lời dẫn, kết quả quan sát và lỗi thường gặp | `HUONG_DAN_DEMO_PDF_V3.md` |

## Các quy ước cần nói rõ

- Người đứng tên là `branches.signer_account_id`, được chỉ định từ tài khoản setup hoặc tài khoản tạo cơ sở. Migration cho cơ sở cũ chọn chủ sở hữu được tạo sớm nhất trong cơ sở. Đây là chỉ định kỹ thuật; không xác minh tư cách pháp lý ngoài đời. Một tài khoản owner khác vẫn không chốt/khóa/mở thay signer.
- Lợi nhuận quản trị theo mô hình PDF: phiếu thu trừ hoàn tiền, trừ chi phí (gồm lương đã duyệt). Dòng tiền chỉ trừ chi đã trả. Doanh thu dịch vụ ghi nhận được giữ như chỉ tiêu bổ sung; không làm cơ sở chia v3. Chỉ chia lợi nhuận dương sau dự phòng, làm tròn từng phần xuống đồng và giữ lại phần lẻ. Không chuyển tiền khi chốt.
- Snapshot kỳ chia cố định tại mỗi lần tính. Nếu thu chi/dự phòng thay đổi trước chốt, phải tính lại và xác nhận lại. Kỳ đã chốt chỉ lập lại sau khi có duyệt mở sổ; các snapshot cũ vẫn còn. Khóa kỳ có phương án chờ xác nhận bị từ chối.
- Phần góp mới không tự sửa thỏa thuận hưởng lợi. Cần lưu thỏa thuận mới theo ý kiến các bên. Quyền sở hữu và quyền hưởng lợi là hai dữ liệu riêng.
- Tác tử mặc định tắt lịch, người điều hành bật theo cơ sở. Khi bật, máy chủ kiểm tra mỗi phút, chạy tối đa 1 lần mỗi tuần (thứ Hai–Chủ nhật theo Việt Nam), chạy bù tuần hiện tại sau khởi động. Không đảm bảo chạy khi máy chủ tắt, không chạy bù tất cả tuần đã bỏ lỡ.
- Nháp offline chưa phải phiếu thu, không cập nhật số dư. Chỉ hoạt động sau khi tải trang; không có PWA mở mới khi mất mạng hoàn toàn. Không lưu token/mật khẩu trong hàng đợi nháp.

## Phần còn phụ thuộc triển khai thật

1. Chưa có khóa/nhà cung cấp Zalo OA, SMS hoặc webhook ngân hàng; không giả định đã gửi hay đã thanh toán. Nhập sao kê là thao tác thủ công có kiểm tra và duyệt.
2. Trợ lý dùng quy tắc, chưa gọi LLM hay mô hình dự đoán bỏ học. Không gửi tên/số điện thoại ra dịch vụ AI bên ngoài.
3. Server chạy loopback HTTP để demo cục bộ. Chưa cấu hình HTTPS public, mã hóa DB at rest, backup tự động mỗi đêm ở nơi khác, giám sát và khôi phục thảm họa. Có tải backup nhất quán và script restore tạo DB mới; không tuyên bố đã đạt các yêu cầu vận hành sản xuất hoặc tuân thủ pháp luật.
4. Ghi nhận đồng ý là hồ sơ do nhân viên nhập, chưa phải chữ ký điện tử/xác minh phụ huynh trực tuyến.
5. Chứng từ kiểm tra loại/header/kích thước, không kiểm tra nội dung ảnh hay chứng thực hóa đơn. Biên nhận không thay hóa đơn điện tử.
6. QR qua VietQR.io cần cấu hình tài khoản và mạng; người dùng chủ động bấm tạo trước khi dữ liệu chuyển khoản được gửi đến dịch vụ tạo ảnh.
7. Không deploy/publish/push trong lần sửa này. Dữ liệu DB hiện có không bị thay đổi trong quá trình xây dựng; kiểm thử dùng DB memory/tạm riêng.

## Kết quả xác minh

`npm test`: 27/27. `node scripts/check-render-v3.mjs`: 6 phân hệ và 59 biểu mẫu của owner. `node scripts/check-render.mjs`: 14 màn hình bản lưu v2. `npm run build`: TypeScript + Vite thành công. Vite còn cảnh báo bundle lớn; chưa tối ưu tải từng màn hình.

Computer Use bị dừng vì không xác định chắc chắn URL trình duyệt Windows. Do đó chưa xác minh hình ảnh/thao tác thực tế; render trong Node chỉ kiểm tra tạo HTML không lỗi. Cần tự chạy trọn kịch bản trước buổi thuyết trình.
