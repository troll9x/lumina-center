# Rà soát và kế hoạch hoàn thiện MIS

Ngày rà soát: 23/11/2026. Phạm vi: thư mục `Trung_tam_tri_thuc_Viet`, nhánh `version-2`. Không triển khai production, không nhập đè dữ liệu demo. Cột hiện trạng bên dưới mô tả trước đợt nâng cấp; kết quả thực hiện xem `KET_QUA_NANG_CAP.md`.

## Kiến trúc hiện tại và vấn đề nền tảng

React 19, TypeScript 5.9, Vite 8; UI ở `src/pages`, biểu mẫu ở `Dialogs.tsx`, kho trạng thái ở `context.tsx`. Các hàm thuần `domain.ts`, `finance.ts`, `warehouse.ts`, `agent.ts` xử lý nghiệp vụ. Dữ liệu `AppState.version=2` trong localStorage, không có database/API/migration. `seed.ts` tạo mẫu, hai vai manager/teacher và bộ chọn người dùng. Có 12 kiểm thử nghiệp vụ; bộ kiểm tra React render không thay thế browser/E2E.

Quan hệ logic: học viên → đăng ký → lớp → buổi → điểm danh/check-in; đăng ký → khoản phải thu → phiếu thu; check-in → bảng lương → chi phí; ETL tạo kho hai bảng sự kiện và năm chiều. Mở lớp và duyệt lương clone trạng thái trước khi sửa giúp tránh cập nhật nửa chừng trong một tab.

Rủi ro: có thể giả mạo vai trò và sửa localStorage; không bảo vệ API vì chưa có API; nhiều tab/người dùng có thể ghi đè; không có idempotency giao dịch; QR chỉ chuỗi demo; tin nhắn là hộp thư giả lập; chia ba người cố định; không có phạm vi chi nhánh; chưa có mật khẩu, phiên, cơ chế sao lưu DB hay thu hồi quyền. Đây là demo, chưa phải hệ thống dùng cho dữ liệu thật.

## Bảng GAP

| Module     | Hiện trạng                                        | Thiếu                                                 | Ưu tiên | Giải pháp tương thích                                                                                         |
| ---------- | ------------------------------------------------- | ----------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------- |
| Tổ chức    | Một trung tâm, ba người chia đều                  | Cơ sở, thành viên, vốn/công, thỏa thuận, lịch sử      | P1      | Cơ sở độc lập; thành viên và chính sách có hiệu lực, tách sở hữu và quyền hưởng lợi                           |
| Nhân sự    | Giáo viên, check-in, lương theo buổi, thưởng tổng | Nhân viên, hợp đồng, giao việc, lương giờ/hợp đồng    | P1      | Hồ sơ nhân sự/hợp đồng/công việc; tiếp tục dùng quy tắc check-in và bảng lương đã có                          |
| Tuyển sinh | Hồ sơ, xếp lớp, trạng thái                        | Lead, tư vấn, đầu vào, bảo lưu/chuyển lớp             | P1      | Pipeline có lịch sử; vòng đời đăng ký; giữ dấu vết tài chính khi chuyển/nghỉ                                  |
| Đào tạo    | Môn, lớp, lịch, dạy thay, điểm danh/điểm          | Chương trình, phòng/thiết bị, học bù, đổi lịch        | P1      | Danh mục bổ sung; đặt phòng và đổi lịch kiểm tra giao nhau                                                    |
| Học phí    | Tự sinh, thu nhiều lần, phiếu in, công nợ         | DB, idempotency, ngân hàng, hoàn tiền/điều chỉnh      | P0      | API giao dịch có khóa lặp; sổ điều chỉnh bất biến, maker/checker; QR có ngân hàng cấu hình, không tự xác nhận |
| Tài chính  | Thu, chi, lương duyệt, lãi lỗ cơ sở thực thu      | Quỹ, đối soát, doanh thu ghi nhận, phân chia cấu hình | P0      | Báo cáo tách phải thu/thực thu/doanh thu/dòng tiền; đối soát và quyết định phân chia                          |
| Bảo mật    | Hai vai phía client                               | Đăng nhập, RBAC/scopes backend, transaction, backup   | P0      | Modular monolith Node + SQLite; phiên HttpOnly, CSRF, scrypt, quyền theo chi nhánh                            |
| Dashboard  | Quản lý/giáo viên và ETL                          | Tài khoản kế toán/tuyển sinh/phụ huynh, phạm vi cơ sở | P1      | API trả dữ liệu theo quyền; dashboard theo vai trò, lọc kỳ                                                    |
| Tích hợp   | Tác tử quy tắc, hộp thư/QR giả lập                | Nhà cung cấp thật và khóa hợp lệ                      | P2      | Không giả xác nhận thành công; chỉ triển khai adapter khi có thông tin hợp lệ                                 |

## Thiết kế mở rộng

Giữ nguyên chế độ demo tại `/`, bổ sung chế độ máy chủ tại `/quan-tri`. Không tự nhập dữ liệu mẫu sang cơ sở dữ liệu. Đường dẫn máy chủ không dùng bộ chọn vai trò; quyền được kiểm tra trong API. SQLite là thay đổi từ không có DB, nên migration tạo schema mới, không xóa DB hay localStorage cũ. Tái sử dụng `applyAction` cho nghiệp vụ gốc qua adapter lưu trữ; không duy trì hai bản quy tắc mở lớp/thu học phí/lương.

Một tiến trình Node, nhiều module, SQLite transaction `BEGIN IMMEDIATE`, ràng buộc khóa ngoại và uniqueness. Cấu hình ngân hàng, mật khẩu và tài khoản thật do người vận hành thiết lập; không có tài khoản/mật khẩu mặc định. Chỉ lắng nghe loopback khi phát triển. Tài liệu phân biệt rõ phần đã triển khai với phần tồn đọng, không coi CRUD hồ sơ hợp đồng là đã có toàn bộ payroll theo hợp đồng.

## Ma trận kiểm chứng ưu tiên

| Yêu cầu    | Chức năng / dữ liệu                   | Kiểm thử bắt buộc                                                                 |
| ---------- | ------------------------------------- | --------------------------------------------------------------------------------- |
| P0-AUTH    | users, sessions, grants               | Không đăng nhập 401, sai quyền 403, không rò chi nhánh/PII, logout vô hiệu phiên  |
| P0-PAY     | invoices, receipts, requests          | Gửi lặp cùng khóa trả cùng phiếu; khác payload cùng khóa bị từ chối; lỗi rollback |
| P0-ADJ     | adjustments, audit                    | Người tạo không tự duyệt, không hoàn quá số thu, không xóa phiếu gốc              |
| P0-DB      | migrations, branch state, constraints | Khởi tạo DB trống, mở lại còn dữ liệu, FK và duy nhất được thực thi               |
| P1-ORG     | branches, members, agreements         | Phân biệt sở hữu/góp công, tỷ lệ tổng không vượt 100%, audit                      |
| P1-TRAIN   | rooms, bookings, lessons              | Trùng phòng/giáo viên bị chặn, buổi đã chấm công không đổi lịch                   |
| REGRESSION | domain, finance, warehouse, agent     | Giữ 12 kiểm thử và kiểm tra render cũ; build thành công                           |

Không tự công bố tuân thủ pháp lý dữ liệu cá nhân. Cần đánh giá pháp lý, quy trình đồng ý/lưu trữ/xóa dữ liệu, nhà cung cấp và hạ tầng thực tế trước khi sử dụng production.
