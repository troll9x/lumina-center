> **Cập nhật PDF v3:** tài liệu bên dưới mô tả bản trước. Hướng dẫn hiện hành: [demo PDF v3](../HUONG_DAN_DEMO_PDF_V3.md) và [API PDF v3](API_PDF_V3.md). Quản trị hiện ở `/` hoặc `/quan-tri`; bản demo ETL cũ ở `/demo-v2`.

# Chạy và sử dụng chế độ quản trị máy chủ

Tài liệu này dành cho phần mở rộng 2.1, không thay thế kịch bản demo mẫu 2.0 tại `HUONG_DAN_DEMO.md`.

## 1. Khởi động cục bộ

Cần Node.js **24 trở lên** (đã kiểm tra trên Node 26), không cần cài máy chủ SQLite riêng.

```powershell
cd "C:\Users\admin\Downloads\New folder\Trung_tam_tri_thuc_Viet"
npm.cmd install
npm.cmd run dev
```

Mở **http://127.0.0.1:5174/quan-tri**. Lệnh dev khởi động cả API 3040 và Vite 5174. Nếu cổng đang được ứng dụng khác sử dụng, script sẽ dừng thay vì chọn một cổng làm sai proxy. Ctrl+C dừng hai tiến trình do script tạo.

- `/quan-tri`: dữ liệu thực do người dùng nhập, SQLite, đăng nhập và quyền tại backend.
- `/`: demo học thuật cũ có mẫu/localStorage, có bộ chọn vai trò, không dùng làm giao diện vận hành thật.
- `/dang-ky?co-so=...`: biểu mẫu tiếp nhận công khai, chỉ hoạt động khi chủ sở hữu bật cho cơ sở đó.
- `npm run dev:demo`: chỉ chạy Vite nếu chỉ cần diễn tập bản cũ; API không tự khởi động ở lệnh này.

Không có tài khoản/mật khẩu mặc định. Ở lần đầu, tạo chủ sở hữu, tên cơ sở, địa chỉ và loại hình pháp lý đúng hồ sơ trung tâm. Mật khẩu 12–128 ký tự. DB khởi tạo trống, không tự sao chép 40 học viên mẫu và không đọc localStorage.

## 2. Thiết lập dữ liệu nền theo thứ tự

1. Đăng nhập chủ sở hữu; ở **Tổ chức & hợp tác**, nhập thành viên, vốn, trách nhiệm và phần sở hữu. Góp công phải để sở hữu bằng 0; thỏa thuận hưởng lợi được cấu hình riêng, không suy ra từ sở hữu.
2. Nếu có thay đổi vốn, chọn **Cập nhật vốn và sở hữu**, ghi căn cứ. Phiên bản cũ giữ trong lịch sử. Tổng sở hữu hiện tại không vượt 100%.
3. Lập thỏa thuận phân chia tổng tỷ lệ đúng 100%, có ngày hiệu lực. Có thể ghi quyền hưởng lợi cho thành viên góp công theo thỏa thuận, không tạo cổ phần tự động.
4. Ở **Đào tạo & phòng học**, thêm môn và đơn giá; thêm phòng và sức chứa. Chương trình/thiết bị là danh mục bổ sung, chưa tự ghép một chương trình vào lớp.
5. Ở **Nhân sự & lương**, thêm giáo viên đúng môn, mức lương cơ bản theo buổi; thêm nhân viên và hợp đồng nếu có.
6. Ở **Tài khoản & nhật ký**, tạo tài khoản nhân sự với vai trò phù hợp. Giáo viên phải liên kết hồ sơ giáo viên; học viên/phụ huynh phải liên kết học viên. Không dùng bộ chọn người dùng của bản demo để xác thực.
7. Tạo lớp dự kiến: môn, khối, giáo viên, lịch, số buổi, sĩ số, đơn giá và cách lập học phí. Lớp thu tháng tính theo buổi đã xếp lịch trong từng tháng.

Các biểu mẫu nằm ở hàng nút trên đầu mỗi mục. Bấm nút để mở biểu mẫu, xác nhận rồi xem bảng bên dưới. Dùng ô tìm để lọc danh sách. Khi nhận lỗi, đọc thông báo; lỗi không làm ghi một phần dữ liệu. Nếu mất mạng sau xác nhận, bấm lại cùng biểu mẫu với cùng nội dung để dùng lại khóa chống trùng.

## 3. Tuyển sinh trực tiếp và trực tuyến

**Trực tiếp:** ghi tư vấn; thêm học viên/phụ huynh; nhập kiểm tra đầu vào nếu có; chọn lớp đúng khối. Lớp dự kiến giữ danh sách chờ. Khi đủ số tối thiểu, điều hành bấm **Mở lớp đủ điều kiện**; lịch và học phí được tạo cùng giao dịch.

**Trực tuyến:** chủ sở hữu vào **Tuyển sinh & học viên → Cấu hình đăng ký trực tuyến → Bật**. Bấm **Mở biểu mẫu đăng ký**, lấy đúng URL của cơ sở. Người đăng ký nhập học viên, người giám hộ, số liên hệ, nhu cầu và đồng ý liên hệ. Người tuyển sinh chọn **Tiếp nhận đăng ký trực tuyến**, rồi **Cập nhật tiến trình tư vấn**. Hồ sơ tư vấn có lịch sử phiên bản, không tự biến thành đăng ký lớp đã đóng tiền.

Đường dẫn local chỉ dùng trên máy này. Chưa công bố đường dẫn Internet; mở ra ngoài cần thiết kế triển khai và đánh giá bảo mật riêng.

**Vòng đời:** dùng **Bảo lưu / nghỉ / chuyển lớp** với lý do. Chuyển lớp giữ học phí và phiếu cũ, tạo khoản mới theo lớp đích; giảm/hoàn/chênh lệch cần xử lý riêng qua tài chính. Bảo lưu không tự hoàn tiền. Đăng ký sau khi thôi/chuyển dùng **Xếp lớp / đăng ký tiếp**; đăng ký đang học/bảo lưu không được tạo trùng.

## 4. Một buổi học thật

Đăng xuất chủ sở hữu, đăng nhập tài khoản giáo viên đã liên kết. Chọn **Đào tạo & phòng học → Check-in buổi dạy hôm nay**, sau đó **Lưu chuyên cần và điểm** cho đúng buổi. Chế độ máy chủ không cho giả lập ngày. Nếu chưa đến ngày học, xem lịch thay vì cố check-in trước.

Đổi ngày/học bù hoặc giao dạy thay do điều hành thực hiện trước khi buổi có check-in. Kiểm tra trùng giáo viên; xếp phòng kiểm tra sức chứa và trùng khung giờ. Không tự thay đổi thời lượng một buổi đã ghi lương.

## 5. Học phí, thu nhiều lần, QR và điều chỉnh

1. **Học phí & thanh toán** hiển thị khoản phải thu, kỳ, số đã giảm và còn nợ. Khoản khóa = số buổi × đơn giá; khoản tháng = số buổi có lịch trong tháng × đơn giá. Lập tháng tiếp theo bằng nút riêng; cùng đăng ký/kỳ không bị lập hai lần.
2. Muốn tạo QR, chủ sở hữu/giám đốc lưu **Cấu hình tài khoản nhận tiền** bằng BIN, tài khoản và tên đúng thực tế. Chọn khoản, bấm **Tạo QR qua VietQR.io**. Ảnh chỉ được tải sau thao tác này, gửi tài khoản/số tiền/mã khoản đến dịch vụ ảnh.
3. Kiểm tra chứng từ thực nhận. Chọn **Ghi nhận tiền thực thu**, nhập số tiền không vượt còn nợ, chọn tiền mặt/chuyển khoản. Với chuyển khoản, nhập mã giao dịch ngân hàng đã đối chiếu; mã trùng tại cơ sở bị chặn.
4. Mỗi lần đóng tạo phiếu riêng. Tạo QR không cập nhật đã thu. Chọn phiếu và **In biên nhận** khi cần.
5. Điều chỉnh/hoàn: nhân sự được cấp quyền tạo **Đề nghị điều chỉnh / hoàn tiền** có lý do. Hoàn phải chọn phiếu gốc; đây là hoàn khoản đã thu và mở lại công nợ, chưa tự hủy nghĩa vụ học phí.
6. Chủ sở hữu/giám đốc **khác người tạo** đăng nhập để duyệt hoặc từ chối. Không hoàn quá số còn có thể hoàn của phiếu; không giảm phải thu xuống dưới số thu thuần hoặc doanh thu đã ghi nhận. Phiếu gốc được giữ.

Muốn vừa hoàn vừa miễn khoản học phí khi thôi học, cần lập từng điều chỉnh theo đúng thứ tự và chứng từ. Chưa có ví trả trước, tiền thừa tự phân bổ hay cổng thanh toán. Không nhập khoản chuyển thừa thành phiếu thu vượt công nợ; đối chiếu thủ công ngoài hệ thống cho đến khi có module tín dụng học viên.

## 6. Nhân sự và lương

- Không có hợp đồng khác: lương theo mức mỗi buổi của giáo viên, chốt khi check-in.
- Hợp đồng theo buổi còn hiệu lực: dùng mức hợp đồng.
- Hợp đồng theo giờ: thời lượng trong khung giờ lớp × mức giờ, làm tròn đến đồng, chốt vào check-in.
- Hợp đồng cố định tháng: check-in không phát sinh thêm tiền buổi; chọn **Lập lương cố định theo hợp đồng**, nhập kỳ, phụ cấp/thưởng, khấu trừ và căn cứ. Mức cố định phân bổ theo ngày lịch có hiệu lực trong tháng.

Lương theo buổi/giờ dùng **Lập bảng lương**. Chủ sở hữu/giám đốc duyệt, hệ thống tạo chi phí. Trả lương chọn nguồn tiền mặt hoặc chuyển khoản; không tạo chi phí lần thứ hai. Một nhân sự/tháng không lập đồng thời hai kiểu bảng lương. Chưa tự tính thuế, bảo hiểm hay các chế độ theo pháp luật lao động.

## 7. Báo cáo và quỹ

Chọn tháng, quý hoặc năm ở Tổng quan/Tài chính:

- **Phải thu phát sinh:** hóa đơn tạo trong kỳ; không coi là đã có tiền.
- **Thực thu thuần:** phiếu thu trừ hoàn tiền trong kỳ.
- **Doanh thu ghi nhận:** các bút ghi nhận dịch vụ đã hoàn thành do người có quyền nhập và chịu trách nhiệm.
- **Chi phí:** chi vận hành và lương đã duyệt.
- **Lợi nhuận ghi nhận:** doanh thu ghi nhận trừ chi phí.
- **Dòng tiền:** thực thu thuần trừ khoản chi đã trả; bảng lương chỉ duyệt chưa trả chưa làm ra dòng tiền.
- **Công nợ:** số dư chưa thu của toàn bộ khoản hiện tại, không phải công nợ lịch sử tại ngày cuối kỳ.

Lãi/lỗ theo lớp trong bảng vẫn dựa trên thực thu, được ghi nhãn riêng. **Ghi nhận doanh thu dịch vụ** cần căn cứ và không vượt học phí hiện hành. Chốt phân chia dùng lợi nhuận ghi nhận, dự phòng và thỏa thuận có hiệu lực tại ngày chốt; chỉ chốt một lần/tháng, chưa thực hiện trả tiền phân chia.

Quỹ tiền mặt mở đầu bằng 0, tính thu tiền mặt trừ hoàn/chi tiền mặt. Kiểm kê lưu số thực tế và chênh lệch, không tự điều chỉnh số sổ cho khớp. Chưa có số dư ngân hàng được xác thực từ nhà cung cấp hay tổng hợp liên cơ sở thành báo cáo hợp nhất.

## 8. ETL, chăm sóc và thông báo

Chạy ETL rồi xem rủi ro/chạy tác tử. Đây là quy tắc sử dụng dữ liệu thực do người dùng nhập, không phải LLM. Không có đủ dữ liệu thì không tạo kết quả mẫu thay thế.

Sửa và duyệt nháp sẽ đưa thông báo vào **Hàng đợi thông báo**, trạng thái **Chưa cấu hình kênh gửi**. Không khẳng định đã gửi đến Zalo/email/SMS. Báo vắng và xác nhận thu cũng vào hàng đợi. Chưa có tác vụ tự chạy hằng tuần hoặc adapter gửi tin.

## 9. Backup và phục hồi

Chủ sở hữu chọn **Tài khoản & nhật ký → Sao lưu cơ sở dữ liệu** để tải SQLite snapshot. Bản sao chứa dữ liệu toàn hệ thống và hash mật khẩu; lưu trong nơi giới hạn quyền. Không đưa DB vào GitHub. Sao lưu nhất quán dùng SQLite backup API, không sao chép riêng file DB đang có WAL hoạt động.

Phục hồi **offline sang tệp mới**, không ghi đè DB cũ:

```powershell
# Dừng ứng dụng trước, thay hai đường dẫn bằng vị trí thực tế của bạn.
node scripts/restore-db.mjs "C:\duong-dan\ban-sao.sqlite" "C:\duong-dan\db-phuc-hoi-moi.sqlite"
$env:TTV_DATABASE = "C:\duong-dan\db-phuc-hoi-moi.sqlite"
npm.cmd run dev
```

Script kiểm tra integrity/FK, từ chối đích đã tồn tại, thu hồi các phiên cũ trong bản phục hồi. Mật khẩu vẫn là mật khẩu tại thời điểm sao lưu. Chưa có phục hồi từ localStorage sang DB, lịch backup tự động hoặc cơ chế tự lấy lại mật khẩu khi mất tài khoản chủ sở hữu.

## 10. Chạy bản build và cấu hình

```powershell
npm.cmd run build
npm.cmd start
```

Mở **http://127.0.0.1:3040/quan-tri**. Có thể dùng `TTV_PORT` cho cổng của `npm start`, `TTV_DATABASE` cho DB khác. Dev proxy cố định 3040, không đổi cổng API trong dev nếu chưa cập nhật proxy và allowlist. `TTV_SECURE_COOKIE=1` chỉ dùng sau khi hạ tầng HTTPS thực sự được thiết lập; không tự bật cho HTTP local.

Không có thay đổi production trong đợt nâng cấp. Trước dùng dữ liệu thật cần hoàn thiện đánh giá bảo mật, pháp lý bảo vệ dữ liệu cá nhân, chính sách lưu/xóa, quản trị backup và kiểm thử tải.
