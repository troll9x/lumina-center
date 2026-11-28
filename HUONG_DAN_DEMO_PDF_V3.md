> **Bản 3.1 có demo chuẩn bị sẵn:** chạy `npm run demo`, mở http://127.0.0.1:5176/ và làm theo [DEMO_NHANH.md](DEMO_NHANH.md). Các bước thiết lập thủ công bên dưới chỉ cần khi chạy quản trị bình thường bằng `npm run dev`. Trong chế độ demo, QR là mã minh họa tạo cục bộ; chức năng nâng cao mở bằng nút Xem tất cả chức năng.

# Kịch bản thuyết trình và demo — Trung tâm Tri Thức Việt, PDF v3

Dùng cho bản quản trị tại `/` hoặc `/quan-tri`, theo vòng vận hành 6 bước ở slide 19. Thời lượng gợi ý 15–20 phút. Dữ liệu minh họa đều giả lập. Không dùng kịch bản ETL của bản `/demo-v2` cho bản này.

## 1. Chuẩn bị trước buổi trình bày

Chạy trong thư mục `Trung_tam_tri_thuc_Viet`:

```powershell
npm install
npm run dev
```

Mở http://127.0.0.1:5174/. Nếu chưa có hệ thống, tạo người đứng tên bằng email/mật khẩu do bạn tự chọn và đặt tên cơ sở **Trung tâm Tri Thức Việt**. Nếu đã có hệ thống, đăng nhập tài khoản chủ sở hữu. Chọn **Quản trị hệ thống → Tạo cơ sở** để có một cơ sở demo trống nếu cơ sở đang dùng đã có dữ liệu.

Trong cơ sở trống, bấm **Nạp mẫu thuyết trình PDF v3**, nhập mật khẩu 12–128 ký tự cho các tài khoản mẫu và xác nhận. Không có mật khẩu công khai cố định. Nút này từ chối khi đã có học viên, giao dịch hoặc hồ sơ nghiệp vụ; không xóa dữ liệu để nạp lại.

| Vai trò demo | Tài khoản | Mật khẩu |
| --- | --- | --- |
| Người đứng tên, đại diện Anh Minh | Email bạn tạo lúc thiết lập | Mật khẩu bạn chọn lúc thiết lập |
| Thành viên Chị Lan | `lan.pdf@demo.invalid` | Mật khẩu chọn khi nạp mẫu |
| Thành viên Anh Tuấn | `tuan.pdf@demo.invalid` | Mật khẩu chọn khi nạp mẫu |
| Giáo viên Cô Hà, mã GV-1 | `ha.pdf@demo.invalid` | Mật khẩu chọn khi nạp mẫu |

Mẫu có 100 học viên, 7 giáo viên, 14 lớp, 3 người tham gia. Anh Minh góp 60 triệu, Chị Lan 40 triệu, Anh Tuấn góp công quy đổi minh họa 25 triệu. Tỷ lệ sở hữu mẫu là 60/40/0; quyền lợi theo thỏa thuận là 50/30/20. Hai tỷ lệ này được lưu riêng. Anh Tuấn đồng thời liên kết hồ sơ giáo viên GV-2; tài khoản thành viên của Tuấn vẫn mang vai trò điều hành. Muốn check-in phải dùng tài khoản mang vai trò giáo viên.

Chỉ nạp mẫu một lần trước buổi demo. Tập trước trên một DB riêng bằng biến `TTV_DATABASE`, không reset DB đang dùng. Tài khoản email mẫu là duy nhất trong DB; muốn nạp lại bộ mẫu trên DB đã có các email đó, dùng một DB demo mới.

## 2. Lời mở đầu — 1 phút

> “Trung tâm có ba người cùng góp vốn hoặc công để vận hành. Phần mềm giải quyết đồng thời việc học, việc thu chi và quan hệ phân chia giữa các thành viên. Năm phân hệ dùng chung một cơ sở dữ liệu; đăng ký lớp chỉ nhập một lần, danh sách lớp và khoản học phí tự cập nhật. Quản trị hệ thống là nhóm chức năng riêng.”

Chỉ vào 5 mục nghiệp vụ trên menu và mục Quản trị hệ thống. Mở **Báo cáo và chăm sóc**, cho thấy báo cáo hiện tại và nhãn dữ liệu giả lập. Giải thích mọi thao tác demo được lưu thật vào SQLite cục bộ nhưng không phát sinh chuyển tiền hoặc gửi tin ra ngoài.

## 3. Bước 1 — Ghi phần góp và giáo viên — 2 phút

Đăng nhập người đứng tên. Mở **Góp vốn và phân chia**:

1. Chỉ bảng thành viên, lịch sử thỏa thuận và nhật ký góp vốn/công. Giải thích số vốn và tỷ lệ hưởng lợi không bị đồng nhất.
2. Bấm **Ghi một lần góp vốn / góp công**. Chọn Anh Tuấn, hình thức góp công, giá trị minh họa `1000000`, tỷ lệ quyền lợi thỏa thuận `20`, ngày hôm nay, căn cứ “Bổ sung công vận hành theo biên bản demo”. Lưu.
3. Chỉ dòng mới trong nhật ký: người tham gia, giá trị, ngày, điều kiện. Việc ghi thêm này **không tự thay tỷ lệ sở hữu hay thỏa thuận phân chia đang hiệu lực**.
4. Sang **Giáo viên và lương**, chỉ hồ sơ 7 giáo viên và đơn giá. Có thể thêm một giáo viên mới nếu muốn, nhưng không cần cho các bước sau.

> “Quy đổi công là thỏa thuận có căn cứ do con người nhập. Hệ thống giữ lịch sử, không tự coi góp công là có cổ phần. Thành viên có thể đồng thời dạy học; lương giảng dạy và phần chia lợi nhuận là hai dòng nghiệp vụ khác nhau.”

## 4. Bước 2 — Xếp lớp và tự tạo học phí — 3 phút

Mở **Học viên và lớp học**. Trong dữ liệu mẫu, lớp **Toán 9 khóa mới**, mã **LOP-08**, đang dự kiến với 2 người chờ.

1. Bấm **Mở lớp đủ điều kiện**, chọn LOP-08 rồi xác nhận. Kết quả cần chỉ ra: bị từ chối vì cần ít nhất 3 học viên để bù lương mỗi buổi (`ceil(300000 / 120000)`). Đây là ngưỡng bù lương, chưa phải phân tích hòa vốn toàn bộ trung tâm.
2. Bấm **Thêm học viên và xếp lớp**: tên “Nguyễn Demo Việt”, khối 9, ngày sinh phù hợp, phụ huynh và số điện thoại giả 10 chữ số; chọn LOP-08. Lưu.
3. Chỉ bảng lịch sử đăng ký: học viên mới đang chờ lớp, chưa có khoản thu của lớp dự kiến.
4. Bấm **Mở lớp đủ điều kiện** lần nữa. Lần này lớp mở được, hệ thống sinh 16 buổi và khoản phải thu cho cả 3 người chờ.
5. Sang **Tài chính → Khoản phải thu và công nợ**, tìm “Nguyễn Demo Việt”. Chỉ số buổi, học phí và hạn đóng. Không nhập lại danh sách lớp hoặc học phí.
6. Quay lại **Đồng ý của phụ huynh và kênh liên hệ**: chọn học viên mới, ghi người giám hộ, mục đích liên hệ, đồng ý và chọn SMS hoặc phiếu giấy.

> “Xếp lớp làm dữ liệu chảy sang đào tạo và tài chính trong cùng một giao dịch. Nếu một phần không hợp lệ, cả thao tác bị hủy; không tạo khoản thu mồ côi.”

## 5. Bước 3 — Check-in và điểm danh — 2 phút

Đăng xuất, đăng nhập `ha.pdf@demo.invalid`. Mở **Học viên và lớp học**:

1. Chỉ các lớp/buổi được phân công cho Cô Hà, không phải toàn bộ trung tâm.
2. Bấm **Check-in buổi dạy hôm nay** và chọn buổi chưa check-in của lớp LOP-08 vừa mở hoặc lớp Toán mở rộng. Trong **cơ sở có nhãn demo**, giao diện cho phép giả lập buổi khác ngày. Check-in được ghi ngày hôm nay, có dấu giả lập. Cơ sở thường bị API chặn nếu gửi `simulate:true`.
3. Bấm **Lưu chuyên cần và điểm**, chọn đúng buổi đã check-in. Cho một học viên Vắng, các em khác Có mặt, nhập một vài điểm 7–8. Lưu.
4. Chỉ bảng check-in trong **Giáo viên và lương**: chỉ có một lượt tính công. Bấm lại không nhân đôi.

Đăng nhập lại người đứng tên, mở **Báo cáo và chăm sóc → Hàng đợi thông báo**, chỉ thông báo vắng học vừa sinh. Nếu chưa có đồng ý, trạng thái là “Chờ đồng ý liên hệ”; nếu đã đồng ý, là “Chưa cấu hình kênh gửi”.

> “Vắng học tự tạo thông báo theo kênh đã ghi nhận. Bản demo chưa nối Zalo OA/SMS, vì vậy không nói phụ huynh đã nhận tin thật. Điểm danh và check-in độc lập: điểm danh học viên không tự sinh thêm lương giáo viên.”

## 6. Bước 4 — Thu học phí và đối soát — 3 phút

Đăng nhập người đứng tên hoặc kế toán có quyền thu. Mở **Tài chính**.

### Tiền mặt

1. Bấm **Ghi nhận tiền thực thu**, chọn một khoản còn nợ, thu `100000`, hình thức Tiền mặt. Lưu.
2. Chỉ công nợ giảm đúng 100.000đ và phiếu thu mới có ngày, người ghi nhận, mã khoản phải thu. Thử thu vượt công nợ để thấy API từ chối.
3. Chọn phiếu trong **QR và biên nhận → Phiếu thu cần in**, bấm **In biên nhận**. Đây là biên nhận, không thay hóa đơn điện tử.
4. Bấm **Kiểm kê quỹ**, nhập số đếm thực tế và ghi chú. Chỉ số sổ, số đếm và chênh lệch được lưu.

### QR và sao kê

1. Trong **QR và biên nhận**, chọn khoản thu còn nợ khác. Chép **Mã đối soát** hiện ra, dạng `TTV...`.
2. QR chỉ có sau khi cấu hình tài khoản nhận tiền. Nếu dùng QR, chỉ dùng tài khoản được phép trình diễn; bấm tạo QR sẽ gửi số tài khoản, số tiền và mã khoản thu đến VietQR.io, không gửi tên học viên. Không quét thanh toán thật trong demo.
3. Ở **Đối soát sao kê chuyển khoản**, nhập CSV mẫu dưới đây, thay `TTV...` bằng đúng mã vừa chép và ngày bằng ngày demo. Mỗi mã ngân hàng phải duy nhất.

```csv
reference,date,amount,description
DEMO-BANK-001,2026-11-27,50000,TTV...
```

4. Bấm **Nhập và khớp sao kê**. Chỉ trạng thái đã khớp khoản thu, **chưa có phiếu thu, chưa giảm nợ**.
5. Bấm **Duyệt ghi thu**. Lúc này mới lập phiếu và giảm nợ. Thử nhập lại nguyên dòng: không nhân đôi. Dòng sai mã hoặc vượt nợ nằm ở trạng thái chưa khớp, cần kiểm tra thủ công, không tự ghi thu.
6. Bấm **Ghi nhận khoản chi**, lưu chi mua vật tư minh họa. Trong **Chứng từ khoản chi**, chọn khoản này và một ảnh PNG/JPEG/WebP dưới 3 MiB. Lưu rồi mở ảnh để kiểm tra. Chứng từ được bảo vệ bởi phiên đăng nhập và quyền tài chính.

> “QR là chỉ dẫn chuyển tiền, không phải bằng chứng đã nhận tiền. Demo dùng sao kê nhập tay; tích hợp nhận giao dịch tự động từ ngân hàng là bước triển khai sau.”

## 7. Bước 5 — Lương, lãi lỗ và chia lợi nhuận — 4 phút

Vào **Giáo viên và lương**:

1. Bấm **Lập bảng lương**, chọn Cô Hà và tháng hiện tại. Hệ thống chỉ lấy check-in chưa lập lương.
2. Duyệt bảng lương. Chỉ khoản chi lương mới trong **Tài chính**. Đánh dấu trả lương chỉ đổi tình trạng thanh toán của khoản chi đó, không tạo khoản chi thứ hai.
3. Chỉ KPI **Lợi nhuận quản trị = thực thu thuần − chi phí**, gồm lương đã duyệt; hoàn tiền giảm thực thu. Không lấy học phí phải thu hoặc doanh thu dịch vụ ghi nhận để chia. Góp vốn/công không bị tính là thu học phí.

Vào **Góp vốn và phân chia**:

1. Bấm **Lập kỳ chia lợi nhuận**, chọn tháng hiện tại. Chỉ thu, chi, lợi nhuận, dự phòng 10%, phần chia 50/30/20 và phần lẻ giữ lại.
2. Thử **Người đứng tên chốt kỳ chia** ngay: bị chặn vì thiếu xác nhận.
3. Người đứng tên bấm **Xác nhận phần chia của tôi**, nhập ý kiến.
4. Đăng xuất, đăng nhập Chị Lan, xác nhận phần của mình. Làm tương tự với Anh Tuấn. Không ai được xác nhận thay người khác; thành viên điều hành không được bấm chốt cuối thay người đứng tên.
5. Đăng nhập người đứng tên, bấm **Người đứng tên chốt kỳ chia**. Chỉ trạng thái hoàn tất. Đây là xác nhận phương án, không thực hiện chuyển tiền.
6. Nếu thu chi đổi trước khi chốt, hệ thống yêu cầu **Lập lại kỳ chia sau đối chiếu / mở sổ**. Lần tính mới cần tất cả xác nhận lại; các lần tính và xác nhận cũ còn trong lịch sử.
7. Sang **Quản trị hệ thống → Khóa sổ cuối kỳ**. Chọn tháng, ghi lý do và khóa. Thử ghi khoản chi cùng kỳ: bị chặn.
8. Tạo **Đề nghị sửa sau khóa sổ**, rồi người đứng tên **Duyệt mở sổ**. Nếu kỳ đã chốt cần tính lại sau sửa, dùng chức năng lập lại kỳ chia, lấy đủ xác nhận và chốt lại trước khi khóa tiếp.

> “Minh bạch không chỉ là có công thức. Thành viên phải thấy phần của mình và tự xác nhận; người đứng tên chốt cuối, sửa sau khóa phải có duyệt và để lại lịch sử.”

## 8. Bước 6 — Báo cáo và duyệt chăm sóc — 2 phút

Mở **Báo cáo và chăm sóc**:

1. Đổi kỳ tháng/quý/năm, chỉ thu chi/lãi lỗ/công nợ. Báo cáo đọc cơ sở dữ liệu chung; không có nút Chạy ETL.
2. Chỉ sĩ số, chuyên cần, rủi ro và gợi ý mở lớp theo người chờ. Đây là gợi ý, không tự mở lớp.
3. Bấm **Tạo đề xuất chăm sóc theo quy tắc**. Với học viên sắp hết khóa: còn nợ thì xử lý học phí trước; vắng nhiều/điểm giảm thì tạo việc gọi hỏi thăm; đủ dữ liệu học tốt thì tạo lời mời học tiếp hoặc chờ lớp mới.
4. Chọn bản nháp, **Sửa bản nháp** nếu cần, rồi **Duyệt đưa vào hàng đợi thông báo**. Không bấm duyệt thì chưa có thông báo được phê duyệt. Duyệt không có nghĩa đã gửi qua nhà cung cấp.
5. **Lịch tác tử hằng tuần** cho phép bật chạy tự động. Khi Node server đang chạy, mỗi tuần theo múi giờ Việt Nam có tối đa một lượt cho cơ sở. Khởi động lại không nhân đôi lượt tuần đó. Chỉ chạy bù tuần hiện tại, không chạy lại toàn bộ các tuần bỏ lỡ. Có thể chạy tay ngay khi thuyết trình.
6. Với kênh giấy, chọn **In thông báo cho phụ huynh**. Nội dung do người dùng kiểm tra trước khi in.

> “Tác tử hỗ trợ quyết định và soạn nháp. Bản demo dùng quy tắc, chưa gọi mô hình ngôn ngữ. Nó không tự gửi tin, không tự đổi học phí và không quyết định thay con người.”

## 9. Tình huống bổ sung — mạng chập chờn

Chỉ thử trong cơ sở demo đang mở, bằng cách ngắt kết nối API cục bộ. Ghi thu Tiền mặt hoặc lưu điểm danh. Khi fetch báo lỗi kết nối, ứng dụng lưu **nháp trên máy này** và hiện rõ “chưa ghi sổ”. Không có phiếu thu máy chủ, không giảm công nợ lúc đó.

Khôi phục máy chủ, giữ đúng tài khoản/cơ sở, bấm **Đồng bộ nháp**. Mỗi nháp giữ nguyên khóa chống trùng. Nếu server nhận rồi nhưng phản hồi bị mất, gửi lại cùng khóa không tạo giao dịch thứ hai. Nếu kỳ đã khóa, nợ đã thay đổi hoặc quyền bị thu hồi, nháp giữ lại và hiển thị lỗi; không tự ép ghi. Chỉ bỏ nháp sau khi người thao tác đã đối chiếu thực tế.

Giới hạn: trang cần được tải trước; chưa có PWA mở mới khi hoàn toàn mất mạng. LocalStorage có thể bị trình duyệt dọn; không dùng nháp làm bản sao sổ kế toán.

## 10. Kết thúc và xử lý nhanh

> “Một vòng vận hành đi từ phần góp, mở lớp, giảng dạy, thu tiền đến trả lương, chia lợi nhuận và chăm sóc. Dữ liệu dùng chung giúp giảm nhập lặp; kiểm tra quyền, chống ghi trùng, xác nhận và khóa kỳ giúp hạn chế sai lệch.”

| Tình huống | Xử lý |
| --- | --- |
| Cổng 3040 hoặc 5174 bận | Dừng phiên dev cũ rồi chạy lại; không mở nhiều API trên cùng DB để demo |
| Nạp mẫu bị từ chối | Cơ sở phải trống và email mẫu chưa tồn tại trong DB; dùng DB demo riêng, không xóa dữ liệu đang dùng |
| Check-in không có buổi | Đúng tài khoản `ha.pdf@demo.invalid`, đúng cơ sở; chọn buổi chưa check-in của GV-1 |
| Không lập được lương | Chọn đúng giáo viên/tháng có check-in chưa lập bảng |
| Không chốt được kỳ chia | Đủ 3 tài khoản xác nhận đúng lần tính hiện tại; không đổi thu chi giữa lúc xác nhận |
| Sao kê không khớp | Kiểm tra đúng mã TTV, ngày, số tiền không vượt nợ, không có thêm chữ/số dính liền mã |
| Thông báo chưa gửi | Đó là trạng thái đúng khi chưa có đồng ý hoặc chưa nối nhà cung cấp |

Bản này đã được kiểm thử nghiệp vụ/API và render React trong Node. Chưa xác minh thao tác/bố cục trực tiếp vì công cụ Windows không xác định chắc chắn URL trình duyệt. Nên tự chạy trọn một vòng trước buổi trình bày.
