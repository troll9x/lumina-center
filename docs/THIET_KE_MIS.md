> **Cập nhật PDF v3:** tài liệu bên dưới mô tả bản trước. Hướng dẫn hiện hành: [demo PDF v3](../HUONG_DAN_DEMO_PDF_V3.md) và [API PDF v3](API_PDF_V3.md). Quản trị hiện ở `/` hoặc `/quan-tri`; bản demo ETL cũ ở `/demo-v2`.

# Phân tích thiết kế theo phần mềm đã triển khai

Phạm vi: chế độ `/quan-tri` và `/dang-ky` cục bộ. Bản demo `/` vẫn dùng localStorage riêng. Đối chiếu `API.md`, SQL trong `server/migrations`, hàm nghiệp vụ trong `server/service.mjs` và `src/domain.ts`. Sơ đồ không coi ngân hàng, Zalo hay LLM là đã tích hợp.

## 1. Phân cấp chức năng

```mermaid
flowchart TB
 MIS[Quản trị Trung tâm Tri Thức Việt]
 MIS --> ORG[Tổ chức và hợp tác]
 ORG --> ORG1[Cơ sở - thành viên vốn/công - lịch sử sở hữu]
 ORG --> ORG2[Thỏa thuận hưởng lợi - quyết định]
 MIS --> HR[Nhân sự]
 HR --> HR1[Hồ sơ - hợp đồng - phân công]
 HR --> HR2[Check-in - lương buổi/giờ - lương cố định - duyệt/trả]
 MIS --> ENR[Tuyển sinh và học viên]
 ENR --> ENR1[Đăng ký trực tuyến - tư vấn - đầu vào]
 ENR --> ENR2[Xếp lớp - bảo lưu/nghỉ/chuyển - học lại]
 MIS --> EDU[Đào tạo]
 EDU --> EDU1[Môn - chương trình - lớp - lịch - dạy thay]
 EDU --> EDU2[Phòng/thiết bị - học bù - chuyên cần/điểm]
 MIS --> FEE[Học phí]
 FEE --> FEE1[Khoản thu khóa/tháng - QR - phiếu thu nhiều lần]
 FEE --> FEE2[Công nợ - đề nghị và duyệt điều chỉnh/hoàn tiền]
 MIS --> FIN[Tài chính]
 FIN --> FIN1[Chi - doanh thu ghi nhận - quỹ - dòng tiền]
 FIN --> FIN2[Báo cáo tháng/quý/năm - chốt phân chia]
 MIS --> SEC[Bảo mật và quản trị]
 SEC --> SEC1[Đăng nhập - quyền và cơ sở - thu hồi phiên]
 SEC --> SEC2[Audit - migration - backup/restore offline]
 MIS --> REP[Báo cáo và hỗ trợ quyết định]
 REP --> REP1[Dashboard được phân quyền - ETL - rủi ro]
 REP --> REP2[Tác tử quy tắc - nháp - duyệt vào outbox]
```

## 2. Use Case tổng thể

PlantUML dùng ký hiệu UML use case. API áp dụng quyền cụ thể, không suy diễn actor “quản lý” có mọi quyền.

```plantuml
@startuml
left to right direction
actor "Chủ sở hữu" as Owner
actor "Giám đốc" as Director
actor "Quản lý cơ sở" as Manager
actor "Kế toán" as Accountant
actor "Tuyển sinh" as Admissions
actor "Giáo viên" as Teacher
actor "Học viên / Phụ huynh" as Learner
actor "Khách đăng ký" as Visitor
rectangle "MIS cục bộ" {
 usecase "Tổ chức / quyền / backup" as Org
 usecase "Vận hành đào tạo" as Edu
 usecase "Tiếp nhận và xếp lớp" as Enrol
 usecase "Thu chi và lập lương" as Finance
 usecase "Duyệt lương / điều chỉnh" as Approve
 usecase "Check-in và điểm danh" as Attend
 usecase "Xem dữ liệu được liên kết" as Read
 usecase "Đăng ký tư vấn trực tuyến" as Enquiry
 usecase "ETL và duyệt chăm sóc" as Care
}
Owner --> Org
Owner --> Approve
Owner --> Edu
Owner --> Enrol
Owner --> Finance
Owner --> Care
Director --> Approve
Director --> Edu
Director --> Finance
Director --> Care
Manager --> Edu
Manager --> Enrol
Manager --> Finance
Accountant --> Finance
Admissions --> Enrol
Teacher --> Attend
Teacher --> Read
Learner --> Read
Visitor --> Enquiry
@enduml
```

### Use Case theo phân hệ

```plantuml
@startuml
left to right direction
actor "Chủ sở hữu" as O
actor "Giám đốc" as D
rectangle "1. Tổ chức" {
 usecase "Tạo cơ sở" as B
 usecase "Ghi vốn / công / đổi sở hữu" as M
 usecase "Lưu thỏa thuận hưởng lợi" as A
 usecase "Lưu quyết định" as Q
}
O --> B
O --> M
O --> A
O --> Q
D --> A
D --> Q
@enduml
```

```plantuml
@startuml
actor "Điều hành cơ sở" as M
actor "Kế toán" as A
actor "Chủ sở hữu / Giám đốc" as D
actor "Giáo viên" as T
rectangle "2. Nhân sự" {
 usecase "Tiếp nhận hồ sơ / hợp đồng" as H
 usecase "Chốt check-in theo thù lao" as C
 usecase "Lập lương / phụ cấp / khấu trừ" as P
 usecase "Duyệt tạo khoản chi" as V
 usecase "Xác nhận trả lương" as Pay
}
M --> H
T --> C
A --> P
M --> P
D --> V
A --> Pay
@enduml
```

```plantuml
@startuml
actor "Khách" as V
actor "Tuyển sinh / Điều hành" as A
rectangle "3. Tuyển sinh và học viên" {
 usecase "Đăng ký tư vấn có đồng ý" as E
 usecase "Tiếp nhận / cập nhật tư vấn" as C
 usecase "Lưu đầu vào và hồ sơ" as S
 usecase "Xếp lớp / đăng ký lại" as P
 usecase "Bảo lưu / nghỉ / chuyển / tiếp tục" as L
}
V --> E
A --> C
A --> S
A --> P
A --> L
@enduml
```

```plantuml
@startuml
actor "Điều hành cơ sở" as M
actor "Giáo viên được giao" as T
rectangle "4. Đào tạo" {
 usecase "Môn / chương trình / lớp dự kiến" as C
 usecase "Mở lớp đủ ngưỡng" as O
 usecase "Xếp phòng / thiết bị" as R
 usecase "Đổi ngày / học bù / dạy thay" as L
 usecase "Điểm danh và điểm" as A
}
M --> C
M --> O
M --> R
M --> L
T --> A
@enduml
```

```plantuml
@startuml
actor "Kế toán / Điều hành" as A
actor "Chủ sở hữu / Giám đốc khác người tạo" as D
rectangle "5. Học phí" {
 usecase "Lập học phí khóa / tháng" as I
 usecase "Tạo QR từ cấu hình nhận tiền" as Q
 usecase "Xác nhận tiền nhận và lập phiếu" as P
 usecase "Đề nghị điều chỉnh / hoàn" as R
 usecase "Duyệt điều chỉnh" as V
 usecase "Kiểm tra idempotency" as K
}
A --> I
A --> Q
A --> P
A --> R
D --> V
P ..> K : <<include>>
V ..> K : <<include>>
@enduml
```

```plantuml
@startuml
actor "Kế toán / Điều hành" as A
actor "Chủ sở hữu / Giám đốc" as O
rectangle "6. Tài chính" {
 usecase "Ghi chi và nguồn chi" as E
 usecase "Ghi nhận doanh thu dịch vụ" as R
 usecase "Kiểm kê quỹ" as C
 usecase "Báo cáo theo kỳ" as B
 usecase "Chốt phân chia theo thỏa thuận" as D
}
A --> E
A --> R
A --> C
A --> B
O --> D
@enduml
```

```plantuml
@startuml
actor "Người dùng" as U
actor "Chủ sở hữu" as O
rectangle "7. Bảo mật" {
 usecase "Đăng nhập / đăng xuất / đổi mật khẩu" as L
 usecase "Cấp / thu hồi grant theo cơ sở" as G
 usecase "Sao lưu DB" as B
 usecase "Kiểm tra phiên, CSRF và quyền" as C
}
U --> L
O --> G
O --> B
G ..> C : <<include>>
B ..> C : <<include>>
@enduml
```

```plantuml
@startuml
actor "Điều hành" as M
actor "Người dùng được cấp quyền" as U
rectangle "8. Dashboard / hỗ trợ quyết định" {
 usecase "Xem dữ liệu đúng phạm vi" as D
 usecase "Chạy ETL" as E
 usecase "Xem rủi ro có căn cứ" as R
 usecase "Chạy tác tử quy tắc" as A
 usecase "Sửa / duyệt nháp vào hàng đợi" as V
}
U --> D
M --> E
M --> R
M --> A
M --> V
@enduml
```

## 3. Activity Diagram — mở lớp và điều chỉnh tiền

```mermaid
flowchart TD
 Start([Đăng ký]) --> Auth[Kiểm tra phiên và quyền cơ sở]
 Auth --> Valid{Hồ sơ / khối / sĩ số hợp lệ?}
 Valid -- Không --> Error[Rollback và báo lỗi]
 Valid -- Có --> Enrol[Thêm đăng ký]
 Enrol --> Planned{Lớp dự kiến?}
 Planned -- Có --> Wait[Danh sách chờ]
 Wait --> Enough{Đủ ngưỡng và quản lý mở?}
 Enough -- Chưa --> End([Chờ tuyển sinh])
 Enough -- Có --> Conflict{Trùng lịch giáo viên?}
 Conflict -- Có --> Error
 Conflict -- Không --> Sessions[Sinh buổi và chuyển đăng ký đang học]
 Sessions --> Invoice[Tạo khoản phải thu theo chế độ khóa/tháng]
 Planned -- Không --> Invoice
 Invoice --> Commit[State + projection + request + audit cùng COMMIT]
 Commit --> Finish([Hoàn tất])
```

```mermaid
flowchart TD
 Request([Đề nghị hoàn/giảm/tăng]) --> Store[Lưu pending và lý do]
 Store --> Reviewer{Chủ sở hữu/giám đốc khác người tạo?}
 Reviewer -- Không --> Deny[Từ chối thao tác]
 Reviewer -- Có --> Validate{Phiếu gốc và giới hạn còn hợp lệ?}
 Validate -- Không --> Rollback[Rollback, giữ pending]
 Validate -- Có --> Decision{Duyệt?}
 Decision -- Không --> Reject[Ghi rejected và người chịu trách nhiệm]
 Decision -- Có --> Apply[Thêm hoàn tiền hoặc đổi khoản phải thu]
 Apply --> Audit[approved + audit + chống lặp cùng transaction]
 Audit --> End([Không xóa phiếu thu gốc])
```

## 4. Sequence Diagram

### Đăng ký trực tuyến

```mermaid
sequenceDiagram
 actor PH as Phụ huynh
 participant UI as EnquiryForm
 participant API as Node API
 participant DB as SQLite
 PH->>UI: Mở liên kết cơ sở
 UI->>API: GET enquiry-info
 API->>DB: Kiểm tra đã bật tiếp nhận
 API-->>UI: Tên cơ sở hoặc 404
 PH->>UI: Nhập nhu cầu, đồng ý liên hệ
 UI->>API: POST enquiries
 API->>API: Origin, rate limit, validation
 API->>DB: INSERT public_enquiries và consent_at
 API-->>UI: 201 đã tiếp nhận
 Note over API,DB: Chưa tự xếp lớp, chưa tạo học phí
```

### Xếp lớp

```mermaid
sequenceDiagram
 actor NV as Tuyển sinh
 participant UI as ServerApp
 participant API as Node API
 participant Service as service + applyAction
 participant DB as SQLite
 NV->>UI: Chọn học viên và lớp
 UI->>API: POST actions(enroll), key + CSRF
 API->>API: Phiên, grant, quyền enroll
 API->>Service: execute(branch, actor, payload, key)
 Service->>DB: BEGIN IMMEDIATE, tra key
 Service->>DB: Đọc AppState của cơ sở
 Service->>Service: Kiểm tra khối, trạng thái, trùng đăng ký, sĩ số
 Service->>Service: Xếp lớp; nếu đang mở tạo học phí
 Service->>DB: State + invoice_index + audit + request
 Service->>DB: COMMIT
 API-->>UI: value và revision
 UI->>API: GET state được phân quyền
```

### Thu học phí

```mermaid
sequenceDiagram
 actor KT as Kế toán
 participant UI as ServerApp
 participant API as Node API
 participant Domain as applyAction
 participant DB as SQLite
 KT->>UI: Xác nhận chứng từ thực nhận
 UI->>API: payment(invoiceId,amount,method,reference), key
 API->>API: Quyền và CSRF
 API->>DB: BEGIN IMMEDIATE, kiểm tra key/reference
 alt Key cùng nội dung đã commit
  DB-->>API: Kết quả phiếu trước
 else Chưa có
  API->>Domain: Kiểm tra số tiền và công nợ
  Domain-->>API: State có phiếu thu và nội dung xác nhận
  API->>DB: State + receipt + reference + outbox + audit + key
  API->>DB: COMMIT
 end
 API-->>UI: Mã phiếu thu
 Note over API,DB: Lỗi bất kỳ trước commit đều rollback
 Note over DB: Outbox chưa cấu hình, chưa gửi ra ngoài
```

### QR chuyển khoản

```mermaid
sequenceDiagram
 actor NV as Người dùng được quyền xem khoản thu
 participant UI as PaymentTools
 participant API as Node API
 participant QR as VietQR.io
 NV->>UI: Chọn khoản thu
 UI->>API: GET state (đã lọc quyền)
 API-->>UI: Cấu hình ngân hàng và công nợ
 NV->>UI: Bấm tạo QR, biết dữ liệu gửi tới dịch vụ ảnh
 UI->>QR: GET ảnh (BIN, tài khoản, số tiền, mã khoản thu)
 QR-->>UI: Ảnh QR hoặc lỗi dịch vụ
 Note over UI,API: Không có mutation thanh toán từ việc tạo/quét QR
 Note over NV,API: Chỉ kế toán/điều hành xác nhận thực nhận qua payment
```

## 5. Class Diagram — mô hình nghiệp vụ tái sử dụng

```mermaid
classDiagram
 class AppState {
  version: 2
  ops: Operations
  warehouse: Warehouse
 }
 class Operations {
  revision: number
  students: Student[]
  courses: Course[]
  receipts: Receipt[]
  refunds: Refund[]
 }
 class Student {
  id: string
  name: string
  parent: string
  grade: number
 }
 class Course {
  id: string
  teacherId: string
  billingMode: string
  price: number
  sessions: number
 }
 class Enrollment {
  id: string
  status: string
 }
 class Invoice {
  id: string
  period: string
  amount: number
 }
 class Receipt {
  id: string
  amount: number
  method: string
 }
 class Lesson {
  id: string
  date: string
  teacherId: string
 }
 class Checkin {
  id: string
  rate: number
 }
 class Payroll {
  id: string
  checkinIds: string[]
  status: string
 }
 AppState *-- Operations
 Student "1" --> "*" Enrollment
 Course "1" --> "*" Enrollment
 Enrollment "1" --> "*" Invoice
 Invoice "1" --> "*" Receipt
 Course "1" --> "*" Lesson
 Lesson "1" --> "0..1" Checkin
 Payroll "1" --> "*" Checkin
```

Student/Course/... là các đối tượng trong JSON `branch_state`, không phải các bảng SQL giả định. Mỗi invoice được projection sang SQL; một đăng ký có nhiều invoice khi thu theo tháng. Khóa chống lặp projection enrollment có thêm kỳ tháng khi có `Invoice.period`.

## 6. ERD — các bảng SQLite thực tế

```mermaid
erDiagram
 branches ||--|| branch_state : stores
 branches ||--o{ grants : scopes
 accounts ||--o{ grants : receives
 accounts ||--o{ sessions : authenticates
 branches ||--o{ invoice_index : contains
 invoice_index ||--o{ receipt_index : references
 receipt_index ||--o{ payment_references : identifies
 branches ||--o{ requests : deduplicates
 accounts ||--o{ requests : submits
 branches ||--o{ audit_log : audits
 accounts ||--o{ audit_log : performs
 branches ||--o{ records : stores
 branches ||--o{ adjustments : contains
 invoice_index ||--o{ adjustments : adjusts
 accounts ||--o{ adjustments : requests_and_approves
 records ||--o{ staff_payrolls : contract
 branches ||--o{ staff_payrolls : pays
 records ||--o{ lesson_rooms : room
 branches ||--o{ lesson_rooms : books
 branches ||--o{ public_enquiries : receives
 records o|--o{ public_enquiries : converted_to
 branches ||--o{ outbox : queues
 branches ||--o{ payroll_expense_index : constrains
 branches { string id PK }
 accounts { string id PK string email UK string password_hash }
 grants { string account_id PK,FK string branch_id PK,FK string role string teacher_id string student_id }
 branch_state { string branch_id PK,FK int revision string data_JSON }
 invoice_index { string branch_id PK,FK string id PK string enrollment_id int amount }
 receipt_index { string branch_id PK,FK string id PK string invoice_id FK int amount string data_JSON }
 records { string id PK string branch_id FK string kind string data_JSON string created_by FK }
 staff_payrolls { string id PK string branch_id FK string contract_id FK string staff_id string period int total string status }
```

Các PK/FK và CHECK chi tiết nằm trong migration. `teacher_id`, `student_id`, `lesson_id`, `staff_id` tham chiếu đối tượng JSON nên validation diễn ra ở service, chưa có FK SQL cho tất cả thực thể nghiệp vụ. Không mô tả đây là schema nghiệp vụ chuẩn hóa hoàn toàn. Audit và receipt_index có trigger chặn UPDATE/DELETE; records lưu phiên bản mới cho vốn và tư vấn. `schema_migrations` độc lập, ghi tên script đã áp dụng.

## 7. Data Flow Diagram

```mermaid
flowchart LR
 PH[Phụ huynh] -->|Đăng ký + đồng ý| P1[Tiếp nhận công khai]
 P1 --> D1[(public_enquiries)]
 NV[Tuyển sinh] -->|Tiếp nhận, tư vấn, hồ sơ| P2[Quản lý học viên và đăng ký]
 D1 --> P2
 P2 --> D2[(branch_state + records)]
 GV[Giáo viên] -->|Check-in, chuyên cần, điểm| P3[Vận hành đào tạo]
 P3 --> D2
 KT[Kế toán] -->|Chứng từ thu, chi, ghi nhận| P4[Tài chính và kiểm soát duyệt]
 D2 --> P4
 P4 --> D3[(invoice/receipt/reference/adjustments)]
 P4 --> D2
 D2 -->|ETL có chủ đích| P5[Kho đã tách nhận diện trực tiếp]
 P5 --> P6[Phân tích và tác tử quy tắc]
 P6 -->|Đề xuất| QL[Quản lý]
 QL -->|Duyệt| P7[Hàng đợi thông báo]
 P7 --> D4[(outbox chưa cấu hình kênh)]
 P2 --> D5[(audit_log)]
 P3 --> D5
 P4 --> D5
```

## 8. Component Diagram

```mermaid
flowchart TB
 subgraph Browser[Trình duyệt]
  Auth[Auth / EnquiryForm]
  Manage[ServerApp + forms + bảng nghiệp vụ]
  Demo[App + StoreProvider demo]
  LS[(localStorage demo)]
  Demo --> LS
 end
 subgraph Node[Modular monolith]
  HTTP[app.mjs - route, Origin, CSRF, session]
  Security[security.mjs - hash, RBAC, grants]
  Service[service.mjs - scope, transaction, nghiệp vụ mở rộng]
  Domain[domain.ts + finance.ts]
  Intelligence[warehouse.ts + agent.ts]
  Repo[database.mjs + migrations]
  HTTP --> Security
  HTTP --> Service
  Service --> Domain
  Service --> Intelligence
  Service --> Repo
 end
 Auth --> HTTP
 Manage --> HTTP
 Repo --> SQLite[(SQLite WAL)]
 Manage -.->|Chỉ sau nút tạo QR| External[VietQR.io tạo ảnh]
```

Không có Notification Service bên ngoài đang chạy. Outbox là điểm nối cho adapter tương lai; không vẽ một worker đã gửi tin thành công.

## 9. Deployment Diagram — môi trường đã kiểm tra

```mermaid
flowchart LR
 subgraph Windows[Máy Windows của người vận hành]
  Browser[Chrome hoặc trình duyệt khác]
  subgraph Dev[npm run dev]
   Vite[Vite 127.0.0.1:5174]
   API[Node 127.0.0.1:3040]
  end
  DB[(data/tri-thuc-viet.sqlite + WAL)]
  Backup[(File backup người quản trị tải)]
  Browser --> Vite
  Vite -->|Proxy /api| API
  API --> DB
  API -->|SQLite backup API| Backup
 end
 Browser -.->|HTTPS, sau thao tác tạo QR| QR[VietQR.io]
```

Sau build, `npm start` dùng một tiến trình Node phục vụ `dist` và API trên 3040; không cần Vite. Hệ thống chỉ bind loopback, chưa mở Internet. Không có production deployment trong đợt này. TLS, tên miền, reverse proxy, backup tự động ngoài máy, giám sát, DB encryption và kiểm thử tải là công việc trước vận hành thực tế; chưa đánh dấu hoàn thành.
