# Trung tâm Tri Thức Việt — bản demo 3.1 theo PDF v3

Chỉnh sửa trực tiếp project hiện có theo `Xây_dựng_giải_pháp_HTTT_quản_lý_trung_tâm_dạy_học_v3.pdf`: **5 phân hệ nghiệp vụ + quản trị hệ thống**, cùng Node API và SQLite. Báo cáo đọc dữ liệu hiện tại, không có bước ETL ở chế độ quản trị.

## Demo đã có sẵn dữ liệu — nên dùng khi thuyết trình

```powershell
npm run demo
```

Mở **http://127.0.0.1:5176/**, chọn vai trò để vào ngay. Bộ mẫu nằm trong DB riêng, có sẵn 100 học viên, 7 giáo viên, 14 lớp, 8 tài khoản và dải hướng dẫn 6 bước. Các biểu mẫu chính được điền sẵn giá trị minh họa. Xem **[DEMO_NHANH.md](DEMO_NHANH.md)** trước khi trình bày. Muốn bộ sạch mới: dừng phiên demo, chạy `npm run demo:fresh` (tạo DB mới, không xóa DB cũ).

## Chạy ứng dụng quản trị bình thường

Cần Node.js 24+ (kiểm tra với Node 26). Mở terminal trong thư mục này:

```powershell
npm install
npm run dev
```

Mở **http://127.0.0.1:5174/**. `/quan-tri` cũng mở quản trị. Lần đầu tạo tài khoản người đứng tên và cơ sở; không có mật khẩu mặc định. API ở cổng 3040, Vite ở 5174.

**Muốn có dữ liệu để thuyết trình:** trong cơ sở hoàn toàn trống, vào **Quản trị hệ thống → Nạp mẫu thuyết trình PDF v3**, tự chọn mật khẩu cho tài khoản mẫu. Hệ thống nạp 100 học viên, 7 giáo viên, 14 lớp và 3 thành viên với tỷ lệ hưởng lợi 50/30/20. Không ghi đè cơ sở có dữ liệu. Nếu đang có dữ liệu, tạo cơ sở demo mới trước.

## Hướng dẫn hiện hành

- [Nhật ký thay đổi của project](NHAT_KY_THAY_DOI.md)

- [Kịch bản thuyết trình và demo 6 bước](HUONG_DAN_DEMO_PDF_V3.md)
- [Đối chiếu slide, chức năng, kiểm thử và giới hạn](docs/DOI_CHIEU_PDF_V3.md)
- [API bổ sung của bản PDF v3](docs/API_PDF_V3.md)
- [Thiết lập, backup và phục hồi máy chủ](docs/HUONG_DAN_QUAN_TRI.md)

## Các thay đổi chính

| Phân hệ | Luồng có thể chạy |
| --- | --- |
| Tài chính | Phải thu tự tạo khi xếp lớp; thu tiền mặt/chuyển khoản; QR; nhập sao kê, khớp mã và duyệt ghi thu; chứng từ ảnh; biên nhận, điều chỉnh, kiểm kê quỹ |
| Góp vốn và phân chia | Phần góp vốn/công có lịch sử; liên kết tài khoản; thỏa thuận tỷ lệ; lập kỳ, từng thành viên xác nhận, người đứng tên chốt |
| Giáo viên và lương | Hồ sơ, dạy thay, check-in, lương theo buổi/giờ và lương cố định, duyệt lương sinh một khoản chi |
| Học viên và lớp học | Tư vấn, ghi danh, mở lớp đủ tối thiểu, lịch/phòng, điểm danh, điểm số, đồng ý của phụ huynh và kênh liên hệ |
| Báo cáo và chăm sóc | Báo cáo trực tiếp, sĩ số/chuyên cần, rủi ro, gợi ý mở lớp, tác tử quy tắc chạy tay hoặc hằng tuần, duyệt tin, in phiếu |
| Quản trị hệ thống | Tài khoản, phân quyền backend, nhật ký, backup, khóa kỳ và duyệt mở lại |

Nháp mất mạng chỉ hỗ trợ thu tiền mặt và điểm danh trong trang đã mở. Nháp chưa ghi sổ; phải đăng nhập đúng tài khoản/cơ sở và đồng bộ lại, máy chủ kiểm tra trước khi nhận.

## Dữ liệu và giới hạn demo

SQLite ở `data/tri-thuc-viet.sqlite`, được bỏ qua khỏi Git. Không sửa/xóa DB hiện có để nạp mẫu. Bản demo v2 cũ và dữ liệu localStorage vẫn giữ riêng tại **`/demo-v2`**; tài liệu cũ ở [bản lưu README v2](docs/README_V2_LUU_TRU.md). Các kiểm thử ETL cũ chỉ thuộc bản lưu này.

Zalo OA/SMS, webhook ngân hàng, LLM, HTTPS triển khai thật và backup tự động ngoài máy chưa được cấu hình. Tạo QR không xác nhận đã nhận tiền; sao kê được nhập thủ công và duyệt. Tác tử dùng quy tắc, chỉ tạo nháp/công việc. Lịch hằng tuần cần bật và giữ Node server chạy; lần khởi động sau chạy bù một lượt cho tuần hiện tại. Không có gửi tin thật hoặc tự sửa học phí. Chốt phân chia chỉ là xác nhận phương án, không chuyển tiền.

## Kiểm tra

```powershell
npm test
node scripts/check-render-v3.mjs
node scripts/check-render.mjs
npm run build
```

`npm run build` tạo `dist/`. Chạy `npm start` để phục vụ bản build **cùng backend** tại http://127.0.0.1:3040/. Không dùng hosting static để chạy phần quản trị SQLite.

Kiểm tra hiện tại: 27 kiểm thử nghiệp vụ/API/nháp offline; render 6 phân hệ và 59 biểu mẫu quản trị, cùng 14 màn hình v2. Render trong Node không thay cho kiểm tra hình ảnh/thao tác trình duyệt. Computer Use trên Windows dừng do không xác định chắc chắn URL, nên chưa xác minh trực quan bản này. Mã nguồn bàn giao trên nhánh `version-2`; xem [nhật ký thay đổi](NHAT_KY_THAY_DOI.md). Chưa triển khai production.
