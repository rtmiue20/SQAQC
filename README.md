# LOTUS SHOP (B2A2C) – Hệ sinh thái Thương mại Sản phẩm Sen & Thiên nhiên

Ứng dụng Full-Stack thương mại hóa theo mô hình **B2A2C (Business → Ambassador → Customer)** lấy **Hoa Sen & Thiên nhiên** làm chủ đạo, kết nối từ nền tảng sản xuất & dịch vụ chế tác (**Business**) qua mạng lưới Đại sứ CLB Sinh viên UEH & KOC sống xanh (**Ambassador**) đến khách hàng cá nhân & tổ chức (**Customer**).

Dự án được thiết kế theo **chiến lược kiểm định 2 phiên bản** phục vụ học phần **Đảm bảo và Kiểm soát Chất lượng Phần mềm (SQA & QC – Nhóm 09 – UEH)**:
- **Nhánh `master` (Tag `v1.0.0-beta` / `v1.0-beta-sqa`, commit `529b622` — Release v1.0 Beta)**: Phiên bản nền sơ khởi (Baseline) dùng để thực thi rà soát, phân tích tĩnh và kiểm thử phát hiện **6 lỗi nghiệp vụ (`SQA-BUG-01..06`)** cùng **10 lỗ hổng phân quyền/bảo mật (`DEF-AC-001..010`)**.
- **Nhánh `v2.0-production` (Tag `v2.0.0`, commit `da3cfc4` → HEAD `c9c8994` — Release v2.0)**: Phiên bản cải tiến sau khi tiếp nhận phản hồi QA/QC — đã xác nhận khắc phục **16/16 khiếm khuyết đã ghi nhận (Defect Closure Rate = 100%)**, tích hợp **Spring Security 6 + JWT + RBAC 4 vai trò + Audit Logging**, đạt **100% Pass** trên tập kiểm thử hồi quy & bảo mật (23/23 phương thức JUnit tại mốc v2.0; mở rộng 27/27 tại HEAD PR #21; 6/6 bước Newman; 4/4 job CI xanh). Phiên bản hiện đạt chuẩn nghiệm thu đồ án và phù hợp triển khai thử nghiệm nội bộ (Pilot quy mô nhỏ).

---

## 1. Kiến trúc & Công nghệ

- **Backend (`backend/`)**: Java 21, Spring Boot 3.4.2 (`Web`, `Data JPA`, `Validation`, và `Spring Security 6 + JJWT 0.12.6` trên bản `v2.0`), MariaDB / H2 In-Memory, JUnit 5 + MockMvc.
- **Frontend (`frontend/`)**: React 18, TypeScript, Vite 6, Tailwind CSS, Lucide Icons, giao diện 3 phân hệ **Khách hàng – Portal Đại sứ (B2A) – Quản trị (Business)**.
- **Database (`database/schema.sql`)**: MariaDB (`aura_store`) gồm bảng `products`, `vouchers`, `ambassadors`, `orders`, `order_items`, `gift_set_requests` (và `users` trên bản `v2.0`).
- **CI/CD (`.github/workflows/`)**: GitHub Actions tự động build, chạy JUnit 5, biên dịch TypeScript, quét tĩnh bảo mật (Static Security Audit) và thực thi Postman Collection bằng Newman CLI.

---

## 2. Trọn Bộ Hồ Sơ Bảo Vệ Đồ Án SQA & QC (`docs/`)

| STT | Tài liệu trong Repo | Nội dung cốt lõi |
|---|---|---|
| 1 | [`docs/sqa-defense/01_SRS_LotusShop_B2A2C_v1.0.md`](docs/sqa-defense/01_SRS_LotusShop_B2A2C_v1.0.md) | Đặc tả Yêu cầu Phần mềm chuẩn IEEE 830 (`REQ-01` → `REQ-18`), nghiệp vụ hoa hồng Đại sứ & dịch vụ Set Quà Sen B2A2C |
| 2 | [`docs/sqa-defense/02_Test_Plan_RTM_and_Inspection.md`](docs/sqa-defense/02_Test_Plan_RTM_and_Inspection.md) | Test Plan v1.0, tiêu chí Entry/Exit, RACI 5 thành viên, Ma trận Truy vết RTM 100% & Master Test Suite |
| 3 | [`docs/sqa-defense/03_ACM_and_Full_Defect_Catalog.md`](docs/sqa-defense/03_ACM_and_Full_Defect_Catalog.md) | Access Control Matrix 20 API Endpoints (4 vai trò) & Danh mục chi tiết 16 lỗi (`SQA-BUG-01..06` + `DEF-AC-001..010`) |
| 4 | [`docs/sqa-defense/04_WhiteBox_CFG_and_Automation_Report.md`](docs/sqa-defense/04_WhiteBox_CFG_and_Automation_Report.md) | Đồ thị CFG & độ phức tạp McCabe $V(G)$ cho `lookupByPhone` & `getAmbassadorDashboard`, kết quả JUnit/Newman/CI |
| 5 | [`docs/sqa-defense/05_Cam_Nang_Bao_Ve_Do_An_SQAQC_Nhom09.md`](docs/sqa-defense/05_Cam_Nang_Bao_Ve_Do_An_SQAQC_Nhom09.md) | **Cẩm nang Bảo vệ Đồ án**: Kịch bản thuyết trình 5 người, Live Demo `v1.0 ↔ v2.0` & **15 Câu hỏi Hội đồng + Đáp án** |
| 6 | [`docs/MinhTrieu_SQA_Evidence.md`](docs/MinhTrieu_SQA_Evidence.md) | Hồ sơ minh chứng SQA cá nhân hoàn chỉnh của Nhóm trưởng Nguyễn Văn Minh Triều (`31241027455`) |
| 7 | [`docs/Bao_cao_SQAQC_AuraShop_Nhom09.docx`](docs/Bao_cao_SQAQC_AuraShop_Nhom09.docx) | Báo cáo Word thực hành SQA/QC chuyên đề Phân quyền kèm đồ thị [`docs/cfg_lookupByPhone.png`](docs/cfg_lookupByPhone.png) |
| 8 | [`docs/postman/LotusShop-AccessControl.postman_collection.json`](docs/postman/LotusShop-AccessControl.postman_collection.json) | Bộ kiểm thử tự động Postman/Newman kiểm tra IDOR, Fail-open Lookup & Hoa hồng B2A2C |

---

## 3. Hướng dẫn Chạy Hệ thống & Chuyển đổi Phiên bản (`v1.0 Beta` ↔ `v2.0 Production`)

### Chạy Backend (Spring Boot – Cổng `8080`)
```powershell
cd backend
# Cách 1 (Khuyên dùng khi Demo / Test nhanh không cần cấu hình MariaDB):
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=h2"

# Cách 2 (Chạy với MariaDB localhost:3306):
.\mvnw.cmd spring-boot:run

# Chạy toàn bộ Automated Integration & Security Tests:
.\mvnw.cmd test
```

### Chạy Frontend (React + TypeScript – Cổng `5173`)
```powershell
cd frontend
npm install
npm run dev
```
Truy cập ứng dụng tại: `http://localhost:5173`.

### Chuyển đổi giữa Bản Kiểm thử (`v1.0 Beta`) và Bản Hoàn chỉnh (`v2.0 Production`)
```powershell
# Bản lỗi phục vụ demo phát hiện lỗi SQA/QC:
git checkout MinhTrieu

# Bản thương mại hoàn chỉnh đã vá 100% lỗi + tích hợp JWT/RBAC B2A2C:
git checkout v2.0-production
```

---

## 4. Dữ liệu Khởi tạo Mẫu B2A2C (Seed Data)

- **8 Sản phẩm Sen & Thiên nhiên** chia 3 danh mục (`Trà & Dưỡng sinh`, `Chăm sóc & Hương trị liệu`, `Thiết kế & Quà tặng Sen`) với 3 điểm biên tồn kho:
  - *Nến Thơm Sáp Đậu Nành Bạch Liên & Gỗ Đàn Hương*: **`stock = 1`** (kiểm thử biên đặt vượt kho).
  - *Bộ Khuếch Tán Hương Sen & Đá Thạch Anh Tự Nhiên*: **`stock = 0`** (hiển thị **Hết hàng**, khóa thêm giỏ).
  - *Hạt Sen Sấy Mộc & Mật Ong Hoa Rừng*: **`stock = 3`** (kích hoạt cảnh báo sắp hết hàng `< 5`).
- **3 Đại sứ Thương hiệu B2A2C**:
  - `AMB-UEHGREEN` – *CLB Môi Trường Xanh UEH* (Hoa hồng `12%`, ưu đãi khách mua `-5%`, SĐT `0905556666`)
  - `AMB-LOTUSLIFE` – *KOC Thảo Liên – Sống Thuần Tự Nhiên* (Hoa hồng `15%`, ưu đãi khách mua `-5%`, SĐT `0918889999`)
  - `AMB-SENVIET` – *Trần Minh Khoa – Đại Sứ Quà Tặng Doanh Nghiệp* (Hoa hồng `10%`, ưu đãi khách mua `-5%`, SĐT `0934445555`)
- **2 Voucher**: `UEH10` (giảm 10% tối đa `50.000đ` cho đơn từ `200.000đ`) & `FREESHIP` (giảm `30.000đ`).
- **4 Đơn hàng mẫu** (`ORD-1001` Hoàn thành, `ORD-1002` Đang giao, `ORD-1003` Chờ xác nhận, `ORD-1004` Đã hủy) & **2 Dự án Set Quà Sen** (`GIFT-2001`, `GIFT-2002`).

---

## 5. Tóm tắt 6 Lỗi Nghiệp vụ  trên Bản `v1.0 Beta` (Đã vá sạch ở `v2.0`)

| Mã lỗi | Phân hệ | Mô tả lỗi  ở `v1.0 Beta` | Cách tái hiện nhanh trên Giao diện |
|---|---|---|---|
| **`SQA-BUG-01`** | Admin – Tạo sản phẩm | Cho phép lưu sản phẩm mới với `Giá bán = 0` hoặc **số âm** (`-50.000đ`). | **Quản trị** → **Sản phẩm Sen & Kho** → **+ Thêm sản phẩm mới** → nhập giá `0` hoặc `-50000`. |
| **`SQA-BUG-02`** | Khách hàng – Voucher `UEH10` | Đơn hàng `> 500.000đ` áp mã `UEH10` bị trừ thẳng 10% không khóa trần `50.000đ`. | Thêm *Set Quà Lụa Tơ Sen VIP* (`2.450.000đ`) → nhập `UEH10` → giảm `245.000đ` thay vì `50.000đ`. |
| **`SQA-BUG-03`** | Khách hàng – Hủy đơn | Khách hủy đơn `PENDING` không cộng hoàn lại số lượng tồn kho sản phẩm. | Tra cứu SĐT `0938112233` (`ORD-1003`) → bấm **Hủy đơn hàng** → tồn kho không tăng lại. |
| **`SQA-BUG-04`** | Khách hàng – Tra cứu đơn | Để trống SĐT hoặc nhập ký tự đặc biệt (`@@@`) làm lộ toàn bộ đơn hàng của mọi khách khác. | **Khách hàng** → **Tra cứu đơn hàng** → nhập `@@@` → bấm **Tìm kiếm**. |
| **`SQA-BUG-05`** | Đại sứ – Hoa hồng B2A2C | Tính hoa hồng thực nhận trên tổng `subtotal` trước giảm giá và cộng luôn cả đơn `PENDING` & `CANCELLED`. | **Đại sứ (B2A)** → chọn `AMB-UEHGREEN` → Hoa hồng báo `578.400đ` thay vì đúng `325.200đ`. |
| **`SQA-BUG-06`** | B2A2C – Self-Referral & Set Quà | Cho phép Đại sứ tự dùng SĐT cá nhân đặt đơn gắn mã của mình để trục lợi kép; phiếu Set Quà nhận số lượng âm/`<5`. | Đặt hàng với SĐT `0905556666` + mã `AMB-UEHGREEN`; hoặc gửi phiếu **Set Quà** với số lượng `-5`. |
