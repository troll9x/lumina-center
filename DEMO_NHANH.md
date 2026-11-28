# HƯỚNG DẪN DEMO HOÀN CHỈNH
**Trung tâm Tri Thức Việt — phiên bản 3.1**

**Dành cho:** nhóm thuyết trình và người trực tiếp thao tác ứng dụng.\
**Thời lượng:** 18–22 phút cho luồng chính; thêm 5 phút nếu trình diễn các tình huống kiểm soát.\
**Cách dùng:** làm lần lượt từ bước 1 đến bước 6. Mỗi bước có tài khoản, thao tác, kết quả cần chỉ ra và lời thuyết trình mẫu.

Tài liệu này dùng cho **bộ demo có dữ liệu chuẩn bị sẵn**, chạy bằng `npm run demo` hoặc `npm run demo:fresh`. Số tiền là dữ liệu giả lập; không chuyển tiền hoặc gửi tin tới phụ huynh thật.

## 1. Mục tiêu của buổi demo

Sau buổi trình bày, người xem cần thấy được ba ý:

1. **Nhập một lần, dùng chung dữ liệu:** ghi danh làm cập nhật danh sách lớp và học phí; check-in là căn cứ tính lương; duyệt lương làm phát sinh chi phí.
2. **Quản lý được tiền và quyền lợi:** biết ai còn nợ, khoản nào đã thu, chi phí nào đã ghi; phần chia có tỷ lệ, từng thành viên xác nhận và người đứng tên chốt cuối.
3. **AI hỗ trợ có kiểm soát:** từ chuyên cần, điểm và công nợ, hệ thống tạo đề xuất hoặc công việc; con người đọc, sửa và duyệt.

Luồng trình diễn:

**Phần góp → Mở lớp, xếp học viên → Check-in, điểm danh → Thu học phí → Lương, phân chia → Báo cáo, chăm sóc.**

## 2. Chuẩn bị trước khi trình bày

### 2.1. Mở đúng thư mục và chạy ứng dụng

Trong VS Code, mở terminal tại thư mục `Trung_tam_tri_thuc_Viet`. Cần Node.js 24 trở lên.

Nếu đây là lần đầu cài trên máy:

```powershell
npm install
```

Để mở lại bộ demo đang dùng:

```powershell
npm run demo
```

Mở trình duyệt tại **http://127.0.0.1:5176/**. Giữ terminal chạy trong suốt buổi trình bày.

- Giao diện demo: cổng **5176**.
- API demo: cổng **3042**.
- `npm run dev` mở chế độ quản trị bình thường ở cổng 5174; chế độ này không tự cung cấp bộ tài khoản và dữ liệu demo sẵn.

### 2.2. Chuẩn bị một bộ sạch trước buổi chính thức

Nếu đã tập thử, dừng terminal demo bằng **Ctrl+C**, sau đó chạy:

```powershell
npm run demo:fresh
```

Lệnh này tạo một DB demo mới theo ngày chạy, giữ nguyên các DB cũ. Những lần chạy `npm run demo` sau sẽ tiếp tục dùng bộ mới nhất đã chọn. Không cần xóa dữ liệu thủ công.

**Nên tạo bộ sạch ngay trước buổi trình bày**, vì lịch học, buổi demo và kỳ báo cáo được tạo theo ngày chuẩn bị mẫu. Sau khi tạo bộ sạch, chỉ kiểm tra đăng nhập và xem dữ liệu; để các thao tác ghi danh, điểm danh, thu tiền và chia lợi nhuận thực hiện trực tiếp khi thuyết trình.

Thông tin đường dẫn DB hiện hành và tài khoản được lưu trong `data/THONG_TIN_DEMO.txt`; đường dẫn bộ đang dùng nằm trong `data/demo-active.json`. Dữ liệu demo tách khỏi DB quản trị bình thường `data/tri-thuc-viet.sqlite`.

### 2.3. Kiểm tra nhanh trước khi bắt đầu

- Trang có khối **DEMO ĐÃ CÓ SẴN DỮ LIỆU** hoặc thanh **Đổi vai trò demo**.
- Chọn được **Anh Minh · người đứng tên → Vào vai trò này**.
- Bộ mới có **100 học viên, 7 giáo viên, 14 lớp** và 3 thành viên.
- **LOP-08** còn ở trạng thái dự kiến với 2 người chờ.
- Buổi **DEMO-BUOI-HOM-NAY** chưa được check-in.
- Dòng sao kê **DEMO-CK-001** chưa có phiếu thu, còn nút **Duyệt ghi thu**.
- Kỳ hiện tại chưa bị khóa sổ và chưa có phương án chia lợi nhuận đã chốt.

Nếu dữ liệu không còn ở trạng thái ban đầu, dùng lại bước 2.2 để tạo bộ mới trước khi trình bày.

## 3. Tài khoản và cách đổi vai trò

### 3.1. Đăng nhập nhanh

Ở đầu trang, chọn người trong **Đổi vai trò demo**, rồi bấm **Vào vai trò này**. Không cần gõ lại email/mật khẩu. Đợi tên người dùng ở thanh trên đổi xong rồi mới thao tác tiếp.

Việc đổi vai trò vẫn đăng nhập qua API và chịu kiểm tra quyền tại backend. Ví dụ: giáo viên được điểm danh, kế toán được thu tiền, người đứng tên chốt kỳ chia.

| Vai trò | Tài khoản thủ công | Phần nên trình diễn |
| --- | --- | --- |
| Anh Minh · người đứng tên | `minh.demo@demo.invalid` | Phần góp, mở lớp, duyệt lương, chốt phân chia, duyệt chăm sóc |
| Cô Hà · giáo viên | `ha.pdf@demo.invalid` | Check-in, điểm danh, điểm số, xem lương trong phạm vi |
| Kế toán Lan Anh | `ketoan.demo@demo.invalid` | Thu học phí, đối soát, ghi chi, kiểm kê quỹ |
| Chị Lan · thành viên | `lan.pdf@demo.invalid` | Xác nhận phần chia của mình |
| Anh Tuấn · thành viên | `tuan.pdf@demo.invalid` | Xác nhận phần chia của mình |
| Tư vấn Mai | `tuvan.demo@demo.invalid` | Tư vấn và hồ sơ tuyển sinh |
| Phụ huynh Minh An | `phuhuynh.demo@demo.invalid` | Xem thông tin liên quan học viên HV-001 |
| Học viên Minh An | `hocvien.demo@demo.invalid` | Xem thông tin của học viên HV-001 |

Mật khẩu chung của **bộ demo riêng**: `DemoTTV!2026#`.

**Chị Lan thành viên và kế toán Lan Anh là hai tài khoản khác nhau.** Khi xác nhận phân chia, chọn Chị Lan; khi thu học phí, chọn Kế toán Lan Anh.

### 3.2. Hiểu cách bố trí màn hình

- **Menu trái:** 5 phân hệ nghiệp vụ và Quản trị hệ thống.
- **Dải 6 bước:** hướng dẫn người thuyết trình và mở phân hệ tương ứng; bấm bước không tự ghi dữ liệu hoặc hoàn tất nghiệp vụ.
- **Thao tác chính:** các nút thường dùng trong luồng demo.
- **Xem tất cả chức năng:** mở các thao tác nâng cao và bảng phụ khi cần.
- **Tìm trong danh sách:** tìm theo tên, mã hoặc nội dung. Xóa từ khóa sau khi đối chiếu để tránh tưởng dữ liệu bị thiếu ở phần khác.
- **← Trước / Sau →:** các bảng dài hiển thị 25 dòng mỗi trang; tổng số dòng vẫn được ghi bên dưới.
- **Cập nhật:** nạp lại dữ liệu sau thao tác nếu cần.

Các biểu mẫu demo có thể đã điền sẵn ví dụ. Người thao tác vẫn phải kiểm tra và bấm **Xác nhận** để ghi dữ liệu.

## 4. Lời mở đầu — khoảng 1 phút

**Màn hình:** đăng nhập Anh Minh, mở phần Góp vốn và phân chia.

**Lời dẫn gợi ý:**

> “Nhóm em xây dựng hệ thống thông tin quản lý Trung tâm Tri Thức Việt. Trung tâm có những người cùng góp vốn hoặc công để vận hành, bên cạnh giáo viên, học viên và phụ huynh. Vì vậy hệ thống quản lý cả hoạt động dạy học, thu chi và quyền lợi giữa các thành viên. Năm phân hệ dùng chung cơ sở dữ liệu, giúp các bộ phận không phải nhập lại cùng một thông tin.”

Chỉ nhanh 5 mục nghiệp vụ trên menu, sau đó bắt đầu bước 1. Không cần mở lần lượt tất cả chức năng ở phần giới thiệu.

## 5. Bước 1 — Phần góp và tỷ lệ phân chia — 2 phút

**Vai trò:** Anh Minh.\
**Đi đến:** dải bước **1. Phần góp**.

### Thao tác

1. Chỉ bảng **Thành viên và phần sở hữu**, nhận diện Anh Minh, Chị Lan và Anh Tuấn.
2. Chỉ bảng **Nhật ký góp vốn / góp công** và **Lịch sử thỏa thuận**.
3. Đối chiếu các giá trị mẫu:

| Thành viên | Phần góp ban đầu | Sở hữu mẫu | Hưởng lợi theo thỏa thuận |
| --- | --- | --- | --- |
| Anh Minh | Vốn 60.000.000đ | 60% | 50% |
| Chị Lan | Vốn 40.000.000đ | 40% | 30% |
| Anh Tuấn | Công quy đổi 25.000.000đ | 0% | 20% |

4. Nếu muốn thể hiện thao tác ghi mới, bấm **Ghi một lần góp vốn / góp công**. Chọn **Anh Minh**, hình thức Góp vốn, số tiền `1000000`, tỷ lệ quyền lợi thỏa thuận `50`, ngày hôm nay và nội dung “Bổ sung phần góp theo biên bản demo”. Kiểm tra các ô điền sẵn rồi xác nhận.
5. Chỉ dòng mới trong nhật ký. Không sửa thỏa thuận chia trong buổi demo chính.

### Kết quả cần chỉ ra

Ghi thêm phần góp lưu một dòng có căn cứ và thời điểm. Thao tác này **không tự thay số vốn sở hữu trong hồ sơ hoặc thỏa thuận phân chia đang hiệu lực**. Muốn thay các nội dung đó phải thực hiện nghiệp vụ tương ứng.

### Lời thuyết trình

> “Hệ thống tách giá trị phần góp, quyền sở hữu và tỷ lệ hưởng lợi. Góp công không tự động tạo quyền sở hữu. Giá trị và quyền lợi là thỏa thuận giữa các bên; phần mềm ghi nhận lịch sử và tính toán theo thỏa thuận đã lưu.”

**Chuyển bước:** “Sau khi xác định ai tham gia vận hành, em chuyển sang quá trình mở lớp và tiếp nhận học viên.”

## 6. Bước 2 — Xếp học viên, mở lớp và tự sinh học phí — 3 phút

**Vai trò:** Anh Minh.\
**Đi đến:** **2. Mở lớp**, thuộc Học viên và lớp học.\
**Dữ liệu dùng:** lớp Toán 9 khóa mới, mã **LOP-08**, đang có 2 người chờ.

### Thao tác

1. Có thể thử **Mở lớp đủ điều kiện → LOP-08 → Xác nhận** trước khi thêm người. Hệ thống từ chối do chưa đủ 3 học viên. Đóng biểu mẫu và thông báo lỗi để tiếp tục.
2. Bấm **Thêm học viên và xếp lớp**. Kiểm tra các ô minh họa:

| Trường | Giá trị |
| --- | --- |
| Họ tên | Nguyễn Demo Việt |
| Ngày sinh | 05/05/2011 |
| Khối | 9 |
| Trường | Trường minh họa |
| Phụ huynh | Phụ huynh Demo Việt |
| Số liên hệ | 0909000099 |
| Lớp | LOP-08 — Toán 9 khóa mới |

3. Bấm **Xác nhận**. Tìm “Nguyễn Demo Việt” để chỉ hồ sơ và đăng ký ở trạng thái chờ lớp. Lúc này lớp dự kiến chưa phát sinh học phí mới.
4. **Xóa từ khóa tìm kiếm.** Bấm **Mở lớp đủ điều kiện**, chọn LOP-08 rồi xác nhận.
5. Chỉ lớp chuyển sang đang mở, lịch của lớp được tạo. Mở Tài chính, tìm “Nguyễn Demo Việt” để chỉ khoản phải thu mới; sau đó xóa từ khóa.
6. Có thể trở lại Học viên và lớp học → **Đồng ý của phụ huynh và kênh liên hệ** để ghi đồng ý cho học viên mới: chọn người học, nhập người giám hộ, mục đích “Thông báo lịch học, chuyên cần và học phí”, chọn Đã ghi nhận đồng ý và kênh SMS hoặc Phiếu giấy.

### Kết quả cần chỉ ra

- Bộ sạch tăng từ **100 lên 101 học viên** sau một lần thêm thành công.
- LOP-08 đủ 3 người chờ nên mở được; sinh **16 buổi** và **3 khoản phải thu** cho những người chờ vào lớp.
- Danh sách lớp, lịch và học phí liên thông; không nhập lại học viên ở phân hệ tài chính.
- Ngưỡng 3 người dựa trên bù lương mỗi buổi: `ceil(300.000 / 120.000)`. Đây chưa phải phép tính hòa vốn toàn bộ trung tâm.

### Lời thuyết trình

> “Khi lớp chưa đủ người, hệ thống giữ học viên trong danh sách chờ. Sau khi đủ điều kiện mở lớp, lịch học và khoản phải thu được sinh cùng luồng. Đây là ví dụ dữ liệu chỉ nhập một lần nhưng phục vụ cả đào tạo và tài chính.”

**Lưu ý:** chỉ thêm Nguyễn Demo Việt một lần trong bộ demo. Nếu cần làm lại từ đầu, dùng bộ mới thay vì thêm trùng tên nhiều lần.

## 7. Bước 3 — Check-in, điểm danh và điểm số — 2–3 phút

**Vai trò:** đổi sang **Cô Hà · giáo viên** bằng thanh đầu trang.\
**Đi đến:** **3. Điểm danh**.\
**Dữ liệu dùng:** **DEMO-BUOI-HOM-NAY**, thuộc lớp Toán 8 mở rộng.

Buổi này được chuẩn bị riêng để luôn có tình huống thao tác. Nó **không phải buổi của LOP-08 vừa mở ở bước 2**; hai tình huống giúp minh họa việc mở lớp và giảng dạy mà không phải chờ đến ngày học của lớp mới.

### Thao tác

1. Chỉ tên Cô Hà trên thanh người dùng và phạm vi lớp mà tài khoản được xem.
2. Bấm **Check-in buổi dạy hôm nay**. Kiểm tra ô Buổi được phân công đã chọn **DEMO-BUOI-HOM-NAY**, rồi xác nhận.
3. Bấm **Lưu chuyên cần và điểm**; chọn đúng buổi vừa check-in nếu cần.
4. Cho một học viên **Vắng**, để trống điểm của em vắng. Chọn **Có mặt** cho các em còn lại, nhập ví dụ điểm `8` ở một vài học viên. Kiểm tra cả danh sách trước khi xác nhận.
5. Mở **Giáo viên và lương**, tìm bản check-in mới để chỉ công giảng dạy. Không bấm check-in lần thứ hai cho buổi đã ghi.
6. Ở bước 6, quay lại Hàng đợi thông báo bằng tài khoản Anh Minh để chỉ tin báo vắng vừa được tạo.

### Kết quả cần chỉ ra

- Check-in tạo căn cứ tính công; một buổi không được ghi công hai lần.
- Điểm danh ghi chuyên cần và điểm; việc ghi điểm danh không tạo thêm một lần lương khác.
- Khi có em vắng, tạo thông báo để xử lý theo kênh liên hệ và tình trạng đồng ý. Trạng thái chờ cấu hình không có nghĩa đã gửi thật.

### Lời thuyết trình

> “Giáo viên làm việc trên dữ liệu lớp được phân công. Check-in ghi nhận buổi dạy để tính lương, còn điểm danh theo dõi học viên. Khi có em vắng, hệ thống tạo thông báo; bản demo giữ ở hàng đợi vì chưa kết nối nhà cung cấp gửi tin.”

## 8. Bước 4 — Thu học phí, QR và đối soát — 3 phút

**Vai trò:** **Kế toán Lan Anh**.\
**Đi đến:** **4. Thu học phí**, thuộc Tài chính.

### 8.1. Thu tiền mặt và in biên nhận

1. Bấm **Ghi nhận tiền thực thu**. Khoản còn nợ của học viên mẫu và số tiền `100000` đã được điền sẵn; kiểm tra hình thức **Tiền mặt**.
2. Ghi nhớ hoặc chép mã khoản thu. Có thể đóng biểu mẫu để xem số còn nợ trước thu, sau đó mở lại biểu mẫu.
3. Bấm **Xác nhận**. Chỉ thông báo thành công và phiếu thu mới trong bảng **Phiếu thu gốc**.
4. Đối chiếu khoản phải thu: **công nợ giảm đúng 100.000đ**.
5. Trong **QR và biên nhận → Phiếu thu cần in**, chọn đúng phiếu vừa tạo theo mã/số tiền, bấm **In biên nhận**. Ở cửa sổ in, chọn xem trước rồi Hủy để tiếp tục nếu không cần in ra giấy.

**Điểm nói:** phiếu có mã, ngày, khoản học phí, số tiền và người ghi nhận; biên nhận không thay hóa đơn điện tử.

### 8.2. Hiển thị QR minh họa

1. Trong **QR và biên nhận**, chọn một khoản thu còn nợ ở ô Khoản thu để tạo QR.
2. Chỉ **Mã đối soát TTV...** và số còn phải thu.
3. Bấm **Tạo QR minh họa (không chuyển tiền)**.
4. Chỉ mã xuất hiện và giải thích đây là QR tạo ngay trên máy để trình diễn, không phải mã để thanh toán thật.

Tạo QR **không tự giảm công nợ**. Phần tiếp theo minh họa bước đối soát một giao dịch giả lập.

### 8.3. Duyệt dòng sao kê đã chuẩn bị sẵn

1. Kéo xuống khối **Đối soát sao kê chuyển khoản**.
2. Tìm dòng **DEMO-CK-001**, số tiền **50.000đ**, trạng thái **Đã khớp khoản thu**. Không cần nhập CSV ở luồng chính.
3. Giải thích: dòng đã được nhập và khớp mã, nhưng chưa có phiếu thu và chưa làm giảm nợ.
4. Bấm **Duyệt ghi thu**. Trạng thái chuyển thành **Đã lập phiếu**, nút duyệt biến mất.
5. Chỉ phiếu chuyển khoản mới trong bảng phiếu thu. Nếu làm một lượt trên bộ sạch, hai thao tác tiền mặt và sao kê tạo hai phiếu mới với tổng **150.000đ**; đây là hai khoản có thể thuộc hai học viên khác nhau.

### Lời thuyết trình

> “Tiền mặt phải có phiếu và người thu. Với chuyển khoản, nội dung giao dịch được đối chiếu với mã khoản phải thu; người có quyền duyệt mới ghi nhận thu. Vì vậy việc tạo QR hoặc nhập sao kê không bị nhầm với xác nhận đã nhận tiền.”

**Lưu ý:** chưa có webhook ngân hàng thật. Dòng DEMO-CK-001 là giao dịch giả lập đã nhập sẵn. Nếu nút duyệt không còn, dòng này đã được xử lý ở lượt tập trước; không cần cố duyệt lại.

## 9. Bước 5 — Lương, lãi lỗ và chia lợi nhuận — 4–5 phút

**Vai trò ban đầu:** Anh Minh.\
**Đi đến:** **5. Lương và phân chia**.

### 9.1. Lập và duyệt bảng lương

1. Sau khi đổi từ kế toán sang Anh Minh, bấm lại bước 5 nếu màn hình trở về bước 1.
2. Bấm **Lập / duyệt lương** để vào Giáo viên và lương.
3. Bấm **Lập bảng lương**, chọn **Nguyễn Thu Hà — GV-1**, kỳ tháng hiện tại, điều chỉnh `0`; thêm ghi chú nếu cần rồi xác nhận.
4. Chỉ bảng nháp mới. Lương lấy từ **tất cả check-in chưa lập lương của Cô Hà trong kỳ**, có cả dữ liệu nền và buổi vừa demo; không khẳng định tổng chỉ có một buổi 300.000đ.
5. Bấm **Duyệt bảng lương**, chọn đúng bảng nháp vừa tạo và xác nhận.
6. Có thể bấm **Xác nhận trả lương**, chọn bảng đã duyệt và nguồn Tiền mặt. Đây là ghi nhận thanh toán trong dữ liệu giả lập.
7. Sang Tài chính, tìm khoản chi lương vừa sinh. Chỉ ra việc đánh dấu đã trả không tạo một khoản chi lương thứ hai.

### 9.2. Giải thích cơ sở tính lợi nhuận

Tại kỳ báo cáo hiện tại, chỉ các chỉ tiêu Thực thu thuần, Chi phí, Lợi nhuận quản trị và Dòng tiền thuần.

```text
Thực thu thuần = Phiếu thu − Hoàn tiền
Lợi nhuận quản trị = Thực thu thuần − Chi phí, gồm lương đã duyệt
Dự phòng = 10% phần lợi nhuận dương theo chính sách mẫu
Có thể chia = max(0, Lợi nhuận quản trị − Dự phòng)
Phần từng người = làm tròn xuống(Có thể chia × tỷ lệ đã thỏa thuận)
```

Phần lẻ giữ lại. Khoản chi lương đã duyệt tính vào chi phí dù chưa trả; vì vậy lợi nhuận quản trị và dòng tiền có thể khác nhau. Không lấy toàn bộ học phí phải thu hoặc chỉ tiêu Doanh thu ghi nhận để chia theo luồng này.

**Hoàn tất thu tiền và duyệt lương trước khi lập kỳ chia.** Sau khi bắt đầu xác nhận, không ghi thêm thu/chi hoặc đổi dự phòng nếu không định tính lại kỳ.

### 9.3. Lập kỳ chia

1. Bấm bước 5 → **Xác nhận phân chia**, hoặc vào menu **Góp vốn và phân chia**.
2. Bấm **Lập kỳ chia lợi nhuận**, chọn tháng hiện tại, xác nhận.
3. Trong khối **Kỳ chia lợi nhuận và xác nhận**, chỉ thu, chi, lợi nhuận, dự phòng, số có thể chia và tỷ lệ **50/30/20**.
4. Ghi nhớ mã kỳ vừa tạo. Nếu có nhiều kỳ, luôn chọn đúng mã/tháng này.
5. Có thể thử **Người đứng tên chốt kỳ chia** ngay để minh họa hệ thống từ chối khi chưa đủ xác nhận.

### 9.4. Lấy xác nhận và chốt cuối

| Thứ tự | Tài khoản | Thao tác |
| --- | --- | --- |
| 1 | Anh Minh | Xác nhận phần chia của tôi → chọn kỳ vừa lập → nhập “Tôi đã đối chiếu và đồng ý phần chia” → Xác nhận |
| 2 | Chị Lan · thành viên | Đổi vai trò → Xác nhận phần chia của tôi → chọn cùng kỳ → nhập ý kiến → Xác nhận |
| 3 | Anh Tuấn · thành viên | Đổi vai trò → làm tương tự cho phần của Tuấn |
| 4 | Anh Minh | Đổi lại vai trò → Người đứng tên chốt kỳ chia → chọn đúng kỳ → Xác nhận |

Khi đổi sang Lan/Tuấn, ứng dụng mở phần phân chia. Nếu quay lại Anh Minh mà chưa đúng màn hình, bấm bước 5 rồi **Xác nhận phân chia**. Không cần lập thêm kỳ mới khi chỉ đổi tài khoản.

### Kết quả và lời thuyết trình

Chỉ ba dòng **Đã xác nhận**, sau đó trạng thái **Người đứng tên đã chốt**.

> “Mỗi người xác nhận phần của chính mình; hệ thống không cho xác nhận thay. Người đứng tên chốt cuối sau khi đủ ý kiến và số thu chi vẫn khớp. Chốt ở đây là xác nhận phương án phân chia, không chuyển tiền tự động.”

Nếu báo thu chi đã thay đổi: mở **Xem tất cả chức năng → Lập lại kỳ chia sau đối chiếu / mở sổ**. Chọn kỳ chưa chốt, tính lại rồi lấy đủ ba xác nhận của lần tính mới. Các lần tính và xác nhận cũ được giữ trong lịch sử.

## 10. Bước 6 — Báo cáo, rủi ro và duyệt chăm sóc — 3 phút

**Vai trò:** Anh Minh.\
**Đi đến:** **6. Báo cáo và AI**.

### Thao tác

1. Đổi kỳ tháng/quý/năm để chỉ báo cáo thu chi, lợi nhuận và công nợ. Chọn lại tháng hiện tại sau khi minh họa.
2. Chỉ bảng **Rủi ro từ dữ liệu hiện tại**, chuyên cần/sĩ số theo lớp và **Gợi ý mở lớp theo danh sách chờ**. Báo cáo lấy dữ liệu hiện tại, không có bước Chạy ETL trong bản quản trị.
3. Bộ mới đã có các nháp/công việc. Có thể bấm **Tạo đề xuất chăm sóc theo quy tắc** sau các thao tác vừa thực hiện để cập nhật đề xuất.
4. Chỉ ít nhất ba hướng xử lý:

| Tình huống | Hướng xử lý của tác tử |
| --- | --- |
| Còn nợ phí trong nhóm cần chăm sóc | Ưu tiên nhắc/đối chiếu học phí, chưa mời học tiếp |
| Vắng nhiều, điểm giảm hoặc thiếu dữ liệu đánh giá | Tạo công việc gọi điện hỏi thăm |
| Học tốt, đi đều và có lớp phù hợp | Soạn bản nháp mời học tiếp |
| Chưa có lớp tiếp theo phù hợp | Tạo nội dung chờ lớp mới |

5. Bấm **Sửa bản nháp**, chọn một lời mời học tiếp đang chờ duyệt, nhập nội dung mới, ví dụ:

> “Trung tâm Tri Thức Việt xin chào Anh/Chị. Qua kết quả học tập vừa qua, Trung tâm đề xuất gia đình trao đổi về lớp tiếp theo phù hợp cho em. Anh/Chị vui lòng phản hồi để tư vấn viên hỗ trợ. Trung tâm cảm ơn gia đình.”

6. Lưu bản nháp, sau đó bấm **Duyệt đưa vào hàng đợi thông báo**, chọn đúng bản và xác nhận.
7. Chỉ bản nháp chuyển sang Đã duyệt và thông báo tương ứng xuất hiện trong **Hàng đợi thông báo**. Có thể chỉ thêm thông báo vắng sinh ở bước 3.
8. Nếu cần phiếu giấy: ở **In thông báo cho phụ huynh**, chọn một thông báo và bấm in; Hủy cửa sổ in nếu chỉ xem trước.

### Lời thuyết trình

> “Trợ lý dùng dữ liệu học tập và công nợ để đề xuất việc cần làm. Với bản demo, đây là tác tử theo quy tắc, chưa gọi mô hình ngôn ngữ. Nó tạo nháp hoặc công việc; người phụ trách đọc, sửa và duyệt. Trạng thái chờ cấu hình kênh gửi thể hiện chưa gửi qua Zalo hay SMS thật.”

**Lịch tuần:** muốn giới thiệu thêm, bấm **Xem tất cả chức năng → Lịch tác tử hằng tuần**. Có thể bật/tắt theo cơ sở; lịch cần Node server đang chạy, tối đa một lượt mỗi tuần, khởi động lại chỉ chạy bù tuần hiện tại. Trong buổi demo nên dùng nút chạy tay để chủ động thời điểm.

## 11. Tình huống mở rộng — chọn khi còn thời gian

Không cần thực hiện hết các mục này trong luồng 6 bước.

### 11.1. Khóa sổ và duyệt mở lại

Chỉ làm **sau khi đã xong thu tiền, lương và chốt chia**:

1. Anh Minh vào **Quản trị hệ thống → Khóa sổ cuối kỳ**. Chọn tháng hiện tại, lý do “Đã đối chiếu số liệu cuối kỳ”, xác nhận.
2. Chỉ bảng Trạng thái khóa sổ.
3. Thử ghi một khoản chi cùng kỳ, nội dung “Kiểm tra chặn sau khóa”, số tiền `1000`. Hệ thống phải từ chối; không có khoản chi mới.
4. Tạo **Đề nghị sửa sau khóa sổ**, chọn kỳ và nhập lý do.
5. Anh Minh dùng **Người đứng tên duyệt mở sổ** để duyệt đề nghị.

**Điểm nói:** sửa sau khóa phải có đề nghị, đúng người duyệt và có nhật ký. Nếu tiếp tục sửa thu chi sau mở sổ, phương án chia cũ là lịch sử; cần lập lại, xác nhận lại và chốt trước lần khóa tiếp theo.

### 11.2. Chứng từ khoản chi

1. Anh Minh hoặc kế toán vào Tài chính → **Ghi nhận khoản chi**, nhập chi vật tư minh họa và xác nhận.
2. Trong **Chứng từ khoản chi**, chọn khoản vừa ghi, chọn một ảnh minh họa PNG/JPEG/WebP tối đa 3 MiB và lưu.
3. Mở liên kết ảnh để chỉ chứng từ gắn với khoản chi. Không dùng ảnh chứa dữ liệu thật nếu không cần.

Nên làm mục này **trước khi lập kỳ chia**, để tránh phải lấy xác nhận lại do chi phí đổi.

### 11.3. Kiểm kê quỹ

Kế toán vào **Kiểm kê quỹ**, nhập tên đợt, ngày, số tiền kiểm đếm minh họa và ghi chú; hệ thống lưu số theo sổ, số đếm và chênh lệch. Không nói đã đối soát bằng 0 nếu số nhập chưa khớp sổ.

### 11.4. Tư vấn, phụ huynh và học viên

Đổi sang Tư vấn Mai để giới thiệu hồ sơ tuyển sinh. Mở **Xem tất cả chức năng** nếu cần nhật ký tư vấn hoặc bài kiểm tra đầu vào.

Đổi sang Phụ huynh Minh An hoặc Học viên Minh An để chỉ phạm vi thông tin của **HV-001**. Đây là học viên mẫu khác với lớp Toán 8 điểm danh ở bước 3; không khẳng định tài khoản phụ huynh này sẽ thấy thông báo của một em khác.

## 12. Lời kết — khoảng 45 giây

> “Qua một vòng vận hành, nhóm em đã minh họa phần góp, mở lớp, điểm danh, thu học phí, tính lương, chia lợi nhuận và chăm sóc học viên. Dữ liệu dùng chung giúp giảm nhập lặp. Phân quyền, chống ghi trùng, xác nhận phân chia và khóa kỳ giúp kiểm soát số liệu. Các tích hợp gửi tin, ngân hàng và mô hình AI thật là những phần cần cấu hình thêm khi triển khai thực tế.”

Dừng ở báo cáo hoặc kỳ chia đã chốt. Không cần mở thêm nhiều biểu mẫu sau lời kết.

## 13. Xử lý khi demo bị vướng

| Hiện tượng | Nguyên nhân thường gặp | Cách tiếp tục |
| --- | --- | --- |
| Hiện thiết lập lần đầu, không có chọn vai trò nhanh | Mở nhầm cổng hoặc chạy nhầm chế độ | Chạy `npm run demo`, mở đúng cổng 5176 |
| Cổng 3042/5176 bận | Phiên demo khác còn chạy | Dùng phiên đang chạy hoặc Ctrl+C đúng terminal demo cũ rồi chạy lại; không dừng mọi tiến trình Node |
| Vừa đổi vai trò nhưng tên chưa đổi | Yêu cầu đăng nhập đang xử lý | Đợi hoàn tất, kiểm tra thanh người dùng, không bấm liên tục |
| Không thấy nút thao tác | Sai tài khoản hoặc nút nâng cao đang ẩn | Kiểm tra vai trò; bấm Xem tất cả chức năng khi cần |
| Bảng trống hoặc thiếu một số dòng | Đang có từ khóa tìm kiếm hoặc ở trang khác | Xóa từ khóa, dùng Trước/Sau, kiểm tra tổng dòng |
| LOP-08 chưa mở được | Chưa thêm đủ người chờ | Kiểm tra Nguyễn Demo Việt đã đăng ký đúng LOP-08; cần 3 người chờ |
| LOP-08 đã mở, học viên đã được thêm | Đang dùng lại bộ đã tập | Tiếp tục từ bước chưa làm; muốn diễn lại trọn vòng thì tạo bộ mới trước buổi |
| Check-in không còn DEMO-BUOI-HOM-NAY | Đã check-in hoặc không dùng Cô Hà | Kiểm tra đúng vai trò; nếu đã ghi thì tiếp tục điểm danh |
| Bảng điểm danh chưa có học viên | Chưa chọn buổi hoặc chưa check-in | Chọn buổi đã check-in đúng lớp, kiểm tra danh sách rồi mới lưu |
| Thu tiền bị từ chối | Số tiền vượt nợ, khoản đã đủ hoặc kỳ khóa | Chọn khoản còn nợ và số tiền hợp lệ; nếu khóa thì dùng luồng đề nghị mở |
| DEMO-CK-001 không có nút duyệt | Đã lập phiếu ở lượt trước | Chỉ trạng thái đã lập phiếu, không nhập lại mã để tạo thu trùng |
| Không lập được lương | Sai giáo viên/tháng hoặc check-in đã được lập lương | Chọn GV-1, tháng của buổi demo; xem bảng lương đã có |
| Kỳ chia không còn ở danh sách chờ | Đã chốt hoặc đang chọn sai kỳ | Xem trạng thái trong khối kỳ chia; không lập trùng tháng |
| Chốt chia bị từ chối | Thiếu người xác nhận hoặc thu chi/dự phòng đã đổi | Lấy đủ xác nhận đúng lần tính; nếu số liệu đổi, lập lại kỳ chưa chốt và xác nhận lại |
| Cửa sổ in mở lên | Đây là bước xem biên nhận/phiếu | Hủy hoặc đóng hộp thoại để quay về ứng dụng |
| Thông báo chưa gửi | Chưa có đồng ý hoặc chưa cấu hình nhà cung cấp | Giải thích đúng trạng thái demo, không nói đã gửi thật |

## 14. Câu hỏi thường gặp khi bảo vệ

**Vì sao góp công 25 triệu nhưng sở hữu vẫn bằng 0?**\
Đây là thỏa thuận mẫu: giá trị công và quyền hưởng lợi được ghi riêng với sở hữu. Phần mềm không tự quyết định góp công tương đương cổ phần.

**Điểm danh có tự tính lương không?**\
Lương giảng dạy lấy từ check-in. Điểm danh học viên là dữ liệu chuyên cần và học tập, không tạo một lần trả lương thứ hai.

**Quét QR là hệ thống tự nhận được tiền chưa?**\
Chưa. Trong bộ demo QR chỉ minh họa; dòng sao kê giả lập đã khớp vẫn cần người có quyền duyệt để ghi thu. Nhận giao dịch từ ngân hàng thật cần tích hợp riêng.

**Vì sao học phí phải thu nhiều nhưng chưa đem chia hết?**\
Phải thu chưa phải tiền đã nhận. Luồng chia hiện tại dùng thực thu thuần trừ chi phí, gồm lương đã duyệt, sau đó trích dự phòng phần lợi nhuận dương.

**AI có tự gửi tin hoặc đổi học phí không?**\
Không. Tác tử tạo nháp/công việc; người dùng duyệt. Bản demo dùng quy tắc và chưa nối LLM hay nhà cung cấp gửi tin.

**Có phải chạy ETL để báo cáo đổi không?**\
Không ở bản quản trị 3.1. Báo cáo đọc trực tiếp dữ liệu nghiệp vụ dùng chung. Bản cũ `/demo-v2` được giữ riêng và không dùng trong kịch bản này.

## 15. Phân chia thời gian và phần việc trong nhóm

| Phần | Thời gian gợi ý | Nội dung |
| --- | --- | --- |
| Mở đầu + bước 1 | 3 phút | Bài toán, phân hệ và quan hệ góp vốn/công |
| Bước 2 | 3 phút | Chờ lớp → mở lớp → sinh phí |
| Bước 3 | 2–3 phút | Giáo viên, check-in, chuyên cần và điểm |
| Bước 4 | 3 phút | Phiếu thu, QR và đối soát |
| Bước 5 | 4–5 phút | Lương, lợi nhuận, ba người xác nhận và chốt |
| Bước 6 + kết | 3–4 phút | Báo cáo, chăm sóc và kiểm soát con người |

Nên có **một người thao tác máy xuyên suốt**, các thành viên còn lại thuyết trình theo phần. Trước khi chuyển người nói, thông báo rõ vai trò đang đăng nhập và màn hình sẽ mở.

Nếu chỉ có **8–10 phút**: chỉ xem phần góp, bỏ thao tác góp thêm và thử lỗi; giữ mở lớp, một check-in/điểm danh, thu tiền mặt và duyệt sao kê; rút gọn giải thích bảng lương nhưng vẫn thực hiện đủ ba xác nhận; duyệt một nháp chăm sóc. Bỏ các tình huống mở rộng và không thử khóa sổ giữa luồng.

## 16. Checklist kết thúc buổi tập

- [ ] Ghi nhớ cách chạy `npm run demo` và địa chỉ 5176.
- [ ] Nhận diện đúng Anh Minh, Cô Hà, Kế toán Lan Anh, Chị Lan và Anh Tuấn.
- [ ] Đã tập mở LOP-08 và đối chiếu học phí tự sinh.
- [ ] Đã tập chọn đúng DEMO-BUOI-HOM-NAY, phân biệt với lớp vừa mở.
- [ ] Đã tập tìm phiếu thu mới và đóng cửa sổ in.
- [ ] Đã tập chọn đúng bảng lương và kỳ chia.
- [ ] Đã tập đủ ba tài khoản xác nhận rồi Anh Minh chốt cuối.
- [ ] Biết giải thích trạng thái hàng đợi và giới hạn AI/QR.
- [ ] Trước buổi chính thức, tạo bộ sạch bằng `npm run demo:fresh`.
- [ ] Đã giữ terminal chạy và đóng các hộp dịch tự động che màn hình nếu có.

## 17. Phạm vi kiểm tra và giới hạn của bản demo

Đợt chuẩn bị bản 3.1 đã có **29/29 kiểm thử qua**, gồm trọn vòng 6 bước qua HTTP với 8 tài khoản; build TypeScript/Vite thành công. Đã kiểm tra render phân hệ/biểu mẫu, giao diện gọn và phân trang; đã mở Edge để kiểm tra đăng nhập nhanh, menu, đổi sang giáo viên và biểu mẫu check-in chọn sẵn buổi demo.

Đây không phải cam kết mọi thao tác đều đã kiểm tra trên mọi trình duyệt. Hãy tự diễn tập một vòng trên máy trình bày. Zalo/SMS, webhook ngân hàng và LLM thật chưa kết nối. Không dùng bộ tài khoản giả lập và mật khẩu công khai này làm hệ thống vận hành thực tế.

Các thay đổi phần mềm được ghi trong [NHAT_KY_THAY_DOI.md](NHAT_KY_THAY_DOI.md). Tài liệu này được viết lại theo giao diện và luồng hiện tại ngày **27/11/2026**; lần cập nhật tài liệu không thay đổi dữ liệu hay chạy lại các nghiệp vụ demo.
