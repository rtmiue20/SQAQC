# Minh chứng SQA cá nhân – Nguyễn Văn Minh Triều

> Vai trò: **Nhóm trưởng / QA & Inspector** (Quy trình SQA, Rà soát Test Plan & SRS, Ma trận truy vết RTM, Phân tích rủi ro, Audit tuân thủ) | Nhóm: **Nhóm 09**
> Dự án: **LotusShop (B2A2C – Thương mại Sản phẩm Sen & Thiên nhiên)** | MSSV: **31241027455**
> Kho mã nguồn: `https://github.com/rtmiue20/SQAQC.git` | Nhánh kiểm thử: `MinhTrieu` (`v1.0-beta`) → Nhánh hoàn chỉnh: `v2.0-production`

---

## 1. Phần việc của tôi trong Nhóm 09

| # | Nhiệm vụ | Sản phẩm bàn giao | Vị trí trong repo |
|---|---|---|---|
| 1 | Thiết lập quy trình IPO, Work Instructions (`WI-01`..`WI-05`) & ma trận RACI | Quy trình SQA/QC & cơ chế Non-conformity | `docs/Bao_cao_SQAQC_AuraShop_Nhom09.docx` (Phần 1) |
| 2 | Rà soát cá nhân Test Plan v0.1 đối chiếu SRS B2A2C theo checklist 15 tiêu chí | Checklist cá nhân (mục 3), Nhật ký phát hiện (mục 4) | `docs/MinhTrieu_SQA_Evidence.md` & `docs/sqa-defense/02_Test_Plan_RTM_and_Inspection.md` |
| 3 | Lập Ma trận Truy vết Hai chiều (SRS ↔ Test Plan ↔ Test Cases ↔ Defects) | RTM 18/18 yêu cầu (100% độ bao phủ) | Mục 5 & `docs/sqa-defense/02_Test_Plan_RTM_and_Inspection.md` |
| 4 | Phân tích rủi ro nghiệp vụ B2A2C & phân quyền bảo mật | Bảng đánh giá rủi ro `P × I` | Mục 6 & `docs/sqa-defense/03_ACM_and_Full_Defect_Catalog.md` |
| 5 | Thiết lập cổng kiểm soát CI/CD tự động (Build, JUnit, Static Security Scan, Newman) | GitHub Actions Pipelines (`ci-sqa.yml`, `cd-release.yml`) | `.github/workflows/ci-sqa.yml` (commit `d78908f`) |
| 6 | Tổng hợp Hồ sơ Bảo vệ Đồ án & nghiệm thu bản vá `v2.0-production` | Bộ 5 tài liệu bảo vệ & Regression Report | `docs/sqa-defense/` |

---

## 2. Quá trình rà soát cá nhân (Desk Check & Inspection)

- **Tài liệu đối chiếu:** Test Plan v0.1, SRS LotusShop B2A2C v1.0 (`REQ-01` → `REQ-18`), mã nguồn thực tế commit `754f147` & `3f0ca50`.
- **Phương pháp:** Peer/Desk Check theo checklist 15 tiêu chí chuẩn IEEE 829 / ISTQB, đối chiếu từng endpoint của 7 Controller với đặc tả nghiệp vụ B2A2C (Business – Ambassador – Customer).
- **Thời gian rà soát:** 4.5 giờ (từ ngày `04/12/2026` đến `07/12/2026`).
- **Công cụ hỗ trợ:** GitHub Issues/PR Template, Markdown RTM, JUnit 5 MockMvc, Postman/Newman, GitHub Actions Static Audit.

---

## 3. Checklist cá nhân đánh giá Test Plan ban đầu (v0.1 → v1.0)

`Đ` = Đạt, `K` = Không đạt ở bản dự thảo v0.1 trước khi Inspection.

| # | Tiêu chí đánh giá | v0.1 | v1.0 (Sau sửa) | Ghi chú rà soát của Minh Triều |
|---|---|---|---|---|
| 1 | Có định danh, phiên bản, đồng bộ tên dự án LotusShop nhất quán | K | Đ | Bản cũ lẫn tên Aura Store và LotusShop (`F11`) – đã đồng bộ 100% sang LotusShop B2A2C |
| 2 | Mục tiêu kiểm thử rõ ràng, gắn với mục tiêu chất lượng & bảo mật | Đ | Đ | Xác định rõ mục tiêu phát hiện lỗi nghiệp vụ B2A2C & lỗ hổng phân quyền/bảo mật trên v1.0 Beta |
| 3 | Nêu rõ phạm vi cần kiểm thử (In-Scope) và ngoài phạm vi (Out-of-Scope) | K | Đ | v0.1 thiếu mục Ngoài phạm vi (cổng thanh toán ngân hàng thật, vận chuyển bên thứ 3) (`F01`) |
| 4 | Hạng mục kiểm thử bao phủ 100% yêu cầu gồm cả B2A2C Đại sứ & Set Quà | K | Đ | v0.1 bỏ sót nhóm yêu cầu phân quyền, hoa hồng Đại sứ & dịch vụ Set Quà (`F01`) |
| 5 | Có ma trận truy vết hai chiều (Requirements ↔ Test Cases ↔ Defects) | K | Đ | Đã bổ sung RTM hai chiều phủ kín `REQ-01`..`REQ-18` (`F08`) |
| 6 | Chiến lược và 4 mức kiểm thử phù hợp (Static, Integration, API, UI) | Đ | Đ | Kết hợp White-box CFG + JUnit MockMvc + Postman/Newman + UI E2E |
| 7 | Có tiêu chí vào/ra (Entry/Exit), đình chỉ/tiếp tục rõ ràng | K | Đ | Bổ sung ngưỡng Exit: 0 lỗi S1/S2 mở, Pass rate ≥ 95%, 100% endpoint Admin trả 401/403 (`F02`) |
| 8 | Tiêu chí đạt/không đạt định lượng được (NFR & SLA phản hồi API) | K | Đ | Đổi từ "chạy nhanh" sang ngưỡng định lượng API `< 300ms` trên H2/MariaDB (`F10`) |
| 9 | Mô tả đầy đủ môi trường kiểm thử (JDK 21, Node 20, MariaDB 11 / H2) | K | Đ | Chuẩn hóa cấu hình local & GitHub Actions Ubuntu Runner (`F04`, `F06`) |
| 10 | Phân công vai trò & trách nhiệm RACI cụ thể cho 5 thành viên | K | Đ | Đã lập bảng RACI rõ ràng cho QA, QC, Dev, Reviewer, Static Analyst (`F07`) |
| 11 | Có lịch trình theo mốc kiểm thử & đóng lỗi rõ ràng | K | Đ | Chia 5 giai đoạn theo quy trình `WI-01` → `WI-05` (`F03`) |
| 12 | Nêu rõ bộ công cụ CASE Tools và đánh giá 4 tiêu chí | Đ | Đ | GitHub, Postman/Newman, JUnit 5 MockMvc, SonarQube, Checkstyle, ESLint |
| 13 | Có phân tích rủi ro nghiệp vụ (hoa hồng khống, âm kho) & bảo mật (IDOR) | K | Đ | Lập bảng rủi ro `P × I` cho 8 rủi ro trọng yếu (`F09`) |
| 14 | Phân loại mức độ lỗi (S1–S3) nhất quán với chuẩn OWASP/CWE | K | Đ | Chuẩn hóa Defect Template gắn mã OWASP API Top 10:2023 & CWE (`F05`, `F12`) |
| 15 | Ngôn ngữ rõ ràng, có thể tái lập kiểm thử độc lập | Đ | Đ | Kèm nút/API `POST /api/seed/reset` tái lập môi trường test trong 1 giây |

**Kết quả Inspection:** Bản dự thảo v0.1 đạt **4/15 (26.7%)** → Sau đợt rà soát & cải tiến lên Test Plan v1.0 đạt **15/15 (100%)**.

---

## 4. Nhật ký vấn đề trọng yếu do tôi phát hiện & điều phối xử lý

| Mã | Mức độ | Loại | Mô tả phát hiện | Bước phát hiện | Trạng thái | Minh chứng trong repo |
|---|---|---|---|---|---|---|
| `F01` | Critical | Đầy đủ / SRS | Thiếu yêu cầu xác thực/phân quyền (`REQ-18`) & quy tắc tính hoa hồng Đại sứ (`REQ-15`, `REQ-16`) | Rà soát cá nhân | Đã đóng | `docs/sqa-defense/01_SRS_LotusShop_B2A2C_v1.0.md` |
| `F02` | Major | Quy trình | Test Plan chưa có Entry/Exit Criteria cho cổng bảo mật CI/CD | Họp Inspection | Đã đóng | `.github/workflows/ci-sqa.yml` (`d78908f`) |
| `F08` | Major | Truy vết | Chưa liên kết Test Case với mã lỗi nghiệp vụ `SQA-BUG-01..06` và `DEF-AC-001..010` | Rà soát cá nhân | Đã đóng | `docs/sqa-defense/02_Test_Plan_RTM_and_Inspection.md` |
| `F10` | Major | Đo lường | Yêu cầu phi chức năng chưa có ngưỡng thời gian phản hồi & độ phức tạp McCabe $V(G) \le 10$ | Họp Inspection | Đã đóng | `docs/sqa-defense/04_WhiteBox_CFG_and_Automation_Report.md` |
| `F11` | Minor | Nhất quán | Tên thương hiệu chưa đồng bộ giữa mã nguồn (`com.lotusshop`) và giao diện cũ (`AURA STORE`) | Rà soát mã nguồn | Đã đóng | Đồng bộ toàn diện sang **LotusShop B2A2C** |

**Tổng số vấn đề cá nhân nêu:** **5** (Critical: **1**, Major: **3**, Minor: **1**).

---

## 5. Ma trận Truy vết Yêu cầu (RTM) Tổng hợp cho LotusShop B2A2C

| Mã YC | Nội dung yêu cầu (SRS v1.0) | Hạng mục Test Plan | Test Cases tự động & thủ công | Lỗi phát hiện ở v1.0 Beta | Trạng thái v2.0 |
|---|---|---|---|---|---|
| `REQ-01` | Hiển thị danh mục sản phẩm Sen & trạng thái biên tồn kho (`0`, `<5`) | `TP-01` | `TC-CAT-01..03`, `seedDataAndDashboardKpis` | Không | Verified |
| `REQ-02` | Tìm kiếm, lọc theo 3 danh mục Sen & sắp xếp theo giá | `TP-02` | `TC-CAT-04..07` | Không | Verified |
| `REQ-03` | Quản lý giỏ hàng bền vững & chặn vượt tồn kho thực tế | `TP-03` | `TC-CART-01..04`, `checkoutDeductsStock` | Không | Verified |
| `REQ-04` | Đặt hàng, chuẩn hóa SĐT (9–12 chữ số) & trừ tồn kho tức thời | `TP-04` | `TC-ORD-01..04`, `checkoutDeductsStock` | Không | Verified |
| `REQ-05` | Khách hàng hủy đơn `PENDING` và hoàn lại đúng tồn kho | `TP-05` | `TC-ORD-05`, `sqaBug03_customerCancel` | **`SQA-BUG-03`** | Fixed & Verified |
| `REQ-06` | Chống hủy đơn trái phép của khách hàng khác (Anti-IDOR) | `TP-06` | `TC-AC-07` (Postman & JUnit) | **`DEF-AC-002`** | Fixed & Verified |
| `REQ-07` | Tra cứu đơn hàng an toàn, từ chối SĐT rỗng/ký tự đặc biệt (Fail-closed) | `TP-07` | `TC-AC-08`, `sqaBug04_orderLookupLeaks` | **`SQA-BUG-04`**, **`DEF-AC-004`** | Fixed & Verified |
| `REQ-08` | Áp dụng mã giảm giá cố định (`FREESHIP`) & kiểm tra đơn tối thiểu | `TP-08` | `TC-VOU-01..02` | Không | Verified |
| `REQ-09` | Áp dụng mã giảm theo % (`UEH10`) tuân thủ trần giảm tối đa `50.000đ` | `TP-09` | `TC-VOU-03..04`, `sqaBug02_ueh10Voucher` | **`SQA-BUG-02`** | Fixed & Verified |
| `REQ-10` | Admin thêm/sửa/xóa sản phẩm Sen, bắt buộc `Giá bán > 0` & `Tồn kho ≥ 0` | `TP-10` | `TC-ADM-01..04`, `sqaBug01_createProduct` | **`SQA-BUG-01`** | Fixed & Verified |
| `REQ-11` | Admin điều phối vòng đời đơn hàng (`PENDING → SHIPPING → COMPLETED/CANCELLED`) | `TP-11` | `TC-ADM-05..08` | Không | Verified |
| `REQ-12` | Dashboard thống kê doanh thu đơn `COMPLETED`, AOV & cảnh báo sắp hết hàng | `TP-12` | `TC-ADM-09`, `seedDataAndDashboardKpis` | **`DEF-AC-005`** (lộ public) | Fixed & Verified |
| `REQ-13` | Bảo vệ API tiện ích `POST /api/seed/reset` chỉ dành cho Admin môi trường test | `TP-13` | `TC-AC-09`, `TC-AC-10` | **`DEF-AC-003`** | Fixed & Verified |
| `REQ-14` | Góc Tuyển Chọn Đại sứ B2A2C & ưu đãi đối tác `-5%` khi mua qua mã Đại sứ | `TP-14` | `TC-B2A-01..03` | Không | Verified |
| `REQ-15` | Tính hoa hồng Đại sứ chính xác trên `finalTotal` của đơn `COMPLETED` (đơn hủy = 0đ) | `TP-15` | `TC-B2A-05`, `sqaBug05_ambassadorCommission` | **`SQA-BUG-05`** | Fixed & Verified |
| `REQ-16` | Chặn Đại sứ tự dùng SĐT cá nhân đặt đơn gắn mã của chính mình (Anti Self-Referral) | `TP-16` | `TC-B2A-06A`, `sqaBug06_selfReferral` | **`SQA-BUG-06A`** | Fixed & Verified |
| `REQ-17` | Dịch vụ đặt Set Quà Sen thiết kế riêng (`quantity ≥ 5`, `budgetPerSet ≥ 150.000đ`) | `TP-17` | `TC-B2A-06B`, `sqaBug06_giftRequest` | **`SQA-BUG-06B`**, **`DEF-AC-010`** | Fixed & Verified |
| `REQ-18` | Xác thực JWT & phân quyền RBAC 4 vai trò (`Guest`, `Customer`, `Ambassador`, `Admin`) + Audit Log | `TP-18` | `TC-AC-01..12` (`AccessControlSecurityTest`) | **`DEF-AC-001`..`009`** | Fixed & Verified |

- **Độ bao phủ yêu cầu (Requirement Coverage):** Dự thảo v0.1 đạt `8/18 (44.4%)` → Bản chính thức v1.0 đạt **`18/18 (100%)`**.

---

## 6. Phân tích Rủi ro Chất lượng & Bảo mật (`Điểm = P × I`, thang 1–5)

| ID | Rủi ro trong mô hình LotusShop B2A2C | Xác suất (P) | Tác động (I) | Điểm | Biện pháp kiểm soát SQA/QC |
|---|---|---|---|---|---|
| `R1` | Thất thoát tài chính kép do tính hoa hồng Đại sứ trên cả đơn hủy & vượt trần voucher | 5 | 5 | **25** | Kiểm thử biên `SQA-BUG-02`, `SQA-BUG-05` bằng JUnit MockMvc tự động trên mọi PR |
| `R2` | Chiếm quyền Admin / xóa toàn bộ CSDL qua API công khai không có JWT (`DEF-AC-001`, `003`) | 5 | 5 | **25** | Quét tĩnh tự động trong `ci-sqa.yml` + triển khai Spring Security 6 & JWT ở `v2.0` |
| `R3` | Rò rỉ thông tin cá nhân (tên, SĐT, địa chỉ) của toàn bộ khách hàng & doanh số Đại sứ khác | 4 | 5 | **20** | Phân tích hộp trắng CFG hàm `lookupByPhone` ($V(G)=4 \rightarrow 1$, fail-closed) + Postman Newman |
| `R4` | Lạm dụng Self-Referral (Đại sứ tự mua hàng qua mã của mình để trục lợi chiết khấu + hoa hồng) | 4 | 4 | **16** | Bổ sung rule đối chiếu SĐT/tài khoản Đại sứ (`REQ-16` / `TC-B2A-06A`) |
| `R5` | Sai lệch tồn kho thực tế khi khách hủy đơn không hoàn kho (`SQA-BUG-03`) | 4 | 4 | **16** | Kiểm thử đối xứng luồng Khách hủy vs Admin hủy trong `LotusShopIntegrationTest` |

---

## 7. Đo lường Hiệu quả Hoạt động SQA & QC (Trước vs Sau)

| Chỉ số đo lường (SQA Metrics) | Công thức tính | Bản dự thảo (v0.1) | Bản kiểm thử SQA (v1.0 Beta) | Bản hoàn chỉnh (v2.0 Production) |
|---|---|---|---|---|
| **Độ bao phủ yêu cầu (RTM Coverage)** | Số REQ có TC / Tổng REQ | 44.4% (8/18) | **100% (18/18 v1.0; 20/20 v2.0)** | **100% (20/20 REQ)** |
| **Mức tuân thủ Checklist Test Plan** | Số tiêu chí Đạt / 15 | 26.7% (4/15) | **100% (15/15 tiêu chí; đóng 14/14 F01–F14)** | **100% (15/15 tiêu chí)** |
| **Xác nhận khắc phục lỗi nghiệp vụ** | Defect Closure Rate (Đã đóng / Đã ghi nhận) | — | **Phát hiện 6 lỗi (`SQA-BUG-01..06`)** | **100% CLOSED (6/6 đóng, 0 lỗi mở)** |
| **Xác nhận khắc phục lỗ hổng bảo mật** | Security defects closed / logged | — | **Phát hiện 10 lỗi (`DEF-AC-001..010`)** | **100% CLOSED (10/10 đóng, 0 lỗi mở)** |
| **Độ phức tạp McCabe hàm `lookupByPhone`** | $V(G) = e - n + 2$ | — | $V(G) = 4$ (3/4 nhánh lộ dữ liệu) | **$V(G) = 1$ (0 nhánh lộ dữ liệu)** |
| **Tỷ lệ Pass bộ Test Tự động (Pass Rate)** | Passed TCs / Total Executed Automated TCs | — | Xác nhận tái hiện lỗi nền v1.0 Beta | **100% Pass (23/23 v2.0; 27/27 HEAD; 6/6 Newman)** |
| **Hiệu năng phản hồi API (H2 đơn luồng)** | Đo thực nghiệm N=20/API trên 8 endpoints | — | Chưa chuẩn hóa đo đạc | **Avg = 27.8 ms (≤ 300ms); Max = 91.6 ms (≤ 500ms)** |

> **Lưu ý hiệu đính Vòng 2:** Do hệ thống chưa vận hành thương mại thực tế sau phát hành, nhóm công bố **Defect Closure Rate = 100% (16/16 lỗi đã ghi nhận)** và không khẳng định `DDP = 100%` cho toàn phần mềm. Điểm đánh giá theo khung ISO/IEC 25010:2011 (`2,58 → 4,59/5,0`, tăng `+78,16%` chưa làm tròn / `+77,9%` làm tròn) là mô hình tự đánh giá nội bộ theo Rubric của nhóm, không phải chứng nhận ISO chính thức.
