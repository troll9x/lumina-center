> **Cập nhật PDF v3:** tài liệu bên dưới mô tả bản trước. Hướng dẫn hiện hành: [HUONG_DAN_DEMO_PDF_V3.md](HUONG_DAN_DEMO_PDF_V3.md). Quản trị hiện ở `/` hoặc `/quan-tri`; bản demo ETL cũ ở `/demo-v2`.

# Hướng dẫn thuyết trình và demo — Trung tâm Tri Thức Việt

Tài liệu dành cho người trực tiếp trình chiếu bản 2. Mỗi chặng có thao tác, kết quả cần chỉ trên màn hình và lời nói gợi ý. Kịch bản đầy đủ khoảng **20–25 phút**; cuối tài liệu có bản rút gọn, câu hỏi phản biện và cách xử lý khi demo lệch dữ liệu.

## 1. Câu chuyện xuyên suốt

**Đăng ký học viên → mở lớp → giáo viên dạy và điểm danh → thu học phí, tính lương → xem lãi lỗ → nạp kho dữ liệu → tác tử đề xuất chăm sóc → con người duyệt.**

Theo sát học viên mới **Nguyễn Minh Khang** trong phần nghiệp vụ. Sang phần chăm sóc, dùng **Nguyễn Minh An** và các học viên mẫu đã có lịch sử học tập để chứng minh tác tử quyết định theo dữ liệu. Khang mới học một buổi nên không dùng để chứng minh học tốt cả khóa.

Ba ý cần làm rõ:

1. Nhập một lần, thông tin liên thông giữa các phân hệ.
2. Nghiệp vụ và kho phân tích tách riêng; phải chạy ETL mới cập nhật kho.
3. Tác tử chuẩn bị đề xuất có căn cứ; quản lý đọc, sửa và duyệt trước khi gửi tin chăm sóc.

## 2. Chuẩn bị trước buổi trình bày

### Chạy ứng dụng

Mở terminal tại thư mục `Trung_tam_tri_thuc_Viet`:

```powershell
npm install
npm run dev
```

Nếu đang ở thư mục cha `New folder`, chạy `cd .\Trung_tam_tri_thuc_Viet` trước. Nếu PowerShell chặn `npm.ps1`, dùng `npm.cmd install` và `npm.cmd run dev`. Cần Node.js từ 22.13 trở lên.

Mở **http://127.0.0.1:5174**. Nếu cổng bận, dùng đúng địa chỉ Vite in ra trong terminal. Giữ terminal chạy trong cả buổi; Ctrl+C sẽ dừng máy chủ. Sau lần cài đầu, những lần mở tiếp theo thường chỉ cần `npm run dev`.

### Đưa dữ liệu về điểm bắt đầu

1. Chọn **Anh Minh** ở bộ chọn người dùng trên thanh trên.
2. Nếu cần giữ dữ liệu đang có, vào **Cài đặt → Xuất bản sao** trước.
3. Chọn **Khôi phục dữ liệu mẫu** và xác nhận. Chỉ làm trước buổi demo vì thao tác này xóa dữ liệu diễn tập đang lưu.
4. Kiểm tra có **40 học viên, 7 giáo viên, 10 lớp**. Lớp **Toán 9 · Khóa mới**, mã `LOP-08`, đang Dự kiến và có **2/3 tối thiểu**.
5. Giữ ưu đãi nhiều môn và quỹ dự phòng mặc định **10%**.
6. Dùng cùng một trình duyệt, cùng địa chỉ trong cả buổi. Dữ liệu local và trực tuyến không tự đồng bộ.

Ngày mẫu tính theo ngày khôi phục, không cần học thuộc ngày cố định. Trong **Buổi học**, giữ bật **Giả lập thời gian** để chọn buổi khác ngày.

### Dữ liệu nhập khi trình diễn

| Trường | Giá trị |
| --- | --- |
| Học viên mới | Nguyễn Minh Khang |
| Ngày sinh | 05/05/2011, chọn bằng ô ngày |
| Khối / trường | 9 / THCS Nguyễn Du |
| Phụ huynh | Nguyễn Thị Mai |
| Số Zalo minh họa | 0907654321 |
| Lớp | Toán 9 · Khóa mới |
| Giáo viên thêm thử | Nguyễn Văn Hòa |
| Môn / lương mỗi buổi | Toán / 300.000 đ |
| Điện thoại giáo viên minh họa | 0901234567 |

Đây là dữ liệu minh họa, không dùng thông tin thật của học sinh. Nhập số tiền không có dấu phân cách: `300000`, `1000000`.

### Phân bổ thời gian

| Nội dung | Thời lượng |
| --- | --- |
| Mở đầu, tổng quan | 2 phút |
| Hồ sơ, chờ lớp, mở lớp | 4 phút |
| Check-in, điểm danh, phân quyền | 3 phút |
| Thu học phí, phiếu thu | 3 phút |
| Lương, chi phí, lãi lỗ | 3 phút |
| ETL, phân tích | 3 phút |
| Tác tử, duyệt, nhật ký | 4 phút |
| Kết luận | 1 phút |

Mỗi thao tác xong nên dừng 3–5 giây, trỏ đúng kết quả và giải thích trước khi chuyển trang.

## 3. Mở đầu — Giới thiệu tổng thể

**Vai trò:** Anh Minh. **Màn hình:** Tổng quan.

**Thao tác:** chỉ các chỉ số đang hiển thị; trỏ nhóm chức năng **Học viên, Lớp học, Buổi học, Giáo viên & lương, Tài chính**, tiếp đến **Kho dữ liệu, Phân tích, Tác tử AI**, cuối cùng nhóm quản trị. Chỉ bộ chọn vai trò và nút **Điện thoại phụ huynh**.

**Lời thuyết trình:**

> Kính thưa thầy cô, nhóm em trình bày giải pháp hệ thống thông tin quản lý Trung tâm Tri Thức Việt. Trung tâm mẫu có ba người quản lý, bảy giáo viên và nhiều lớp học. Khi quản lý bằng những bảng riêng, dữ liệu đăng ký, lớp, học phí và lương dễ phải nhập lại, dẫn đến sai lệch.
>
> Bản demo tổ chức thành ba lớp xử lý: nghiệp vụ hằng ngày, kho dữ liệu tổng hợp qua ETL, và phân tích cùng tác tử chăm sóc. Em sẽ theo một quy trình hoàn chỉnh để cho thấy thông tin đi qua các bộ phận như thế nào.

**Câu chuyển:** “Trước hết, trung tâm nhận đăng ký của một học viên mới cho lớp Toán 9.”

## 4. Luồng đăng ký → danh sách chờ → mở lớp

### Bước 1 — Chứng minh điều kiện mở lớp

**Vai trò:** Anh Minh. **Màn hình:** Lớp học → Dự kiến.

1. Tìm **Toán 9 · Khóa mới** (`LOP-08`).
2. Chỉ trạng thái Dự kiến, dòng **Đã có 2/3 tối thiểu**, nút **Mở lớp** chưa bật.
3. Chỉ cô **Nguyễn Thu Hà**, đơn giá **120.000 đ/buổi**, **16 buổi**.
4. Bấm **Xem chi tiết**, chỉ danh sách chờ và học phí chưa phát sinh; đóng cửa sổ.

```text
Số học viên tối thiểu = làm tròn lên(lương mỗi buổi / đơn giá mỗi buổi)
                     = làm tròn lên(300.000 / 120.000) = 3
```

**Lời nói:**

> Lớp đang có hai học viên, chưa đủ ngưỡng để mở. Hệ thống tính cần tối thiểu ba học viên để bù lương giáo viên mỗi buổi. Chi phí phòng học, điện nước vẫn phải xem thêm trong báo cáo tài chính; ngưỡng này chưa đồng nghĩa lớp đã có lãi sau mọi chi phí.

### Bước 2 — Nhập hồ sơ một lần

1. Ở thẻ lớp, bấm biểu tượng **thêm học viên** cạnh nút Mở lớp. Tên truy cập của nút là “Thêm học viên vào Toán 9 · Khóa mới”.
2. Nhập thông tin **Nguyễn Minh Khang** theo bảng chuẩn bị.
3. Kiểm tra **Khối 9** và ô **Xếp lớp hoặc danh sách chờ** chọn đúng **Toán 9 · Khóa mới**.
4. Bấm nút lưu của biểu mẫu.
5. Chỉ thẻ lớp thành **3/3 tối thiểu**, nút **Mở lớp** bật.

**Điểm cần nói:** Khang đã có hồ sơ và vào danh sách chờ. Lớp Dự kiến chưa tạo học phí. Cũng có thể làm từ **Học viên → Thêm học viên** rồi chọn lớp trong cùng biểu mẫu.

### Bước 3 — Mở lớp, kiểm tra liên thông

1. Bấm **Mở lớp**. Nếu thẻ biến mất khỏi bộ lọc Dự kiến, đổi sang **Đang mở** hoặc **Tất cả**.
2. Bấm **Xem chi tiết** của Toán 9 · Khóa mới: chỉ ba học viên, khoản học phí và danh sách **16 buổi**.
3. Vào **Học viên**, tìm Khang; chỉ hồ sơ đã liên kết với lớp.
4. Sang **Tài chính → Khoản phải thu**, tìm Khang; chỉ khoản mới tự sinh.

| Kết quả | Giá trị cần thấy |
| --- | --- |
| Trạng thái lớp | Đang mở |
| Sĩ số / lịch | 3 học viên / 16 buổi |
| Học phí Khang | 16 × 120.000 = **1.920.000 đ** |
| Ưu đãi Khang | Chưa áp dụng, mới đăng ký một môn |
| Hạn đóng | 7 ngày sau ngày bắt đầu lớp |

**Lời thuyết trình:**

> Khi đủ học viên, một thao tác mở lớp tạo lịch học, chuyển danh sách chờ thành danh sách đang học và tạo khoản phải thu. Em không nhập lại tên học viên ở tài chính. Đây là nguyên tắc nhập một lần và dùng chung giữa các phân hệ.

**Câu chuyển:** “Lớp đã mở. Em chuyển sang vai trò giáo viên để vận hành một buổi học.”

## 5. Luồng giáo viên → check-in → điểm danh → báo vắng

**Đổi người dùng:** Nguyễn Thu Hà. **Màn hình:** Buổi học.

1. Chỉ menu giáo viên đã thu gọn theo phạm vi được giao.
2. Giữ bật **Giả lập thời gian**.
3. Trong **Chọn buổi học**, chọn một buổi của **Toán 9 · Khóa mới** chưa có chữ **Đã check-in**. Kiểm tra đúng tên lớp vì cô Hà còn dạy lớp khác.
4. Bấm **Check-in đầu buổi**; chỉ nhãn **Đã check-in · 300.000 đ**.
5. Đặt Khang là **Vắng**, để trống điểm Khang. Hai học viên còn lại để **Có mặt**, có thể nhập điểm `8` và `7`.
6. Bấm **Lưu điểm danh**.
7. Mở **Điện thoại phụ huynh**, chọn **PH Nguyễn Minh Khang**, chỉ tin báo vắng rồi đóng điện thoại.

**Kết quả:** buổi dạy được tính vào căn cứ lương; chuyên cần và điểm lưu theo học viên, theo buổi; hộp thư giả lập có báo vắng. Chế độ giả lập ghi nhận ngày lương là hôm nay và có dấu vết trong nhật ký.

**Lời thuyết trình:**

> Check-in xác nhận giáo viên thực hiện buổi dạy, còn điểm danh ghi nhận tình trạng của từng học viên. Hai dữ liệu phục vụ hai mục đích khác nhau. Báo vắng giúp phụ huynh biết tình hình; lịch sử chuyên cần và điểm cũng là đầu vào cho phân tích và chăm sóc sau này.

Không cần nhập điểm cho học viên vắng. Báo vắng và xác nhận đã thu là thông báo vận hành tự động; cơ chế duyệt ở phần sau áp dụng cho tin chăm sóc và nhắc phí.

## 6. Luồng công nợ → thu học phí → phiếu thu

### Bước 1 — Chứng minh phân quyền giáo viên

**Vẫn là cô Hà:**

1. Vào **Lớp học → Toán 9 · Khóa mới → Xem chi tiết**.
2. Chỉ các cột **Phải thu, Đã đóng, Còn nợ** của Khang.
3. Chỉ giáo viên không có menu Tài chính và không có thao tác ghi nhận thu như quản lý.
4. Bấm **Gửi lại thông báo** ở dòng Khang. Đọc thông báo: đã tạo tin nhắc học phí **chờ quản lý duyệt ở Tác tử AI**.

**Lời nói:**

> Giáo viên biết tình trạng học phí của lớp mình để phối hợp với trung tâm, nhưng không được thu tiền hay sửa khoản phải thu. Nút này tạo bản nháp nhắc phí cần quản lý duyệt, chưa gửi ngay.

### Bước 2 — Quản lý thu một phần

**Đổi về Anh Minh. Màn hình:** Tài chính → Khoản phải thu.

1. Tìm `Nguyễn Minh Khang`; đưa bộ lọc về **Tất cả** nếu không thấy.
2. Bấm **Ghi nhận thu**, chỉ mã khoản thu, số phải thu và QR minh họa.
3. Nhập **Số tiền thu: `1000000`**, chọn **Chuyển khoản**.
4. Bấm **Xác nhận & lập phiếu thu**.
5. Chỉ số còn nợ **920.000 đ**. Khi chưa quá hạn sẽ là **Thu một phần**; nếu đã quá hạn mà chưa thu đủ thì là **Quá hạn**.
6. Mở điện thoại của Khang, chỉ xác nhận đã thu **1.000.000 đ**, rồi đóng.
7. Vào **Phiếu thu**, chọn tháng hiện tại, bấm **In phiếu thu** của phiếu mới. Chỉ bản xem trước rồi hủy hộp thoại in.

Nếu còn thời gian, thu tiếp `920000`. Khi hoàn tất, còn nợ bằng 0 và trạng thái **Đã thu**; hai phiếu cộng lại bằng 1.920.000 đ.

**Lời thuyết trình:**

> Học phí đã được tính khi mở lớp. Quản lý chỉ xác nhận số thực nhận. Phụ huynh có thể đóng nhiều lần, mỗi lần có phiếu thu và cập nhật số dư. Tiền thực thu đi vào báo cáo tài chính, số chưa thu đủ vẫn là công nợ.
>
> QR và hộp thư ở đây là mô phỏng. Bản demo chưa nhận xác nhận từ ngân hàng, không gửi Zalo thật; người dùng vẫn phải bấm xác nhận thu. Phiếu in là phiếu thu demo, chưa phải hóa đơn điện tử.

**Lưu ý duyệt tin:** bản nhắc phí Khang tạo trước đó có thể đã cũ sau khi thu tiền. Không duyệt nguyên văn khi số nợ đã thay đổi; nếu đã thu đủ thì bỏ qua bản nháp.

## 7. Luồng giáo viên → bảng lương → khoản chi tự sinh

**Vai trò:** Anh Minh. **Màn hình:** Giáo viên & lương.

### Giới thiệu hồ sơ giáo viên

1. Bấm **Thêm giáo viên**, nhập **Nguyễn Văn Hòa**, môn Toán, lương `300000`, điện thoại minh họa trong bảng chuẩn bị.
2. Lưu, chỉ giáo viên mới trong danh sách và bộ chọn người dùng trên thanh trên.
3. Nói rõ người mới chưa dạy nên chưa có lương. Lớp trong luồng chính vẫn do cô Hà phụ trách.

### Lập và duyệt lương cô Hà

1. Giữ kỳ **tháng hiện tại**, tìm **Nguyễn Thu Hà**.
2. Bấm **Xem từng buổi** để chỉ buổi vừa check-in, rồi đóng.
3. Bấm **Lập bảng lương** tại dòng cô Hà.
4. Chỉ số buổi chưa lập lương, lương cơ bản và tổng dự kiến. Có thể gồm nhiều buổi mẫu; không mặc định tổng chỉ là 300.000 đ.
5. Để điều chỉnh `0` cho luồng nhanh. Muốn minh họa thưởng thì nhập `50000`, ghi chú “Thưởng hỗ trợ lớp mới”.
6. Lưu bảng nháp bằng nút cuối biểu mẫu, rồi bấm **Duyệt lương** tại bảng vừa tạo.
7. Sang **Tài chính → Khoản chi**, chỉ khoản lương tự động liên kết với mã bảng.
8. Quay lại bảng lương, bấm **Đã trả lương**. Kiểm tra khoản chi đổi trạng thái, không sinh thêm khoản trùng.

**Lời thuyết trình:**

> Bảng lương lấy những buổi đã check-in và chưa thuộc bảng lương nào. Mỗi buổi lưu đơn giá để truy vết. Duyệt lương tự tạo khoản chi, tài chính không nhập lại. Xác nhận đã trả chỉ đổi trạng thái, không cộng chi phí lần thứ hai.

## 8. Luồng chi phí → lãi lỗ → phân chia lợi nhuận

**Màn hình:** Tài chính. **Kỳ:** tháng hiện tại.

1. Chỉ bốn chỉ số **Thực thu trong tháng, Chi phí trong tháng, Lãi / lỗ trong tháng, Tổng công nợ**.
2. Bấm **Thêm khoản chi**, chọn loại phù hợp đang có, nhập `200000`, ngày hiện tại, nội dung “Vật tư lớp học — demo”; lưu.
3. Mở **Khoản chi**, chỉ khoản mới và khoản lương tự sinh.
4. Mở **Lãi lỗ & phân chia**, chỉ các cột học phí đã thu, lương giáo viên, chi phí phân bổ, lãi/lỗ.
5. Tìm **Hóa 11 · Nền tảng vững chắc** để minh họa lớp lỗ trong dữ liệu mẫu. Nếu đã thay đổi nhiều dữ liệu, đọc kết quả thực tế thay vì khẳng định số tiền cố định.
6. Cuộn xuống **Phân chia lợi nhuận**, chỉ dự phòng 10% và phần của **Anh Minh, Chị Lan, Anh Tuấn**.

```text
Lãi/lỗ tháng = thực thu tháng − chi phí tháng
Lãi/lỗ lớp = thực thu lớp − lương của lớp − chi phí chung phân bổ
Dự phòng = 10% × lợi nhuận dương
Có thể chia = lợi nhuận dương − dự phòng
Mỗi người = 1/3 phần có thể chia, làm tròn theo ứng dụng
```

Chi phí chung phân bổ theo số buổi **đã xếp lịch** trong tháng, không chỉ buổi đã điểm danh. Lương đã duyệt được tính chi phí kể cả đang chờ trả. Tháng lỗ không trích dự phòng, không chia tiền âm; phần lẻ sau chia được giữ lại.

**Lời thuyết trình:**

> Báo cáo giúp biết lớp nào đóng góp tốt, lớp nào đang lỗ. Dữ liệu kết hợp tiền thực thu, lương và chi phí chung phân bổ. Phần phân chia áp dụng chính sách trích quỹ trước, rồi chia đều ba người góp vốn. Đây là mô hình tài chính của demo, chưa phải báo cáo kế toán pháp định đầy đủ.

## 9. Luồng nghiệp vụ → ETL → kho dữ liệu

### Trước khi nạp kho

1. Vào **Kho dữ liệu**, chỉ thời gian lần nạp và cảnh báo có dữ liệu mới nếu hiển thị.
2. Nói rõ các thao tác Khang, thu tiền, điểm danh và lương vừa rồi thuộc dữ liệu nghiệp vụ.
3. Mở **Phân tích → Báo cáo quản trị**, ghi nhớ một chỉ số của tháng hiện tại. Nó còn dựa trên kho cũ, chưa nhất thiết bằng Tài chính vừa xem.

### Nạp và đối chiếu

1. Quay lại **Kho dữ liệu → Chạy ETL**, chờ hoàn tất.
2. Chỉ **Lần nạp gần nhất**, số bản ghi, **Mô hình hình sao** và các bảng đã nạp.
3. Chọn bảng chiều học viên trong dữ liệu mẫu: chỉ mã và thuộc tính phân tích, không có tên, số điện thoại hay tên phụ huynh.
4. Mở lại **Phân tích → Báo cáo quản trị**, chọn cùng tháng với Tài chính, đối chiếu thực thu, chi phí và lãi/lỗ.

**Lời thuyết trình:**

> ETL là lấy dữ liệu nghiệp vụ, chuyển đổi rồi nạp vào kho riêng. Kho có hai nhóm sự kiện tài chính và học tập, liên kết với năm chiều thời gian, học viên, giáo viên, lớp và môn. Sau lần nạp này, báo cáo mới phản ánh giao dịch em vừa làm.
>
> Chiều học viên đã tách tên và thông tin liên hệ. Mã vẫn liên kết được với nghiệp vụ, nên em không khẳng định ẩn danh tuyệt đối. Khi chuẩn bị gửi tin, hệ thống mới tra tên để soạn nội dung cho phụ huynh.

**Kiểm chứng thêm nếu có 1 phút:** ghi nhớ thực thu ở Phân tích, quay lại Tài chính thu phần còn nợ của Khang, mở Phân tích để chỉ số vẫn giữ nguyên, rồi chạy ETL và đối chiếu lại. Nếu Khang đã đóng đủ, tạo khoản chi nhỏ và đối chiếu chỉ số chi phí thay thế.

## 10. Luồng báo cáo → rủi ro → gợi ý mở lớp

**Màn hình:** Phân tích. Tất cả phần này dùng kho lần ETL gần nhất.

### Báo cáo quản trị

1. Chỉ biểu đồ tài chính ba tháng, chọn tháng xem lãi lỗ theo lớp.
2. Cuộn xem chuyên cần và công nợ quá hạn.
3. Nhấn mạnh khoản chưa thanh toán không được coi là tiền đã thu.

### Rủi ro bỏ học

1. Chọn **Rủi ro bỏ học**, lọc mức **Cao**.
2. Tìm `HV-003` hoặc `HV-004`, chỉ từng lý do cộng điểm. Hai mã tương ứng Lê Thanh Bình và Phạm Minh Chi ở dữ liệu nghiệp vụ.
3. Giải thích công thức:

| Dấu hiệu | Điểm |
| --- | ---: |
| Chuyên cần dưới 80% | +30 |
| Vắng từ 2 buổi liên tiếp | +25 |
| Điểm gần nhất thấp hơn trung bình các điểm trước | +20 |
| Có công nợ quá hạn | +20 |
| Hết khóa trong 14 ngày, chưa đăng ký khóa tiếp | +5 |

**Cao:** từ 50; **Trung bình:** 25–49; **Thấp:** dưới 25. Chuyên cần tính trên lượt đã ghi nhận. Điểm giảm so với trung bình tất cả bài trước, không chỉ bài ngay trước đó.

**Lời nói:**

> Đây là chỉ báo ưu tiên chăm sóc theo quy tắc, không phải xác suất chắc chắn bỏ học. Từng điểm cộng có lý do để quản lý kiểm tra. Em hay vắng hoặc học giảm cần được hỏi thăm nguyên nhân trước khi mời học tiếp.

### Gợi ý mở lớp

Chọn **Gợi ý mở lớp**, đọc một đề xuất và căn cứ đang hiển thị. Nói rõ đây là đề xuất theo kho; quản lý vẫn quyết định tạo lớp, bố trí giáo viên và lịch. Không cần tạo thêm lớp trong luồng chính để tránh làm thay đổi dữ liệu chăm sóc đã chuẩn bị.

## 11. Luồng tác tử → đề xuất → duyệt → gửi

**Vai trò:** Anh Minh. **Màn hình:** Tác tử AI.

### Chạy và giải thích các bước

1. Sau ETL, bấm **Chạy tác tử chăm sóc**.
2. Chỉ bảng **Tác tử đang làm**: lấy học viên cần chăm sóc, tra chuyên cần và điểm, tra công nợ, tính rủi ro, tìm lớp tiếp theo khi phù hợp, rồi tạo nháp hoặc công việc.
3. Chờ tổng kết, thường khoảng 20 giây với dữ liệu mẫu; không cam kết số giây cố định.

**Lời nói trong lúc chờ:**

> Tác tử xét học viên sắp hết khóa hoặc có rủi ro cao. Nó ưu tiên công nợ quá hạn, sau đó xem tình trạng học tập. Trường hợp cần hỗ trợ sẽ tạo việc gọi hỏi thăm; học ổn định mới được tìm lớp tiếp theo. Mỗi kết quả có căn cứ từ dữ liệu kho.

### Chỉ đủ bốn loại kết quả

Các trường hợp sau đúng với bộ mẫu sau khôi phục và luồng chính. Nếu đã sửa điểm, công nợ hoặc đăng ký của những em này, kết quả có thể đổi sau ETL.

| Học viên | Mã | Căn cứ | Kết quả |
| --- | --- | --- | --- |
| Nguyễn Minh An | HV-001 | 16/16 buổi, điểm 6 → 7 → 8, không nợ quá hạn, có lớp tiếp | Mời học tiếp |
| Lê Thanh Bình | HV-003 | Chuyên cần 75%, vắng liên tiếp, điểm giảm | Gọi điện hỏi thăm |
| Phạm Minh Chi | HV-004 | Tình huống học tập cần hỗ trợ tương tự | Gọi điện hỏi thăm |
| Võ Quốc Cường | HV-005 | Nợ quá hạn 600.000 đ | Nhắc học phí, chưa mời học tiếp |
| Đặng Thu Hà | HV-006 | Học ổn định nhưng chưa có lớp tiếp phù hợp | Chờ lớp mới, tin cảm ơn |

Phân biệt **Đặng Thu Hà là học viên**, **Nguyễn Thu Hà là giáo viên**.

1. Trong **Bản nháp tin nhắn**, chỉ bản mời An, nhắc phí Cường, chờ lớp Đặng Thu Hà; dùng bộ lọc nếu cần.
2. Chuyển tab công việc gọi hỏi thăm, chỉ Bình/Chi, lý do và trạng thái **Cần xử lý**.
3. Có thể bấm **Hoàn thành** để mô phỏng nhân sự đã xử lý. Phần mềm không thực hiện cuộc gọi thật.

### Sửa và duyệt tin của An

1. Trở lại bản nháp **Mời học tiếp** của Nguyễn Minh An.
2. Mở phần sửa nội dung, đọc dữ kiện 16/16, điểm tiến bộ và lớp gợi ý.
3. Thêm câu “Trung tâm sẵn sàng hỗ trợ Anh/Chị chọn lịch phù hợp.” rồi **Lưu nháp**.
4. Mở **Điện thoại phụ huynh → PH Nguyễn Minh An**, chỉ việc lưu nháp chưa tạo tin gửi mới. Hộp thư có thể đã có lịch sử cũ, không cần hoàn toàn trống.
5. Đóng điện thoại, bấm **Duyệt và gửi** ở bản nháp của An.
6. Mở lại điện thoại, chỉ tin mới có câu vừa sửa.
7. Với bản nhắc phí Khang, nếu đã thu đủ thì **Bỏ qua**; nếu còn nợ, đối chiếu số tiền trước khi quyết định.

**Lời thuyết trình:**

> Tạo nháp và gửi được tách riêng. Quản lý được kiểm tra căn cứ, sửa câu chữ và quyết định duyệt hay bỏ qua. Tác tử không tự sửa học phí, không ghi nhận thu và không tự gửi lời mời. Tin sau duyệt cũng chỉ xuất hiện trong hộp thư Zalo giả lập của demo.

### Phạm vi cần nói đúng

- Tác tử hiện **mô phỏng bằng quy tắc và mẫu tin**, không gọi LLM, không cần API key.
- Người dùng **bấm chạy** trong giao diện; chưa có lịch tự chạy hằng tuần.
- Kho là dữ liệu tách biệt trong ứng dụng demo, chưa phải máy chủ kho độc lập.
- Mời học tiếp chưa đồng nghĩa tự đăng ký hay giữ chỗ. Trước khi ghi danh phải kiểm tra lại sĩ số và lịch.
- Báo vắng và xác nhận thu tự động khác với tin chăm sóc cần duyệt.

## 12. Quản trị, nhật ký và kết luận

1. Vào **Cài đặt**, chỉ danh mục môn, đơn giá, tỷ lệ ưu đãi nhiều môn và dự phòng; không đổi chính sách giữa luồng chính.
2. Chỉ danh sách người dùng; giải thích chuyển vai trò là chức năng trình diễn, chưa phải đăng nhập bảo mật thật.
3. Chỉ **Xuất bản sao** để tải JSON. Không khôi phục mẫu lúc này nếu còn cần kết quả vừa demo.
4. Mở **Nhật ký hoạt động**, tìm các thao tác tạo hồ sơ, mở lớp, check-in, thu tiền, duyệt lương, ETL, duyệt tin.
5. Chỉ **Tác tử AI** là người tạo đề xuất, **Anh Minh** là người duyệt gửi.

**Lời kết:**

> Qua quy trình vừa trình bày, nhóm em minh họa việc nhập hồ sơ một lần để liên thông lớp và học phí, dùng check-in làm căn cứ lương, kết nối thu chi với báo cáo, rồi đưa dữ liệu sang kho để phân tích và đề xuất chăm sóc. Các bước quan trọng có nhật ký và quyền quyết định của người quản lý.
>
> Bản demo dùng dữ liệu mẫu lưu ở trình duyệt. Hướng phát triển là cơ sở dữ liệu dùng chung trên máy chủ, xác thực và phân quyền phía máy chủ, tích hợp thanh toán và Zalo, lịch chạy định kỳ và kết nối mô hình AI khi cần.

## 13. Demo mở rộng khi giảng viên yêu cầu

### Dạy thay

1. Anh Minh mở chi tiết lớp, chọn buổi **chưa check-in**, bấm **Dạy thay**.
2. Chọn **Nguyễn Văn Hòa** đã thêm ở phần giáo viên, nhập lý do “Giáo viên chính có việc đột xuất”. Chọn buổi không trùng lịch người thay.
3. Lưu, đổi người dùng sang Nguyễn Văn Hòa, vào Buổi học, chọn buổi vừa giao và check-in với giả lập thời gian.
4. Xem lương người thay, chứng minh buổi thuộc người thực tế dạy, không đồng thời tính cho người cũ.

### Ưu đãi nhiều môn

Sau khôi phục mẫu, tìm **HV-007** trong Học viên, bấm **Xếp lớp**, chọn **Coding · Sáng tạo cùng Scratch** (`LOP-07`) rồi xác nhận. Khoản mới có gốc **2.400.000 đ**, giảm **240.000 đ**, còn **2.160.000 đ** theo ưu đãi 10%. Khoản cũ không tự sửa. Làm nhánh này cuối buổi hoặc trong lần diễn tập riêng vì thay đổi số liệu luồng chính.

### Kiểm tra quy tắc

Chọn một ví dụ: chưa đủ sĩ số thì không mở lớp; tiền thu không vượt số còn nợ; chuyển học viên thành **Đã nghỉ** phải có lý do; giáo viên không được thu tiền. Chỉ thông báo xác thực hoặc trạng thái nút, không cần thử hết lỗi trong buổi bảo vệ.

## 14. Câu hỏi phản biện thường gặp

| Câu hỏi | Trả lời gợi ý |
| --- | --- |
| Đây có phải AI thật không? | Demo mô phỏng tác tử bằng quy tắc, có đầu vào, bước xử lý, căn cứ và duyệt; chưa tích hợp LLM. |
| Tại sao cần kho? | Báo cáo và tác tử cùng dùng một bản dữ liệu chốt, tách khỏi thay đổi nghiệp vụ tức thời; có thể kiểm chứng trước/sau ETL. |
| Có cơ sở dữ liệu tập trung chưa? | Demo dùng chung một bộ trạng thái lưu localStorage. Nhiều người dùng thực tế cần máy chủ và cơ sở dữ liệu thật. |
| Giáo viên xem công nợ có được thu tiền? | Không, chỉ xem lớp được giao và tạo nháp nhắc phí; quản lý mới ghi nhận thu. |
| Vừa nợ phí vừa học giảm thì sao? | Ưu tiên nợ quá hạn; xử lý tài chính, cập nhật kho rồi đánh giá tiếp. |
| Rủi ro 75 điểm là 75% bỏ học? | Không, đó là tổng điểm quy tắc để ưu tiên hỗ trợ, chưa phải xác suất mô hình đã kiểm định. |
| Quét QR là tiền tự cập nhật? | Chưa; QR minh họa, người dùng xác nhận thu bằng tay, chưa nối ngân hàng. |
| Có tự chạy mỗi tuần? | Hiện chạy bằng nút bấm; lịch định kỳ cần triển khai trên máy chủ. |
| Lương duyệt nhưng chưa trả có tính chi? | Có trong mô hình demo. Xác nhận trả chỉ đổi trạng thái để tránh ghi chi phí hai lần. |
| Vì sao không gửi tin ngay? | Người quản lý cần kiểm tra dữ liệu, lời nhắn và thay đổi sau thời điểm ETL. |
| Kho đã ẩn danh tuyệt đối? | Đã tách tên và liên hệ khỏi chiều học viên; mã vẫn liên kết với nghiệp vụ nên chưa khẳng định ẩn danh tuyệt đối. |

## 15. Xử lý nhanh khi demo lệch kịch bản

| Hiện tượng | Cách xử lý |
| --- | --- |
| npm báo không tìm thấy package.json | Chuyển terminal vào đúng thư mục Trung_tam_tri_thuc_Viet. |
| Không còn 2/3 từ đầu | Đã lưu phần diễn tập; khôi phục trước buổi trình bày, không khôi phục giữa luồng đang làm. |
| Không thấy lớp sau khi mở | Đổi lọc Dự kiến sang Đang mở hoặc Tất cả. |
| Thêm học viên không tăng sĩ số | Kiểm tra khối 9 và ô chọn Toán 9 · Khóa mới. |
| Không thấy buổi học | Chọn đúng cô Hà, bật giả lập, chọn đúng buổi của lớp mới. |
| Không lưu điểm danh | Check-in trước; kiểm tra điểm trong 0–10. |
| Lương khác số đã thuộc | Có thể gồm nhiều buổi mẫu; xem số buổi chưa lập lương và đúng tháng. |
| Không lập thêm bảng lương | Các check-in có thể đã nằm trong bảng; dùng bảng đang có hoặc check-in buổi hợp lệ mới. |
| Không thấy khoản thu/phiếu | Xóa từ khóa cũ, lọc Tất cả; phiếu thu cần đúng tháng. |
| Điện thoại không có tin mới | Chọn đúng phụ huynh; lưu nháp chưa gửi, phải Duyệt và gửi. |
| Phân tích chưa đổi | Chạy ETL rồi chọn cùng tháng để đối chiếu. |
| Tác tử thiếu bốn loại | Kiểm tra mẫu và ETL; sửa điểm/công nợ/đăng ký trước đó có thể làm đổi kết quả. |
| Chạy lại không thêm nháp | Hạn chế nhân đôi công việc còn mở và lời mời đã gửi từ cùng bản kho; kiểm tra kết quả cũ. |
| Hộp in che màn hình | Hủy hoặc Esc để trở lại demo. |
| Đổi trình duyệt thấy mất dữ liệu | localStorage thuộc từng trình duyệt và địa chỉ; quay lại nơi đã diễn tập. |

## 16. Checklist trước khi lên trình bày

- [ ] Ứng dụng chạy, terminal mở, đúng địa chỉ.
- [ ] Khôi phục mẫu; lớp Toán 9 có 2/3 tối thiểu.
- [ ] Nhớ hai vai Anh Minh và Nguyễn Thu Hà.
- [ ] Có dữ liệu Khang, nhớ 1.920.000 / 1.000.000 / 920.000 đ.
- [ ] Biết chọn buổi lớp mới, bật giả lập và mở điện thoại đúng phụ huynh.
- [ ] Biết chọn tháng khi xem lương, phiếu thu, báo cáo.
- [ ] Nhớ An mời học tiếp; Bình/Chi gọi hỏi thăm; Cường nhắc phí; Đặng Thu Hà chờ lớp.
- [ ] Có bước chứng minh ETL và duyệt mới gửi tin chăm sóc.
- [ ] Nói đúng phần mô phỏng: lưu trình duyệt, chưa AI thật, ngân hàng/Zalo thật hay lịch tự chạy.
- [ ] Diễn tập trọn luồng một lần rồi khôi phục trước buổi chính thức.

Tài liệu đối chiếu với mã nguồn, dữ liệu mẫu và kịch bản kiểm thử của bản 2. Nên diễn tập trên chính máy trình chiếu vì vị trí hiển thị có thể đổi theo kích thước cửa sổ.

## 17. Kịch bản rút gọn khoảng 6–8 phút

Chuẩn bị: `npm install`, `npm run dev`, mở địa chỉ Vite in ra. Chọn **Anh Minh**. Nếu đã diễn tập, vào **Cài đặt → Khôi phục dữ liệu mẫu**.

1. **Giáo viên & lương:** thêm một giáo viên môn Toán, lương 300.000 đ/buổi. Vào **Lớp học → Dự kiến**, tìm **Toán 9 · Khóa mới**: đang có **2/3 tối thiểu**, nút Mở lớp chưa bật.
2. Bấm biểu tượng thêm học viên của lớp, nhập học viên khối 9 kèm phụ huynh và số Zalo 10 chữ số. Lưu vào đúng lớp. Lớp nay **3/3**, bấm **Mở lớp**. Xem chi tiết: đã có 16 buổi, ba học viên và ba khoản học phí. Không phải nhập lại ở Tài chính.
3. Đổi người dùng sang **Nguyễn Thu Hà**. Vào **Buổi học**, giữ bật **Giả lập thời gian**. Chọn buổi đầu của **Toán 9 · Khóa mới** (mặc định ưu tiên buổi sắp tới chưa check-in). Bấm **Check-in đầu buổi**; đánh vắng học viên mới, nhập điểm nếu cần, bấm **Lưu điểm danh**. Mở **Điện thoại phụ huynh** để xem báo vắng.
4. Vẫn là giáo viên: vào **Lớp học → Toán 9 · Khóa mới → Xem chi tiết**. Thấy phải thu, đã đóng, còn nợ và **Gửi lại thông báo**, nhưng không có nút nhận tiền. Bấm gửi lại để tạo nháp chờ quản lý duyệt. Đổi **Anh Minh**, vào **Tài chính**, khoản mới nằm ở đầu danh sách. Ghi nhận thu toàn bộ hoặc một phần; bấm biểu tượng in ở phiếu thu. Điện thoại nhận xác nhận đã thu tự động.
5. Vào **Giáo viên & lương**: cô Hà có thêm một check-in. Bấm **Lập bảng lương**, thêm thưởng/khấu trừ có ghi chú nếu muốn, rồi **Duyệt lương**. Sang **Tài chính → Khoản chi** thấy lương tự sinh. Vào **Lãi lỗ & phân chia**: đối chiếu tiền thực thu, chi phí, lớp Hóa 11 lỗ, dự phòng và phần của Anh Minh/Chị Lan/Anh Tuấn.
6. Vào **Kho dữ liệu → Chạy ETL**. Mở **Phân tích**: thấy thời gian chốt dữ liệu, ba tháng tài chính, rủi ro chỉ hiện mã học viên và lý do cộng điểm. Vào **Tác tử AI → Chạy tác tử chăm sóc**; chờ khoảng 20 giây. Có đủ lời mời, nhắc phí, cảm ơn chờ lớp và việc gọi hỏi thăm. Tìm nháp **Nguyễn Minh An**, sửa một chữ rồi **Duyệt và gửi**. Tin hiện trong điện thoại. **Nhật ký hoạt động** có Tác tử AI khi tạo nháp và Anh Minh khi duyệt.

Có thể chứng minh ETL tách biệt: ghi thêm một khoản thu/chi, mở Phân tích để thấy số liệu kho vẫn giữ nguyên; bấm Chạy ETL mới thấy số liệu mới. Kho không chứa tên/số điện thoại học viên. Tác tử là mô phỏng quy tắc, không gọi AI thật.

Dạy thay: quản lý mở chi tiết lớp, chọn một buổi chưa check-in và bấm **Dạy thay**; chọn giáo viên đúng môn, không trùng lịch. Người thay mới check-in và nhận lương. Giáo viên Toán mới thêm có thể dùng cho bước này nếu lịch giáo viên khác bị trùng.
