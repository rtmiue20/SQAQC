# KẾ HOẠCH KIỂM THỬ (TEST PLAN v1.0), MA TRẬN TRUY VẾT (RTM) & BIÊN BẢN INSPECTION

- **Dự án:** **LotusShop B2A2C** (Hệ sinh thái Thương mại Sản phẩm Sen & Thiên nhiên)
- **Chuẩn tham chiếu:** IEEE 829 / ISO/IEC/IEEE 29119 & ISTQB Foundation/Advanced
- **Nhóm thực hiện:** Nhóm 09 – Học phần SQA & QC (UEH)
- **Phê duyệt bởi:** Nguyễn Văn Minh Triều (`31241027455` – QA Lead / Moderator)

---

## 1. Mục tiêu & Chiến lược Kiểm thử Hai Giai đoạn

Để tối ưu nguồn lực và đảm bảo minh chứng định lượng cho quy trình Đảm bảo & Kiểm soát Chất lượng Phần mềm:
1. **Giai đoạn 1 – Kiểm thử trên phiên bản nền sơ khởi (`Release v1.0 Beta`, nhánh `master`, Tag `v1.0.0-beta`, commit `529b622`)**:
   - Thực thi kiểm định đa tầng (phân tích tĩnh CFG/McCabe, kiểm thử hộp đen EP/BVA, đối chiếu OWASP API Top 10:2023, JUnit/Newman) nhằm phát hiện và ghi nhận các khiếm khuyết tồn đọng ban đầu (**6 lỗi nghiệp vụ `SQA-BUG-01..06`** và **10 lỗ hổng phân quyền/bảo mật `DEF-AC-001..010`**).
2. **Giai đoạn 2 – Kiểm thử Xác nhận (Retest) & Hồi quy trên phiên bản cải tiến (`Release v2.0`, nhánh `v2.0-production`, Tag `v2.0.0` `da3cfc4` → HEAD `c9c8994`)**:
   - Áp dụng toàn bộ bản vá nghiệp vụ B2A2C + kiến trúc **Spring Security 6 + JWT + RBAC 4 vai trò**, xác nhận đóng **16/16 khiếm khuyết đã ghi nhận (Defect Closure Rate = 100%)** và chạy lại toàn bộ JUnit MockMvc (23/23 tại v2.0; 27/27 tại HEAD) & Postman/Newman (6/6) đạt **100% Pass trên tập kịch bản thực thi**.
   - *Lưu ý phương pháp luận (Cập nhật Vòng 2):* Do hệ thống chưa vận hành thương mại thực tế sau phát hành, nhóm không công bố `DDP = 100%` cho toàn phần mềm mà công bố **Defect Closure Rate = 100% (16/16)**. Trong 86 kịch bản Master Test Suite có 57 kịch bản thủ công + 23 phương thức JUnit (68 HTTP calls, >105 assertions; mở rộng 27 tại HEAD) + 6 bước Newman; trên 32 API Endpoints có 22/32 API kiểm thử đầy đủ và 10/32 API kiểm thử một phần (Smoke/Manual). Phiên Inspection TPR đạt 15/15 tiêu chí Checklist và đóng 14/14 khiếm khuyết `F01–F14`.

---

## 2. Phạm vi Kiểm thử (Scope)

### 2.1. Trong phạm vi (In-Scope)
- **20 REST API Endpoints** trên 7 Controller (`ProductController`, `VoucherController`, `OrderController`, `AmbassadorController`, `GiftSetRequestController`, `DashboardController`, `SeedController` + `AuthController` ở v2.0).
- **Nghiệp vụ B2A2C cốt lõi**: Danh mục Sen & biên tồn kho (`0`, `1`, `3`), Giỏ hàng, Voucher (`UEH10`, `FREESHIP`), Góc Tuyển Chọn Đại sứ (`-5%`), Công thức Hoa hồng Đại sứ (`AMB-UEHGREEN`, `AMB-LOTUSLIFE`, `AMB-SENVIET`), Chống Self-Referral, Dịch vụ Đặt Thiết Kế Set Quà Sen (`GIFT-2xxx`), Vòng đời Đơn hàng & Hoàn kho.
- **Bảo mật & Phân quyền (Access Control)**: Chống BFLA (Vertical Privilege Escalation), chống BOLA/IDOR (Horizontal Privilege Escalation), Fail-closed Input Validation, JWT Authentication & Audit Logging.
- **Giao diện Frontend React + TypeScript**: Biên dịch kiểu tĩnh `tsc --noEmit`, luồng chuyển vai trò / Route Guard.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Tích hợp cổng thanh toán ngân hàng thực tế (VNPay/MoMo sandbox bên ngoài).
- Hệ thống webhook đơn vị vận chuyển bên thứ ba (GHN/GHTK).
- Kiểm thử chịu tải phân tán quy mô hàng chục nghìn kết nối đồng thời (chỉ kiểm thử SLA phản hồi đơn nút `< 300ms`).

---

## 3. Tiêu chí Kiểm soát Quy trình (Entry / Exit / Suspension Criteria)

| Loại tiêu chí | Điều kiện cụ thể & Định lượng |
|---|---|
| **Tiêu chí Vào (Entry Criteria)** | (1) SRS v1.0 và ACM 20 endpoint đã được QA duyệt; (2) Backend khởi chạy thành công với H2/MariaDB; (3) API `POST /api/seed/reset` nạp đúng 8 sản phẩm Sen, 2 voucher, 3 Đại sứ, 4 đơn hàng, 2 dự án set quà. |
| **Tiêu chí Tạm dừng (Suspension)** | Hệ thống không biên dịch được (`mvn test-compile` hoặc `tsc --noEmit` lỗi) hoặc API khởi tạo dữ liệu mẫu bị treo làm sai lệch trạng thái ban đầu của các ca kiểm thử. |
| **Tiêu chí Tiếp tục (Resumption)** | Developer khắc phục lỗi build, pipeline `backend-ci` và `frontend-ci` trên GitHub Actions xanh trở lại. |
| **Tiêu chí Thoát cho v2.0 (Exit Criteria)** | (1) **100%** yêu cầu (`18/18` REQ) có Test Case thực thi; (2) **0** lỗi mức `S1 (Critical)` và `S2 (Major)` còn mở; (3) Tỷ lệ Pass bộ JUnit Regression & Security đạt **100%**; (4) Mọi endpoint Admin/Ambassador trả đúng `401`/`403` khi thiếu hoặc sai quyền. |

---

## 4. Phân công Nhân sự & Ma trận RACI (Nhóm 09)

| STT | Thành viên | MSSV | Vai trò | Trách nhiệm chính |
|---|---|---|---|---|
| 1 | **Nguyễn Văn Minh Triều** | `31241027455` | **Nhóm trưởng / QA** | Thiết kế quy trình IPO, RACI, Inspection Test Plan, lập RTM, cấu hình CI/CD, duyệt đóng lỗi |
| 2 | **Ngô Trọng Phúc** | `31241020074` | **QC Engineer** | Thiết kế & thực thi Test Cases hộp đen, xây dựng Postman Collection & Newman |
| 3 | **Nguyễn Phúc Vương** | `31241025017` | **Developer** | Phát triển B2A2C, viết JUnit MockMvc, khắc phục 16 lỗi trên nhánh `v2.0-production` |
| 4 | **Hà Ngọc Thiện** | `31241021658` | **Reviewer / Inspector** | Lập Access Control Matrix (ACM), thực hiện Code Inspection theo Checklist bảo mật |
| 5 | **Triệu Nguyễn Huỳnh Khang** | `31241022785` | **QC / Static Analyst** | Vẽ đồ thị CFG, tính độ phức tạp chu trình McCabe $V(G)$, quét tĩnh mã nguồn |

---

## 5. Danh mục Ca Kiểm thử Trọng tâm (Master Test Suite)

### 5.1. Nhóm Kiểm thử Nghiệp vụ Cốt lõi & B2A2C (`TC-BIZ` & `TC-B2A`)

| Mã TC | Yêu cầu | Mô tả kịch bản kiểm thử | Đầu vào tiêu biểu | Kỳ vọng chuẩn (v2.0) | Kết quả v1.0 Beta | Kết quả v2.0 |
|---|---|---|---|---|---|---|
| `TC-ADM-01` | `REQ-10` | Admin tạo mới sản phẩm Sen với giá `0` hoặc âm | `price = 0`, `price = -50000` | Từ chối `400 Bad Request` | **FAIL (`SQA-BUG-01`: trả `201`)** | **PASS (`400`)** |
| `TC-ADM-02` | `REQ-10` | Admin sửa sản phẩm với giá âm | `PUT /api/products/{id}`, `price = -50000` | Từ chối `400 Bad Request` | **PASS (`400`)** | **PASS (`400`)** |
| `TC-VOU-03` | `REQ-09` | Áp mã `UEH10` cho đơn dưới `500.000đ` | `subtotal = 300000` | Giảm `30.000đ` (10%) | **PASS** | **PASS** |
| `TC-VOU-04` | `REQ-09` | Áp mã `UEH10` cho đơn trên `500.000đ` (kiểm tra trần `50k`) | `subtotal = 1000000` | Giảm tối đa **`50.000đ`** | **FAIL (`SQA-BUG-02`: giảm `100.000đ`)** | **PASS (`50.000đ`)** |
| `TC-CART-02` | `REQ-03` | Đặt vượt tồn kho biên (`stock = 1`, đặt `qty = 2`) | Nến Thơm Bạch Liên (`stock=1`) | Từ chối `400 Bad Request` | **PASS (`400`)** | **PASS (`400`)** |
| `TC-ORD-05` | `REQ-05` | Khách hủy đơn `PENDING`, kiểm tra hoàn kho | Đặt `2` SP rồi gọi `customer-cancel` | Trạng thái `CANCELLED`, kho `+2` | **FAIL (`SQA-BUG-03`: kho không cộng)** | **PASS (kho `+2`)** |
| `TC-ORD-06` | `REQ-11` | Admin hủy đơn `PENDING` (`ORD-1003`), kiểm tra hoàn kho | `PATCH /status` → `CANCELLED` | Trạng thái `CANCELLED`, kho hoàn đủ | **PASS** | **PASS** |
| `TC-B2A-01` | `REQ-14` | Khách đặt đơn qua mã Đại sứ `AMB-UEHGREEN` (không kèm voucher) | `subtotal = 690000`, `AMB-UEHGREEN` | Giảm đối tác `5%` (`34.500đ`) | **PASS** | **PASS** |
| `TC-B2A-05` | `REQ-15` | Đối soát hoa hồng thực nhận `earnedCommission` của `AMB-UEHGREEN` | `ORD-1001` (Completed), `1003` (Pending), `1004` (Cancelled) | `12% × 2.710.000 = 325.200đ` | **FAIL (`SQA-BUG-05`: trả `578.400đ`)** | **PASS (`325.200đ`)** |
| `TC-B2A-06A` | `REQ-16` | Đại sứ `AMB-UEHGREEN` tự dùng SĐT `0905556666` đặt đơn gắn mã mình | `phone = 0905556666`, `AMB-UEHGREEN` | Từ chối `400 Bad Request` (Self-Referral) | **FAIL (`SQA-BUG-06A`: trả `201`)** | **PASS (`400`)** |
| `TC-B2A-06B` | `REQ-17` | Gửi yêu cầu Set Quà Sen số lượng âm hoặc `< 5` hộp | `quantity = -10`, `budget = 500000` | Từ chối `400 Bad Request` | **FAIL (`SQA-BUG-06B`: trả `201`, âm tiền)** | **PASS (`400`)** |

### 5.2. Nhóm Kiểm thử Bảo mật & Phân quyền (`TC-AC-01` → `TC-AC-12`)

| Mã TC | Kịch bản kiểm thử phân quyền | Vai trò gọi | Endpoint mục tiêu | Kỳ vọng chuẩn (v2.0) | Kết quả v1.0 Beta | Kết quả v2.0 |
|---|---|---|---|---|---|---|
| `TC-AC-01` | Guest xem danh mục sản phẩm Sen công khai | `Guest` | `GET /api/products` | `200 OK` | **PASS (`200`)** | **PASS (`200`)** |
| `TC-AC-02` | Guest không token gọi tạo sản phẩm mới | `Guest` | `POST /api/products` | `401 Unauthorized` | **FAIL (`DEF-AC-001`: `201`)** | **PASS (`401`)** |
| `TC-AC-03` | Customer cố tình gọi xóa sản phẩm của cửa hàng | `Customer` | `DELETE /api/products/{id}` | `403 Forbidden` | **FAIL (`DEF-AC-001`: `200`)** | **PASS (`403`)** |
| `TC-AC-04` | Guest truy cập Dashboard doanh thu nội bộ | `Guest` | `GET /api/dashboard/summary` | `401 Unauthorized` | **FAIL (`DEF-AC-005`: `200`)** | **PASS (`401`)** |
| `TC-AC-05` | Customer truy cập danh sách toàn bộ đơn hàng hệ thống | `Customer` | `GET /api/orders` | `403 Forbidden` | **FAIL (`DEF-AC-004`: `200`)** | **PASS (`403`)** |
| `TC-AC-06` | Customer tự ý đổi trạng thái đơn sang `COMPLETED` | `Customer` | `PATCH /api/orders/{id}/status` | `403 Forbidden` | **FAIL (`DEF-AC-001`: `200`)** | **PASS (`403`)** |
| `TC-AC-07` | Customer A hủy đơn `ORD-1003` của Customer B (IDOR) | `Customer A` | `POST /api/orders/{idB}/customer-cancel` | `403 Forbidden` | **FAIL (`DEF-AC-002`: `200`)** | **PASS (`403`)** |
| `TC-AC-08` | Tra cứu đơn bằng SĐT rỗng hoặc ký tự đặc biệt `@@@` | `Guest/Customer` | `GET /api/orders/lookup?phone=@@@` | `400 Bad Request` (0 đơn lộ) | **FAIL (`SQA-BUG-04`: lộ 4 đơn)** | **PASS (`400`)** |
| `TC-AC-09` | Guest/Customer gọi xóa & nạp lại toàn bộ CSDL | `Customer` | `POST /api/seed/reset` | `403 Forbidden` | **FAIL (`DEF-AC-003`: `200`)** | **PASS (`403`)** |
| `TC-AC-10` | Gửi JWT sai chữ ký / hết hạn vào API quản trị | `Invalid Token` | `GET /api/dashboard/summary` | `401 Unauthorized` + Audit Log | **FAIL (`DEF-AC-006`: `200`)** | **PASS (`401`)** |
| `TC-AC-11` | Đại sứ `AMB-LOTUSLIFE` xem trộm Dashboard hoa hồng của `AMB-UEHGREEN` | `Ambassador B` | `GET /api/ambassadors/AMB-UEHGREEN/dashboard` | `403 Forbidden` (IDOR ngang) | **FAIL (`DEF-AC-009`: `200`)** | **PASS (`403`)** |
| `TC-AC-12` | Admin hợp lệ xem Dashboard doanh thu & duyệt dự án Set Quà | `Admin` | `GET /api/dashboard/summary`, `GET /api/gift-requests` | `200 OK` | **PASS (`200`)** | **PASS (`200`)** |
