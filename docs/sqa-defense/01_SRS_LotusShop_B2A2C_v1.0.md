# ĐẶC TẢ YÊU CẦU PHẦN MỀM (SRS) — LOTUSSHOP B2A2C (v1.0)

- **Tên dự án:** **LotusShop** — Hệ sinh thái Thương mại Sản phẩm Sen & Thiên nhiên theo mô hình **B2A2C (Business → Ambassador → Customer)**
- **Học phần:** Đảm bảo và Kiểm soát Chất lượng Phần mềm (SQA & QC) – Đại học Kinh tế TP.HCM (UEH)
- **Nhóm thực hiện:** Nhóm 09 (Nhóm trưởng: Nguyễn Văn Minh Triều – MSSV: `31241027455`)
- **Phiên bản áp dụng:**
  - `Release v1.0 Beta` (Nhánh `master` / Tag `v1.0.0-beta`, commit `529b622`): Phiên bản nền sơ khởi (Baseline) phục vụ rà soát, phân tích tĩnh và kiểm thử phát hiện khiếm khuyết SQA/QC.
  - `Release v2.0` (Nhánh `v2.0-production` / Tag `v2.0.0`, commit `da3cfc4` → HEAD `c9c8994`): Phiên bản cải tiến sau khi khắc phục 16/16 khiếm khuyết đã ghi nhận, đạt chuẩn nghiệm thu đồ án và sẵn sàng thử nghiệm Pilot quy mô nhỏ.

---

## 1. Tầm nhìn Sản phẩm & Mô hình Kinh doanh B2A2C

**LotusShop** được xây dựng từ góc nhìn của **đội ngũ kỹ thuật phát triển giải pháp thương mại hóa dịch vụ trong môi trường trường Kinh tế (UEH)**:
1. **Lấy Hoa Sen & Thiên nhiên làm chủ đạo**: Cung cấp 3 dòng sản phẩm cốt lõi gồm *Trà & Dưỡng sinh*, *Chăm sóc & Hương trị liệu*, và *Thiết kế & Quà tặng Sen sinh thái*.
2. **Mô hình B2A2C (Business – Ambassador – Customer)**:
   - **B (Business / Tech Platform Core)**: Nền tảng trung tâm chuẩn hóa nguồn cung, quản trị tồn kho thời gian thực, xử lý đơn hàng, chế tác cá nhân hóa (khắc logo lên hộp tre/gốm sen) và tự động hóa đối soát hoa hồng.
   - **A (Ambassador — Đại sứ Thương hiệu: CLB Sinh viên UEH, KOC sống xanh, Cộng tác viên đối tác)**: Không cần bỏ vốn nhập hàng. Mỗi Đại sứ có **Góc Tuyển Chọn riêng (Curated Storefront)**, **Mã định danh Đại sứ** mang lại ưu đãi đối tác `-5%` cho khách mua, cùng **Portal theo dõi doanh số & hoa hồng minh bạch** cho cả đơn bán lẻ lẫn hợp đồng Set Quà Sự kiện.
   - **C (Customer — Khách hàng cá nhân, CLB, Khoa/Viện, Doanh nghiệp)**: Mua sản phẩm thiên nhiên qua sự tuyển chọn đáng tin cậy của Đại sứ hoặc đặt thiết kế **Set Quà Sen theo yêu cầu** cho sự kiện, hội thảo.

---

## 2. Danh mục Tác nhân Hệ thống (Actors)

| Tác nhân | Mã vai trò | Quyền hạn cốt lõi theo thiết kế chuẩn (To-Be) |
|---|---|---|
| Khách vãng lai | `GUEST` | Xem danh mục sản phẩm Sen, xem Góc Tuyển Chọn Đại sứ, kiểm tra mã giảm giá, gửi phiếu yêu cầu báo giá Set Quà Sen, đăng ký/đăng nhập. |
| Khách hàng thành viên | `CUSTOMER` | Toàn bộ quyền của Guest + Đặt hàng (gắn Voucher hoặc Mã Đại sứ), xem lịch sử đơn của chính mình (`own`), hủy đơn `PENDING` của chính mình (tự động hoàn kho). |
| Đại sứ thương hiệu | `AMBASSADOR` | Quản lý Góc Tuyển Chọn cá nhân, sao chép mã giới thiệu, xem Dashboard doanh số & hoa hồng của **chính mã Đại sứ thuộc tài khoản mình** (`own`). |
| Quản trị viên vận hành | `ADMIN` | Toàn quyền quản trị Dashboard doanh thu, CRUD sản phẩm & kho Sen, điều phối trạng thái đơn hàng, duyệt báo giá dự án Set Quà B2A2C, reset dữ liệu mẫu (chỉ trên môi trường test). |

---

## 3. Đặc tả Yêu cầu Chức năng (Functional Requirements)

### 3.1. Phân hệ Cửa hàng & Khách hàng (Customer Storefront)
- **`REQ-01` (Hiển thị Sản phẩm & Biên tồn kho):** Hiển thị danh sách sản phẩm Sen kèm ảnh, danh mục, giá bán (VNĐ) và tồn kho thực tế. Sản phẩm có `stock = 0` hiển thị nhãn **Hết hàng** và khóa nút thêm giỏ; sản phẩm `0 < stock < 5` hiển thị nhãn cảnh báo **Chỉ còn N**.
- **`REQ-02` (Tìm kiếm, Lọc & Sắp xếp):** Cho phép tìm theo từ khóa tên/danh mục, lọc theo 3 danh mục Sen (`Trà & Dưỡng sinh`, `Chăm sóc & Hương trị liệu`, `Thiết kế & Quà tặng Sen`), lọc theo bộ sưu tập Đại sứ khuyên dùng và sắp xếp giá tăng/giảm dần.
- **`REQ-03` (Giỏ hàng & Kiểm soát Tồn kho):** Lưu giỏ hàng bền vững trên trình duyệt; không cho phép số lượng đặt của một sản phẩm vượt quá `stock` hiện có.
- **`REQ-04` (Đặt hàng & Trừ kho):** Kiểm tra họ tên, địa chỉ không rỗng, SĐT chuẩn hóa gồm đúng `9–12` chữ số (`^[0-9]{9,12}$`). Khi tạo đơn thành công ở trạng thái `PENDING`, hệ thống trừ ngay số lượng tồn kho tương ứng trong cùng một giao dịch (`@Transactional`).
- **`REQ-05` (Khách hủy đơn & Hoàn kho):** Khách hàng chỉ được hủy đơn khi trạng thái là `PENDING`. Sau khi chuyển sang `CANCELLED`, hệ thống **bắt buộc cộng hoàn lại đúng số lượng sản phẩm vào kho** và đặt lại hoa hồng thực nhận của đơn về `0đ`. *(Cài lỗi `SQA-BUG-03` ở v1.0 Beta)*.
- **`REQ-06` (Bảo vệ quyền sở hữu khi hủy đơn):** Khách hàng A không được phép hủy đơn hàng của Khách hàng B thông qua việc đoán `orderId` trên API. *(Phát hiện `DEF-AC-002` ở v1.0 Beta)*.
- **`REQ-07` (Tra cứu đơn hàng an toàn - Fail-closed):** Khi tra cứu đơn hàng, nếu đầu vào SĐT rỗng, chỉ chứa khoảng trắng hoặc chứa ký tự không hợp lệ, hệ thống phải từ chối (`400 Bad Request`) chứ tuyệt đối không được trả về đơn hàng của khách khác. Ở bản `v2.0`, khách đăng nhập tra cứu qua `GET /api/orders/my`. *(Cài lỗi `SQA-BUG-04` ở v1.0 Beta)*.

### 3.2. Phân hệ Khuyến mãi & Voucher
- **`REQ-08` (Mã giảm cố định):** Hỗ trợ mã giảm tiền trực tiếp (VD: `FREESHIP` giảm `30.000đ`), không làm tổng thanh toán âm (`finalTotal >= 0`).
- **`REQ-09` (Mã giảm theo % có trần tối đa):** Hỗ trợ mã giảm theo tỷ lệ phần trăm kèm điều kiện đơn tối thiểu và mức giảm tối đa (VD: `UEH10` giảm `10%`, đơn tối thiểu `200.000đ`, **trần giảm tối đa `50.000đ`**). Công thức chuẩn:
  $$\text{discount} = \min\left(\text{subtotal}, \min\left(\text{round}\left(\frac{\text{subtotal} \times \text{rate}}{100}\right), \text{maxDiscount}\right)\right)$$
  *(Cài lỗi `SQA-BUG-02` bỏ qua `maxDiscount` ở v1.0 Beta)*.

### 3.3. Phân hệ Quản trị Vận hành (Business Admin)
- **`REQ-10` (CRUD Sản phẩm & Ràng buộc Giá):** Admin thêm mới, cập nhật, xóa sản phẩm Sen. Mọi thao tác tạo mới và chỉnh sửa đều bắt buộc kiểm tra `price > 0` và `stock >= 0` ở cả Frontend và Backend (`@DecimalMin(value = "0.01")`). *(Cài lỗi `SQA-BUG-01` ở luồng tạo mới v1.0 Beta)*.
- **`REQ-11` (Điều phối Vòng đời Đơn hàng):** Hỗ trợ chuyển trạng thái một chiều hợp lệ: `PENDING → SHIPPING → COMPLETED` hoặc hủy từ `PENDING/SHIPPING → CANCELLED` (kèm hoàn kho tự động). Không cho phép chuyển ngược từ `COMPLETED` hoặc `CANCELLED`.
- **`REQ-12` (Dashboard Doanh thu & Cảnh báo Kho):** Thống kê tổng doanh thu thực thu từ các đơn `COMPLETED`, giá trị đơn trung bình (AOV), số sản phẩm sắp hết hàng (`stock < 5`), biểu đồ doanh thu 7 ngày và cơ cấu theo danh mục Sen.
- **`REQ-13` (Cô lập Tiện ích Reset Dữ liệu Kiểm thử):** Endpoint `POST /api/seed/reset` chỉ được bật khi cấu hình `app.seed.reset-enabled=true` (môi trường test/demo) và yêu cầu quyền `ADMIN`.

### 3.4. Phân hệ Đại sứ Thương hiệu & Dịch vụ Quà tặng Sen (B2A2C Core)
- **`REQ-14` (Góc Tuyển Chọn Đại sứ & Ưu đãi Đối tác):** Hiển thị hồ sơ Đại sứ (`AMB-UEHGREEN`, `AMB-LOTUSLIFE`, `AMB-SENVIET`) và danh sách sản phẩm Sen do Đại sứ tuyển chọn. Khi khách đặt đơn có gắn `ambassadorCode` hợp lệ (và không dùng voucher khác), khách được hưởng ngay **ưu đãi đối tác `5%` (tối đa `50.000đ`)**.
- **`REQ-15` (Quy tắc Tính Hoa hồng Đại sứ Minh bạch):**
  - Hoa hồng thực nhận (`earnedCommission`) của Đại sứ **chỉ được tính trên doanh thu thực thu sau giảm giá (`finalTotal`) của các đơn hàng có trạng thái `COMPLETED`**.
  - Các đơn `PENDING` hoặc `SHIPPING` chỉ được thống kê riêng vào **Hoa hồng chờ đối soát (`pendingCommission`)**.
  - Các đơn `CANCELLED` phải có hoa hồng bằng **`0đ`**.
  *(Cài lỗi `SQA-BUG-05` tính gộp trên `subtotal` của cả đơn `PENDING` và `CANCELLED` ở v1.0 Beta)*.
- **`REQ-16` (Chống Gian lận Tự Gắn Mã Đại sứ - Anti Self-Referral):** Hệ thống phải từ chối việc Đại sứ dùng chính SĐT đăng ký (hoặc tài khoản) của bản thân để đặt đơn hàng gắn mã Đại sứ của chính mình nhằm trục lợi kép vừa giảm giá vừa nhận hoa hồng. *(Cài lỗi `SQA-BUG-06A` ở v1.0 Beta)*.
- **`REQ-17` (Dịch vụ Đặt Thiết kế Set Quà Sen Theo Yêu Cầu):** Khách hàng/CLB/Doanh nghiệp gửi yêu cầu đặt thiết kế Set Quà Sen sự kiện; hệ thống bắt buộc kiểm tra **số lượng tối thiểu `quantity >= 5` hộp** và **ngân sách mỗi hộp `budgetPerSet >= 150.000đ`**, tự động tính `estimatedTotal` và `8%` hoa hồng dịch vụ dự kiến cho Đại sứ kết nối. *(Cài lỗi `SQA-BUG-06B` cho phép số lượng âm/nhỏ hơn 5 ở v1.0 Beta)*.

### 3.5. Yêu cầu Bảo mật & Kiểm soát Truy cập (Change Request cho v2.0)
- **`REQ-18` (Xác thực JWT, RBAC & Audit Logging):**
  - Xác thực người dùng bằng mật khẩu băm `BCrypt` và cấp `JWT Bearer Token` có thời hạn.
  - Áp dụng `SecurityFilterChain` theo nguyên tắc **Deny-by-default** kết hợp `@PreAuthorize` trên từng Controller cho 4 vai trò (`GUEST`, `CUSTOMER`, `AMBASSADOR`, `ADMIN`).
  - Đại sứ đăng nhập chỉ được truy cập Dashboard hoa hồng của chính mã Đại sứ gắn với tài khoản đó (chặn IDOR ngang `DEF-AC-009`).
  - Ghi nhận Audit Log (`SLF4J`) cho mọi sự kiện đăng nhập, từ chối truy cập `401/403`, xóa sản phẩm, đổi trạng thái đơn và reset dữ liệu.

---

## 4. Yêu cầu Phi Chức năng (Non-Functional Requirements)

1. **Hiệu năng (Performance):** Thời gian phản hồi trung bình của tất cả REST API `< 300ms` với quy mô dữ liệu kiểm thử chuẩn trên H2 và MariaDB 11.
2. **Độ tin cậy & Toàn vẹn giao dịch (Reliability):** Mọi thao tác đặt đơn, hủy đơn, hoàn kho thực thi nguyên tử (`ACID` qua `@Transactional`), không để xảy ra tồn kho âm.
3. **Khả năng Bảo trì & Kiểm thử (Maintainability & Testability):** Độ phức tạp chu trình McCabe $V(G)$ của từng phương thức xử lý nghiệp vụ không vượt quá `10` ($V(G) \le 10$).
4. **Tương thích (Compatibility):** Giao diện Responsive hoạt động ổn định trên Chrome, Edge, Firefox, Safari ở cả màn hình Desktop (`≥ 1280px`) và Mobile (`≥ 375px`).
