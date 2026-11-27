> **Cập nhật PDF v3:** tài liệu bên dưới mô tả bản trước. Hướng dẫn hiện hành: [demo PDF v3](../HUONG_DAN_DEMO_PDF_V3.md) và [API PDF v3](API_PDF_V3.md). Quản trị hiện ở `/` hoặc `/quan-tri`; bản demo ETL cũ ở `/demo-v2`.

# API quản trị cục bộ — phiên bản 2.1

Backend: `server/app.mjs`, mặc định `127.0.0.1:3040`; Vite proxy `/api`. JSON UTF-8, giới hạn 1 MiB. Không dùng token trong localStorage. Các route chưa liệt kê không tồn tại; không có API xóa giao dịch.

## Xác thực và phạm vi

- `GET /api/status`: cần thiết lập lần đầu hay không, danh sách tên vai trò, không trả dữ liệu cá nhân.
- `POST /api/setup`: chỉ khi DB chưa có tài khoản. Body `name,centerName,address,legalForm,email,password`. Tạo chủ sở hữu, một cơ sở và trạng thái nghiệp vụ trống trong cùng transaction.
- `POST /api/login`: `email,password`. Mật khẩu scrypt + salt riêng. Trả `csrf`, đặt cookie `ttv_session` HttpOnly, SameSite Strict, hạn 8 giờ; DB chỉ lưu hash token.
- `GET /api/me`: tài khoản hiện tại, cơ sở được cấp, vai trò mỗi cơ sở và CSRF.
- `POST /api/logout`: thu hồi phiên hiện tại.
- `POST /api/password`: `oldPassword,password`; đổi và thu hồi mọi phiên của tài khoản.

Mọi POST phải có Origin trong allowlist; POST cần phiên phải có `X-CSRF-Token` đúng. Không bật CORS wildcard. Login/setup giới hạn 10 lần thử thất bại/15 phút/địa chỉ trong bộ nhớ tiến trình; chưa phải giải pháp rate limit phân tán.

## Cơ sở, tài khoản, sao lưu

| Method / path                                    | Body / kết quả                                                               | Quyền                       |
| ------------------------------------------------ | ---------------------------------------------------------------------------- | --------------------------- |
| POST `/api/branches`                             | `name,address,legalForm`; cơ sở mới trống                                    | Chủ sở hữu                  |
| GET `/api/branches/:branch/state?period=YYYY-MM` | Snapshot được lọc theo quyền, bảng bổ sung, báo cáo, quyền thao tác          | Có grant tại cơ sở          |
| POST `/api/branches/:branch/accounts`            | `name,email,password,role,teacherId?,studentId?`                             | Chủ sở hữu cơ sở            |
| POST `/api/branches/:branch/grants`              | `accountId,role,teacherId?,studentId?`; gán/cập nhật quyền, thu hồi phiên cũ | Chủ sở hữu cơ sở            |
| POST `/api/branches/:branch/revoke`              | `accountId`; bỏ grant cơ sở và thu hồi phiên, giữ hồ sơ                      | Chủ sở hữu cơ sở            |
| POST `/api/backup`                               | Tải SQLite snapshot nhất quán của toàn hệ thống                              | Tài khoản có vai chủ sở hữu |
| POST `/api/branches/:branch/admissions-settings` | `enabled: "true" hoặc "false"`                                               | Chủ sở hữu cơ sở            |

Kỳ báo cáo còn nhận `YYYY` hoặc `YYYY-Q1` đến `YYYY-Q4`. Công nợ là số dư hiện tại; thực thu/chi phí/doanh thu/dòng tiền theo kỳ. Chủ sở hữu có quyền tải backup toàn hệ thống; đây là quyền quản trị hệ thống, không dùng vai này cho quản lý chi nhánh. Không có endpoint tự sửa/xóa tài khoản chủ sở hữu đang đăng nhập.

## Nghiệp vụ có idempotency

`POST /api/branches/:branch/actions`

Headers: `Content-Type: application/json`, `X-CSRF-Token`, `Idempotency-Key` từ 16–100 ký tự.

```json
{
  "action": "payment",
  "payload": {
    "invoiceId": "MÃ_KHOẢN_THU_THỰC_TẾ",
    "amount": 100000,
    "method": "Chuyển khoản",
    "reference": "MÃ_GIAO_DỊCH_ĐÃ_ĐỐI_CHIẾU"
  }
}
```

Kết quả `{value,revision}`. Cùng tài khoản/cơ sở/key và cùng body trả lại kết quả đã commit; cùng key khác body bị từ chối. Ghi state, projection, outbox, audit, kết quả request trong cùng `BEGIN IMMEDIATE`/COMMIT. Lỗi rollback toàn bộ. Mã ngân hàng độc nhất theo cơ sở, kể cả khi request key khác. Tiền mặt không thể tự nhận diện hai phiếu khác nhau là một giao dịch thực tế; nhân viên phải đối chiếu chứng từ. Không có đối soát tự động khi chưa có nhà cung cấp.

| Nhóm action                                                          | Payload chính                                                                      |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `student`, `enroll`, `studentStatus`                                 | Hồ sơ học viên/phụ huynh, lớp; hoặc id/status/reason                               |
| `teacher`                                                            | name, subjectIds, rate, phone                                                      |
| `addSubject`, `subject`                                              | name/price hoặc id/price                                                           |
| `course`                                                             | name,subjectId,teacherId,grade,days,time,sessions,capacity,price,start,billingMode |
| `openCourse`, `substitute`                                           | id lớp; hoặc lessonId/teacherId/note                                               |
| `checkin`, `attendance`                                              | lessonId; hoặc lessonId/records[{studentId,status,score}]                          |
| `payment`                                                            | invoiceId,amount,method,reference khi chuyển khoản                                 |
| `billMonth`                                                          | courseId,period,due; lập các khoản chưa có trong tháng cho đăng ký đang học        |
| `adjustment`                                                         | invoiceId,kind(refund/discount/increase),amount,reason,receiptId khi hoàn          |
| `approveAdjustment`, `rejectAdjustment`                              | id; không được là người tạo yêu cầu                                                |
| `createPayroll`, `approvePayroll`, `payPayroll`                      | teacherId/month/adjustment/note; id; id/method                                     |
| `createStaffPayroll`                                                 | contractId,period,allowance,deduction,note                                         |
| `approveStaffPayroll`, `payStaffPayroll`                             | id; id/method                                                                      |
| `expense`                                                            | category,amount,date,description,method                                            |
| `lifecycle`                                                          | enrollmentId,event(suspend/resume/withdraw/transfer),reason,courseId nếu chuyển    |
| `reschedule`, `bookRoom`                                             | lessonId/date/reason; lessonId/roomId                                              |
| `member`, `memberChange`                                             | Họ tên/loại/vốn/sở hữu/trách nhiệm; memberId/capital/ownership/reason              |
| `agreement`, `decision`                                              | name,effective,terms; thỏa thuận thêm benefits[{memberId,percent}]                 |
| `staff`, `contract`, `work`, `completeWork`                          | Hồ sơ nhân sự; thù lao/thời hạn; phân công; id công việc được giao để hoàn thành   |
| `lead`, `leadUpdate`, `assessment`                                   | Hồ sơ tư vấn; leadId/stage/notes; studentId/score/date/recommendation              |
| `enquiryConvert`                                                     | enquiryId của cơ sở, chưa tiếp nhận                                                |
| `program`, `room`, `equipment`                                       | Nội dung/số buổi; vị trí/sức chứa; phòng/số lượng/tình trạng                       |
| `bank`                                                               | name,bankCode (BIN 6 số),accountNumber,accountName                                 |
| `recognition`                                                        | name,invoiceId,amount,date,basis; không vượt học phí hiện hành                     |
| `reconciliation`                                                     | name,date,counted,notes; lưu giá trị sổ, thực kiểm và chênh lệch                   |
| `distribution`                                                       | name,period,notes; lấy thỏa thuận có hiệu lực, chốt một lần/tháng                  |
| `etl`, `agent`                                                       | Không cần tham số; chỉ dùng dữ liệu thực đã nhập                                   |
| `saveDraft`, `approveDraft`, `skipDraft`, `completeTask`, `reminder` | id/content; id; id; id; invoiceId                                                  |
| `settings`                                                           | discountRate,reserveRate                                                           |

`billingMode=course`: tổng số buổi × đơn giá; `month`: số buổi đã xếp lịch trong tháng × đơn giá, khi vào lớp/mở lớp tạo tháng đầu, các tháng tiếp theo phải lập bằng `billMonth`. Không tính học phí trọn khóa thêm một lần nữa. Chưa có học phí cố định tháng không phụ thuộc số buổi, hoặc gói mua tùy chọn một số buổi ngoài lịch.

Check-in thật chỉ hôm nay, không cho `simulate:true`. Hợp đồng giờ tính thời lượng lịch buổi × đơn giá giờ và chốt vào check-in. Hợp đồng cố định dùng bảng riêng theo tháng, phân bổ ngày lịch có hiệu lực, thưởng/phụ cấp và khấu trừ; chặn tạo đồng thời bảng theo buổi. Duyệt tạo chi phí, trả lương cập nhật nguồn chi. Chưa xử lý thuế/TNCN/BHXH.

## Tiếp nhận công khai

- `GET /api/enquiry-info?branch=...`: chỉ tên cơ sở nếu đã bật tiếp nhận.
- `POST /api/enquiries`: branchId,applicant,guardian,phone,message,consent=true. Không yêu cầu tài khoản; giới hạn 5 lần/15 phút/địa chỉ, lưu thời điểm đồng ý. Không trả danh sách hoặc nội dung cá nhân ra công khai.
- Giao diện `/dang-ky?co-so=...`; nhân viên tiếp nhận bằng `enquiryConvert`, rồi theo dõi tiến trình tư vấn bằng các phiên bản `leadUpdate`.

## Ma trận quyền

Nguồn thực thi chính xác: `server/security.mjs`; API kiểm tra trước khi nạp/sửa dữ liệu.

| Vai trò          | Phạm vi                                                                                                                     |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------- |
| owner            | Toàn nghiệp vụ của cơ sở được cấp; thành viên/vốn; tài khoản; cấp quyền; tạo cơ sở; backup toàn hệ thống                    |
| director         | Điều hành cơ sở được cấp, duyệt lương/điều chỉnh, thỏa thuận và phân chia; không quản lý tài khoản/vốn sở hữu               |
| branch_manager   | Đào tạo, học viên, nhân sự, thu/chi và lập lương; không duyệt lương/hoàn tiền nhạy cảm                                      |
| accountant       | Thu/chi, lập và trả lương đã duyệt, đề nghị điều chỉnh, ghi doanh thu/đối soát; không tự duyệt điều chỉnh                   |
| admissions       | Hồ sơ học viên, xếp lớp/vòng đời, tư vấn, đầu vào, công việc; không đọc hóa đơn/phiếu thu hoặc báo cáo tài chính            |
| teacher          | Lớp và học viên được phân công, công nợ lớp chỉ xem, lương/check-in riêng; check-in/điểm danh đúng người, tạo nháp nhắc phí |
| student / parent | Học viên được liên kết với grant, lịch/lớp/điểm/học phí liên quan; không sửa nghiệp vụ                                      |

Một tài khoản có một vai trò và một liên kết học viên/giáo viên tại mỗi cơ sở. Chưa có liên kết một phụ huynh tới nhiều con trong cùng grant. Không có thao tác tài chính ở vai học viên/phụ huynh. Không cấp owner cho người chỉ cần quản lý một chi nhánh.

## Mã trạng thái và tích hợp

200/201: thành công; 400: kiểm tra dữ liệu/ràng buộc nghiệp vụ; 401: chưa có phiên; 403: nguồn/CSRF/quyền; 404: route hoặc tiếp nhận công khai không tồn tại; 409: thiết lập lần đầu đã thực hiện; 413: quá dung lượng; 415: sai Content-Type; 429: giới hạn thử.

Thông báo thực được lưu vào `outbox.status=pending_configuration`. Duyệt không đồng nghĩa gửi ra ngoài. Chưa có worker gửi hay callback nhà cung cấp. Không có API webhook thanh toán giả.

QR dùng tài khoản thật do người quản lý nhập và chỉ tạo ảnh khi người dùng bấm nút. Thông tin tài khoản, số tiền, mã khoản thu được gửi tới dịch vụ tạo ảnh, không gửi tên học viên. Cú pháp đối chiếu [tài liệu Quick Link của VietQR.io](https://www.vietqr.io/qr-dong). Chưa kiểm chứng giao dịch ngân hàng thật; không dùng việc tải ảnh thành công làm xác nhận thanh toán.
