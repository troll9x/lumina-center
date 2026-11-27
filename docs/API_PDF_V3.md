# API bổ sung — PDF v3

Kế thừa xác thực, setup, multi-branch, accounts/grants, CSRF, backup và các nghiệp vụ đã mô tả trong [API v2.1](API.md). Tất cả quyền được kiểm tra ở backend. Migration `005_presentation_v3.sql` chỉ thêm bảng/cột, không xóa dữ liệu nghiệp vụ cũ.

## Đường dẫn và cách gọi

`GET /api/branches/:branchId/state` thêm đối tượng `presentation` cho vai trò có quyền tài chính: `analysis`, `profitPeriods` (có allocations, confirmations và history), `locks`, `reopenRequests`, `contributions`, `evidence` (metadata), `bankRows`. Giáo viên/học viên/phụ huynh không nhận đối tượng tài chính toàn cơ sở. `state.warehouse=null`. Vai trò và cơ sở vẫn lọc dữ liệu như trước.

Mọi lệnh dưới đây dùng `POST /api/branches/:branchId/actions` với JSON `{ "action": "...", "payload": {...} }`, cookie phiên, header `X-CSRF-Token` và `Idempotency-Key` 16–100 ký tự. Gửi lại cùng khóa/nội dung trả lại kết quả cũ; cùng khóa khác nội dung bị từ chối. Body action tối đa 5 MiB; ảnh tối đa 3 MiB.

| action | payload chính | Quyền |
| --- | --- | --- |
| loadPdfDemo | `password` (12–128 ký tự) | owner, cơ sở hoàn toàn trống, email mẫu chưa tồn tại |
| linkMember | `memberId, accountId, teacherId?` | owner; tài khoản thuộc cơ sở, giáo viên hợp lệ |
| contribution | `memberId, kind:capital/labor, amount, percent, date, terms` | owner/director; nhật ký thêm mới |
| guardianConsent | `studentId, guardian, consent:yes/no, channel:zalo/sms/paper, purpose` | điều hành/admissions |
| prepareDistribution | `period:YYYY-MM` | owner/director; có thỏa thuận hiệu lực, mọi thành viên liên kết tài khoản |
| confirmShare | `id` mã kỳ, `note` | owner/director, chỉ allocation của chính account đang đăng nhập |
| refreshDistribution | `id` mã kỳ | owner và đúng signer; kỳ chưa chốt hoặc đã được mở sổ; tăng revision, lưu snapshot mới |
| finalizeDistribution | `id` mã kỳ | owner và đúng signer; đủ xác nhận revision hiện tại, thu chi/dự phòng không thay đổi |
| lockPeriod | `period, reason` | owner và đúng signer; không kỳ tương lai, không phương án chia đang chờ |
| requestReopen | `period, reason` | điều hành/accountant; kỳ đang khóa, không trùng đề nghị chờ |
| approveReopen | `id` mã đề nghị | owner và đúng signer |
| attachEvidence | `expenseId, filename, mime, base64` | điều hành/accountant; expense tồn tại, kỳ chưa khóa |
| importBankStatement | `rows:[{reference,date,amount,description}]`, 1–300 dòng | điều hành/accountant; tạo đề xuất, chưa ghi thu |
| postBankMatch | `id` mã dòng sao kê | điều hành/accountant; đã khớp, chưa ghi thu, chưa dùng reference, kỳ chưa khóa |
| careSchedule | `enabled:yes/no` | điều hành, bật/tắt lịch tuần theo cơ sở |
| agent | `{}` | điều hành; phân tích trực tiếp, chỉ tạo nháp/công việc |

`GET /api/branches/:branchId/evidence/:evidenceId` trả bytes đúng MIME, `private, no-store`, `nosniff`, yêu cầu cookie và quyền `attachEvidence`. ID của cơ sở khác không lấy được ảnh. Không có endpoint công khai ảnh hoặc xóa giao dịch.

API `etl` và `distribution` cũ bị từ chối (403) trong quản trị. Dùng `prepareDistribution/confirmShare/finalizeDistribution`. Bản localStorage `/demo-v2` độc lập, không gọi các API này.

## Sao kê và QR

Mã đối soát được tạo duy nhất từ ID khoản phải thu: `TTV` + 20 ký tự chữ/số cuối của ID, in hoa (`transferReference`). Nội dung phải chứa nguyên mã, không dính thêm chữ/số ở đầu/cuối. Một dòng chỉ khớp khi đúng một khoản thu và số tiền không vượt nợ hiện tại. Duyệt kiểm tra lại nợ qua nghiệp vụ payment trong transaction. Mã giao dịch ngân hàng duy nhất theo cơ sở, dùng chung với payment chuyển khoản nhập tay. Trùng reference khác nội dung bị từ chối; nhập lại nguyên dòng không nhân đôi.

Đây là nhập sao kê đã được con người kiểm tra, **không phải webhook có chữ ký hay API ngân hàng thật**.

## Khóa kỳ, phân chia và nháp

Kỳ khóa chặn ghi/sửa giao dịch liên quan các ngày của phiếu thu/chi, bảng lương, điều chỉnh, check-in/điểm danh, đổi lịch/xếp phòng, phát sinh phí và chuyển lớp. Kiểm tra nằm trong transaction trước ghi. Đối với chuyển khoản sao kê và chứng từ, kiểm tra theo ngày dòng sao kê/khoản chi. Duyệt mở lại không xóa lịch sử khóa hoặc nhật ký đề nghị.

`profit_revisions` giữ snapshot các lần tính; `profit_confirmations` khóa chính `(period_id,member_id,revision)`. Chốt không thực hiện thanh toán. Giá trị phân chia dựa trên thực thu thuần − chi phí, trừ dự phòng phần lãi dương. Tính lại sau mở sổ chuyển về trạng thái chờ và yêu cầu xác nhận lại.

Nháp trình duyệt dùng khóa `ttv-v3-offline:<account>:<branch>`; chỉ cash payment và attendance. Payment giữ ngày thu tại lúc lưu nháp; sync giữ nguyên khóa idempotency. Nháp chỉ bị bỏ sau API thành công hoặc người dùng chủ động bỏ. API lỗi nghiệp vụ không tự chuyển thành nháp mới.

## Lịch hằng tuần

`weeklyCare.mjs` chạy trong entrypoint `node server/app.mjs` (`npm start` và API con của `npm run dev`). Mỗi phút kiểm tra cơ sở bật lịch, lấy tuần bắt đầu thứ Hai theo `Asia/Ho_Chi_Minh`, thực hiện agent bằng signer có vai trò điều hành đang hoạt động. `care_runs` và khóa request cố định ngăn chạy lại khi restart. Nếu lần ghi run lỗi sau khi agent thành công, retry cùng idempotency key không tạo thêm dữ liệu.

Mặc định tắt. `createApp` dùng trong kiểm thử không tự tạo timer. Không có gửi ra ngoài hay thay khoản học phí trong scheduler. Máy chủ tắt thì không có lịch chạy; lúc bật lại chỉ chạy tuần hiện tại.

## Vận hành và dữ liệu

Migration cho cơ sở cũ chọn signer từ tài khoản owner sớm nhất; kiểm tra lại danh tính/chỉ định trước khi dùng thực tế. Không cho rằng trường này chứng minh tư cách pháp lý. Các file DB/backup và ảnh trong DB không được commit vào Git. Dùng backup snapshot/restore của bản trước; ảnh chứng từ nằm trong backup SQLite. Hệ thống chưa có HTTPS public, mã hóa DB at rest hoặc sao lưu ngoài máy tự động.
