# MA TRẬN PHÂN QUYỀN (ACM) & DANH MỤC ĐẦY ĐỦ 16 LỖI (DEFECT CATALOG)

- **Dự án:** **LotusShop B2A2C** (Nhóm 09 – SQA & QC – UEH)
- **Phụ trách chính:** Hà Ngọc Thiện (`31241021658` – Reviewer) & Ngô Trọng Phúc (`31241020074` – QC)
- **Duyệt bởi:** Nguyễn Văn Minh Triều (`31241027455` – QA Lead)

---

## 1. Ma trận Quyền Truy cập B2A2C (Access Control Matrix – 20 Endpoints)

Ký hiệu: `C` = Create, `R` = Read, `U` = Update, `D` = Delete, `own` = chỉ dữ liệu thuộc chủ sở hữu tài khoản, `—` = Từ chối (`401`/`403`).

| # | Phân hệ | Endpoint | Guest | Customer | Ambassador | Admin | Hiện trạng v1.0 Beta (As-Is) | Bản hoàn chỉnh v2.0 (To-Be) |
|---|---|---|---|---|---|---|---|---|
| 1 | Xác thực | `POST /api/auth/login` | `C` | `C` | `C` | `C` | Chưa tồn tại (`DEF-AC-001`) | Public – Cấp JWT + BCrypt |
| 2 | Xác thực | `GET /api/auth/me` | `—` | `R (own)` | `R (own)` | `R (own)` | Chưa tồn tại | Yêu cầu JWT hợp lệ |
| 3 | Sản phẩm Sen | `GET /api/products` | `R` | `R` | `R` | `R` | Public (Đạt) | Public (Đạt) |
| 4 | Sản phẩm Sen | `GET /api/products/{id}` | `R` | `R` | `R` | `R` | Public (Đạt) | Public (Đạt) |
| 5 | Quản trị Kho | `POST /api/products` | `—` | `—` | `—` | `C` | Public + `SQA-BUG-01` | `ROLE_ADMIN` + `@DecimalMin("0.01")` |
| 6 | Quản trị Kho | `PUT /api/products/{id}` | `—` | `—` | `—` | `U` | Public (`DEF-AC-001`) | `ROLE_ADMIN` |
| 7 | Quản trị Kho | `DELETE /api/products/{id}` | `—` | `—` | `—` | `D` | Public (`DEF-AC-001`) | `ROLE_ADMIN` + Audit Log |
| 8 | Voucher | `GET /api/vouchers` | `R` | `R` | `R` | `R` | Public (Đạt) | Public (Đạt) |
| 9 | Voucher | `POST /api/vouchers/validate` | `R` | `R` | `R` | `R` | Public + `SQA-BUG-02` | Public + Áp trần `maxDiscount` |
| 10 | Đại sứ B2A2C | `GET /api/ambassadors` | `R` | `R` | `R` | `R` | Public (Đạt) | Public (ẩn SĐT/email nội bộ nếu cần) |
| 11 | Đại sứ B2A2C | `GET /api/ambassadors/{code}` | `R` | `R` | `R` | `R` | Public (Đạt) | Public (Đạt) |
| 12 | Portal Đại sứ | `GET /api/ambassadors/{code}/dashboard` | `—` | `—` | `R (own code)` | `R (all)` | Public + `DEF-AC-009` + `SQA-BUG-05` | Chỉ chủ mã `{code}` hoặc `ROLE_ADMIN` |
| 13 | Dịch vụ Set Quà | `POST /api/gift-requests` | `C` | `C` | `C` | `C` | Public + `SQA-BUG-06B` | Public + Ràng buộc `qty ≥ 5`, `budget ≥ 150k` |
| 14 | Dịch vụ Set Quà | `GET /api/gift-requests` | `—` | `—` | `—` | `R (all)` | Public (`DEF-AC-010`) | `ROLE_ADMIN` |
| 15 | Dịch vụ Set Quà | `PATCH /api/gift-requests/{id}/status` | `—` | `—` | `—` | `U` | Public (`DEF-AC-010`) | `ROLE_ADMIN` + Audit Log |
| 16 | Đơn hàng | `POST /api/orders` | `C` | `C` | `C` | `C` | Public + `SQA-BUG-06A` | Gắn `ownerUsername` + chặn Self-Referral |
| 17 | Đơn hàng | `GET /api/orders/lookup?phone=` | `R (exact)` | `R (own)` | `R (own)` | `R (all)` | Fail-open lộ toàn bộ (`SQA-BUG-04`) | Fail-closed + bổ sung `GET /api/orders/my` |
| 18 | Đơn hàng | `POST /api/orders/{id}/customer-cancel` | `—` | `U (own)` | `—` | `U` | Không kiểm chủ đơn (`DEF-AC-002`) + `SQA-BUG-03` | Kiểm tra chủ đơn / SĐT xác nhận + Hoàn kho |
| 19 | Quản trị Đơn | `GET /api/orders` & `PATCH /api/orders/{id}/status` | `—` | `—` | `—` | `R, U` | Public (`DEF-AC-001`, `004`) | `ROLE_ADMIN` + Audit Log |
| 20 | Dashboard & Seed | `GET /api/dashboard/summary` & `POST /api/seed/reset` | `—` | `—` | `—` | `R, D+C` | Public (`DEF-AC-003`, `005`) | `ROLE_ADMIN` + cờ `app.seed.reset-enabled` |

---

## 2. Danh mục 6 Lỗi Nghiệp vụ Phát hiện trên `v1.0 Beta` (`SQA-BUG-01` → `SQA-BUG-06`)

> **Truy vết SCM & Retest (Đồng bộ Báo cáo Vòng 2):** Toàn bộ 6 lỗi nghiệp vụ và 10 lỗ hổng bảo mật (`DEF-AC-001..010`) được ghi nhận trên phiên bản nền `v1.0 Beta` (Tag `v1.0.0-beta`, commit `529b622`) và được xác nhận khắc phục **16/16 CLOSED (Defect Closure Rate = 100%)** trên nhánh `v2.0-production` (Tag `v2.0.0`, commit `da3cfc4`, hoàn thiện qua PR `#8` `662eb07`, PR `#9` `1d4c22a`, PR `#12` `699b719`, PR `#17` `6fa7982`, PR `#20` `ec5e645`, PR `#21` `cb1afc7` / HEAD `c9c8994`).

| Mã lỗi | Mức độ | Phân hệ | Mô tả chi tiết & Tác động kinh doanh | Vị trí lỗi (v1.0 Beta) | Bản vá trên `v2.0-production` |
|---|---|---|---|---|---|
| **`SQA-BUG-01`** | `S2 - Major` | Admin – Tạo sản phẩm | `ProductRequest` và `ProductFormModal` (chế độ `create`) bỏ qua kiểm tra `price > 0`, cho phép lưu sản phẩm Sen giá `0đ` hoặc giá âm (`-50.000đ`). | `ProductRequest.java`, `ProductService.createProduct`, `ProductFormModal.tsx` | Bổ sung `@DecimalMin(value = "0.01")` vào `ProductRequest`, kiểm tra ở `ProductService` và chặn trên UI ở cả `create` & `edit`. |
| **`SQA-BUG-02`** | `S1 - Critical` | Voucher `UEH10` | `VoucherService.calculateDiscount` tính `10%` trên `subtotal` nhưng không giới hạn bởi `voucher.getMaxDiscount()` (`50.000đ`). Đơn `1.000.000đ` bị trừ `100.000đ` gây lỗ biên lợi nhuận. | `VoucherService.java` dòng 71–73 | Áp trần `.min(voucher.getMaxDiscount()).min(subtotal)` chuẩn xác. |
| **`SQA-BUG-03`** | `S1 - Critical` | Khách hủy đơn | `OrderService.cancelOrderByCustomer` đổi trạng thái sang `CANCELLED` nhưng không hoàn lại `stock` cho các mặt hàng trong đơn, gây thất thoát tồn kho ảo. | `OrderService.java` dòng 177–190 | Tách hàm dùng chung `restoreStock(order)` và đặt `commissionAmount = 0` khi hủy đơn ở cả luồng Khách lẫn Admin. |
| **`SQA-BUG-04`** | `S1 - Critical` | Tra cứu đơn hàng | `OrderService.lookupByPhone` thiết kế điều kiện **fail-open**: khi `phone` rỗng hoặc chứa ký tự đặc biệt (`@@@`), hàm gọi `findAll()` làm lộ toàn bộ đơn hàng và SĐT/địa chỉ của mọi khách hàng khác. | `OrderService.java` dòng 56–65 | Chuẩn hóa qua `normalizePhone(phone)` ($V(G)=2$, fail-closed ném `400 Bad Request`) + bổ sung `GET /api/orders/my` theo JWT. |
| **`SQA-BUG-05`** | `S1 - Critical` | B2A2C – Hoa hồng Đại sứ | `AmbassadorService.getAmbassadorDashboard` tính `earnedCommission` dựa trên **`subtotal` trước giảm giá** và **cộng gộp cả đơn `PENDING`, `SHIPPING` lẫn đơn đã `CANCELLED`** (`AMB-UEHGREEN` bị đội từ `325.200đ` lên `578.400đ`). | `AmbassadorService.java` dòng 95–102 | Chỉ tính `earnedCommission` trên `finalTotal` của đơn `COMPLETED`; đơn `PENDING`/`SHIPPING` đưa vào `pendingCommission`; đơn `CANCELLED` = `0đ`. |
| **`SQA-BUG-06`** | `S2 - Major` | B2A2C – Self-Referral & Set Quà | **(6A)** Đại sứ dùng chính SĐT của mình (`0905556666`) đặt đơn gắn mã `AMB-UEHGREEN` để ăn kép giảm giá `-5%` + hoa hồng `12%`. **(6B)** Form đặt Set Quà Sen nhận cả `quantity <= 0` hoặc `< 5` hộp làm âm tổng giá trị dự án. | `OrderService.java` dòng 129, `CreateGiftSetRequest.java`, `GiftSetRequestService.java` | **(6A)** Chặn Self-Referral khi SĐT hoặc tài khoản đặt hàng trùng với Đại sứ sở hữu mã. **(6B)** Ràng buộc `@Min(5)` cho `quantity` và `@DecimalMin("150000")` cho `budgetPerSet`. |

---

## 3. Danh mục 10 Lỗ hổng Phân quyền & Bảo mật (`DEF-AC-001` → `DEF-AC-010`)

| Mã Defect | Mức độ | Chuẩn OWASP / CWE | Mô tả lỗ hổng trên v1.0 Beta | Biện pháp khắc phục triệt để trên `v2.0-production` |
|---|---|---|---|---|
| **`DEF-AC-001`** | `S1 - Critical` | OWASP API5:2023 (BFLA), CWE-306 | Không có `spring-boot-starter-security`; các API quản trị sản phẩm & trạng thái đơn mở công khai không cần đăng nhập. | Tích hợp Spring Security 6 + `SecurityFilterChain` (Deny-by-default) + `@PreAuthorize("hasRole('ADMIN')")`. |
| **`DEF-AC-002`** | `S1 - Critical` | OWASP API1:2023 (BOLA/IDOR), CWE-639 | Bất kỳ ai biết `id` đơn hàng (`ORD-1003`) đều gọi được `POST /api/orders/{id}/customer-cancel` để hủy đơn của khách khác. | Lưu `ownerUsername` trên `Order`; kiểm tra quyền sở hữu tài khoản (hoặc xác thực khớp SĐT chủ đơn) trước khi hủy, sai quyền trả `403`. |
| **`DEF-AC-003`** | `S1 - Critical` | OWASP API5:2023, CWE-862 | `POST /api/seed/reset` mở công khai, cho phép xóa trắng toàn bộ 5 bảng dữ liệu bất kỳ lúc nào. | Bảo vệ bằng `hasRole('ADMIN')` kết hợp `@ConditionalOnProperty("app.seed.reset-enabled")`. |
| **`DEF-AC-004`** | `S1 - Critical` | OWASP API3:2023, CWE-200 | `GET /api/orders` trả toàn bộ PII (họ tên, SĐT, địa chỉ) của mọi khách hàng không cần xác thực. | Khóa `GET /api/orders` chỉ cho `ROLE_ADMIN`; khách hàng dùng `GET /api/orders/my`. |
| **`DEF-AC-005`** | `S2 - Major` | OWASP API5:2023, CWE-200 | `GET /api/dashboard/summary` làm lộ toàn bộ doanh thu thực tế và tồn kho nội bộ của doanh nghiệp. | Giới hạn `ROLE_ADMIN` ở cả `SecurityConfig` và `@PreAuthorize`. |
| **`DEF-AC-006`** | `S1 - Critical` | OWASP API2:2023, CWE-287 | Hệ thống bỏ qua hoàn toàn header `Authorization: Bearer <invalid_jwt>` thay vì từ chối `401`. | Triển khai `JwtService` (HMAC-SHA256) + `JwtAuthenticationFilter` + `RestSecurityErrorHandler`. |
| **`DEF-AC-007`** | `S2 - Major` | OWASP A07:2021, CWE-798 | Mật khẩu mặc định MariaDB ghi cứng trong `application.properties`. | Loại bỏ mật khẩu cứng, đọc qua biến môi trường `${DB_PASSWORD:}` và khóa bí mật `${JWT_SECRET}`. |
| **`DEF-AC-008`** | `S3 - Minor` | OWASP A09:2021, CWE-778 | Không có `SLF4J Logger` ghi vết kiểm toán cho các hành vi nhạy cảm và lỗi `401/403`, đồng thời `GlobalExceptionHandler` nối thẳng `ex.getMessage()` ra lỗi `500`. | Bổ sung Audit Logging tại `AuthController`, `RestSecurityErrorHandler`, `OrderService`, `ProductService`, `SeedController` và ẩn thông báo lỗi nội bộ `500`. |
| **`DEF-AC-009`** | `S1 - Critical` | OWASP API1:2023 (BOLA/IDOR), CWE-639 | Đại sứ A (hoặc khách vãng lai) gọi được `GET /api/ambassadors/{code}/dashboard` của Đại sứ B để xem trộm doanh số, hoa hồng và SĐT khách hàng của Đại sứ B. | Đối chiếu `ambassadorCode` gắn với tài khoản `ROLE_AMBASSADOR` đang đăng nhập (chỉ xem được mã của chính mình, trừ `ROLE_ADMIN`). |
| **`DEF-AC-010`** | `S2 - Major` | OWASP API5:2023 (BFLA), CWE-862 | `GET /api/gift-requests` và `PATCH /api/gift-requests/{id}/status` mở công khai, lộ danh sách hợp đồng quà tặng B2B/CLB và cho phép sửa trạng thái báo giá trái phép. | Yêu cầu `ROLE_ADMIN` cho toàn bộ thao tác xem danh sách tổng và duyệt trạng thái dự án Set Quà Sen. |
