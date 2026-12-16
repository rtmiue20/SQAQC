# CẨM NANG BẢO VỆ ĐỒ ÁN SQA & QC — NHÓM 09 (UEH)
## Dự án: LOTUS SHOP (B2A2C) — Từ Phiên bản Nền (`v1.0 Beta`) Đến Phiên bản Cải tiến (`v2.0`)

Tài liệu này gom toàn bộ **kịch bản thuyết trình**, **kịch bản Live Demo 5 phút** và **15 câu hỏi phản biện chuyên sâu kèm đáp án chuẩn** để Nhóm 09 tự tin bảo vệ đạt điểm tối đa.

---

## 1. Câu chuyện Chiến lược của Dự án (Điểm nhấn mở đầu 60 giây)

> *"Thưa thầy/cô, thay vì lấy một trang web bán quần áo mẫu rồi đi mò lỗi ngẫu nhiên, Nhóm 09 xây dựng **LotusShop** — một nền tảng thương mại điện tử lấy **Hoa Sen & Thiên nhiên** làm chủ đạo theo mô hình **B2A2C (Business → Ambassador → Customer)** gắn liền với thực tế sinh viên trường Kinh tế UEH: kết nối từ nền tảng cung ứng & chế tác (Business) qua các **Đại sứ là CLB Sinh viên UEH / KOC sống xanh (Ambassador)** đến khách hàng lẻ và dịch vụ **Thiết kế Set Quà Sen sự kiện**.*
>
> *Về mặt kỹ thuật SQA/QC, nhóm triển khai **Chiến lược kiểm định hai giai đoạn (`v1.0 Beta` → `v2.0`)**: thực thi kiểm định đa tầng (quy trình IPO 5 bước + Inspection 6 bước + White-box CFG/McCabe + JUnit/Newman CI/CD) trên phiên bản nền **`v1.0 Beta`** (commit `529b622`) để phát hiện **6 lỗi nghiệp vụ trọng yếu (`SQA-BUG-01..06`)** và **10 lỗ hổng phân quyền/bảo mật (`DEF-AC-001..010`)**, sau đó nâng cấp lên phiên bản **`v2.0`** xác nhận khắc phục **16/16 khiếm khuyết đã ghi nhận (Defect Closure Rate = 100%)** và vượt qua 100% tập kiểm thử hồi quy."*

---

## 2. Phân vai Thuyết trình 12 Phút cho 5 Thành viên Nhóm 09

| Thời lượng | Thành viên | Nội dung trình bày cốt lõi | Tài liệu chiếu |
|---|---|---|---|
| **0:00 – 2:30** | **Nguyễn Văn Minh Triều** (`31241027455` – QA Lead) | Tầm nhìn LotusShop B2A2C, chiến lược 2 phiên bản (`v1.0 Beta` vs `v2.0`), quy trình IPO 5 bước, RACI, kết quả Inspection Test Plan (`26.7% → 100%`) và RTM `18/18` yêu cầu. | `01_SRS`, `02_Test_Plan`, `MinhTrieu_SQA_Evidence.md` |
| **2:30 – 5:00** | **Hà Ngọc Thiện** (`31241021658` – Reviewer) | Ma trận phân quyền ACM 4 vai trò (`Guest`, `Customer`, `Ambassador`, `Admin`) trên 20 API Endpoints; chỉ ra khoảng trống thiết kế SRS ban đầu và kết quả Code Review Checklist. | `03_ACM_and_Full_Defect_Catalog.md` |
| **5:00 – 7:30** | **Triệu Nguyễn Huỳnh Khang** (`31241022785` – Static Analyst) | Phân tích hộp trắng CFG & McCabe $V(G)$ cho `lookupByPhone` ($V(G)=4$, 3/4 nhánh fail-open lộ đơn) và lỗi vòng lặp tính hoa hồng Đại sứ `AMB-UEHGREEN` (`SQA-BUG-05`). | `04_WhiteBox_CFG` & `docs/cfg_lookupByPhone.png` |
| **7:30 – 10:00** | **Ngô Trọng Phúc** (`31241020074` – QC) | Live Demo tái hiện nhanh lỗi trên bản `v1.0 Beta` (lộ đơn `@@@`, hoa hồng khống `578.400đ`, IDOR hủy đơn khách khác bằng Postman Collection Runner). | Giao diện Web `v1.0` & Postman |
| **10:00 – 12:00** | **Nguyễn Phúc Vương** (`31241025017` – Developer) | Demo chuyển sang nhánh `v2.0-production`: kiến trúc Spring Security 6 + JWT + RBAC, chạy `.\mvnw.cmd test` xanh 100% toàn bộ Regression & Security Suite, tổng kết CI/CD GitHub Actions. | Nhánh `v2.0-production` & GitHub Actions |

---

## 3. Kịch bản Live Demo Đối chiếu `v1.0 Beta` ↔ `v2.0 Production` (Mượt & Không Rủi Ro)

### Bước A — Demo Bản `v1.0 Beta` (Đang ở nhánh `MinhTrieu`)
1. Chạy Backend (chế độ H2 cực nhanh không lo lệch mật khẩu DB trên máy chiếu):
   ```powershell
   cd backend
   .\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=h2"
   ```
2. Chạy Frontend:
   ```powershell
   cd frontend
   npm run dev
   ```
3. Mở `http://localhost:5173` chiếu nhanh 3 lỗi đắt giá nhất trong 60 giây:
   - **Lỗi B2A2C Hoa hồng (`SQA-BUG-05` & `DEF-AC-009`)**: Bấm thẳng vào tab **Đại sứ (B2A)** mà không cần đăng nhập → Chọn `AMB-UEHGREEN` → Chỉ cho hội đồng thấy Doanh thu hoàn thành là `2.710.000 ₫` (12% lẽ ra chỉ `325.200 ₫`), nhưng Hoa hồng bán lẻ lại báo **`578.400 ₫`** vì cộng luôn cả đơn đã hủy `ORD-1004`!
   - **Lỗi Rò rỉ Dữ liệu (`SQA-BUG-04`)**: Qua tab **Khách hàng → Tra cứu đơn hàng** → Gõ `@@@` bấm **Tìm kiếm** → Toàn bộ 4 đơn hàng, SĐT và địa chỉ nhà riêng của mọi khách hàng hiện ra.
   - **Lỗi Trần Voucher (`SQA-BUG-02`)**: Thêm *Set Quà Tặng Lụa Tơ Sen VIP* (`2.450.000 ₫`) vào giỏ → Áp mã `UEH10` → Hệ thống giảm thẳng `245.000 ₫` thay vì trần tối đa `50.000 ₫`.

### Bước B — Chuyển sang Bản Hoàn chỉnh `v2.0 Production` (Sau Feedback QA/QC)
```powershell
git checkout v2.0-production
cd backend
.\mvnw.cmd test
```
- Chiếu màn hình terminal: **Toàn bộ Test Nghiệp vụ + 12 Test Bảo mật JWT/RBAC (`AccessControlSecurityTest`) PASS 100%!**
- Khởi chạy lại `v2.0-production` trên trình duyệt:
  - Giao diện có **Đăng nhập JWT** với tài khoản mẫu 1-click (`Admin`, `Đại sứ CLB UEH Green`, ` Đại sứ Thảo Liên`, `Khách hàng Minh Anh`).
  - Khách chưa đăng nhập hoặc Đại sứ A không thể xem trộm Dashboard của Đại sứ B (`403 Forbidden`).
  - Hoa hồng `AMB-UEHGREEN` hiển thị chuẩn xác **`325.200 ₫`**; tra cứu `@@@` bị chặn `400`; `UEH10` khóa đúng trần `50.000 ₫`; hủy đơn hoàn kho chính xác; Đại sứ tự mua bằng SĐT cá nhân bị chặn Self-Referral!

---

## 4. Bộ 15 Câu Hỏi Hội Đồng Phản Biện Thường Hỏi & Đáp Án Mẫu Sắc Bén

1. **Hỏi: Sự khác biệt giữa SQA và QC được nhóm thể hiện cụ thể thế nào trong dự án LotusShop?**
   - **Đáp:** **SQA (Đảm bảo chất lượng – hướng quy trình, phòng ngừa)** được thể hiện qua việc thiết lập mô hình IPO, Work Instructions `WI-01..05`, ma trận RACI, thực hiện Inspection trên SRS & Test Plan (nâng mức đạt checklist từ `26.7%` lên `100%` trước khi test), chuẩn hóa Issue/PR Template và dựng cổng CI/CD tự động. **QC (Kiểm soát chất lượng – hướng sản phẩm, phát hiện)** được thể hiện qua việc thực thi Code Review, vẽ CFG, chạy JUnit MockMvc & Postman/Newman trên sản phẩm để phát hiện 16 lỗi cụ thể (`SQA-BUG-01..06` và `DEF-AC-001..010`) rồi retest xác nhận bản vá trên `v2.0`.

2. **Hỏi: Tại sao nhóm lưu giữ song song hai mốc phiên bản `v1.0 Beta` và `v2.0` trong kho mã nguồn?**
   - **Đáp:** Việc lưu vết hai mốc phiên bản (`v1.0.0-beta` commit `529b622` và `v2.0.0` commit `da3cfc4` → HEAD `c9c8994`) giúp hội đồng có thể trực tiếp đối chiếu trước–sau cải tiến, kiểm chứng vòng đời khép kín của 16 khiếm khuyết (`Open → Assigned → Fixed → Retest & Regression → Closed`, đạt **Defect Closure Rate = 100%**) và đánh giá khách quan hiệu quả của các công cụ kiểm thử tự động & CI/CD. Nhóm cũng phân biệt rõ Defect Closure Rate với DDP (vốn chỉ xác lập đầy đủ sau giai đoạn vận hành thương mại thực tế).

3. **Hỏi: Hàm `lookupByPhone` có độ phức tạp McCabe $V(G) = 4$ (rất thấp, dưới ngưỡng 10), tại sao nhóm vẫn kết luận hàm này có rủi ro nghiêm trọng?**
   - **Đáp:** Vì $V(G)$ chỉ đo **độ phức tạp cấu trúc và số đường kiểm thử tối thiểu (Testability)** chứ không đo tính đúng đắn về ngữ nghĩa bảo mật. Với $V(G)=4$, hàm rất dễ phủ 100% nhánh bằng 4 test case, nhưng do lập trình theo tư duy **Fail-Open** (đầu vào lỗi lại gọi `findAll()`), tới 3/4 đường độc lập (75%) làm lộ toàn bộ dữ liệu khách hàng. Ở `v2.0`, nhóm chuyển sang **Fail-Closed** ($V(G)=1$, đầu vào sai ném `400` ngay).

4. **Hỏi: Mô hình B2A2C sinh ra những rủi ro chất lượng phần mềm đặc thù nào khác với B2C truyền thống?**
   - **Đáp:** B2C truyền thống chỉ có quan hệ Mua–Bán, còn B2A2C có tầng trung gian **Đại sứ (Ambassador)** hưởng hoa hồng và cấp ưu đãi đối tác. Điều này tạo ra 3 rủi ro đặc thù mà nhóm đã kiểm thử: (1) **Sai lệch đối soát hoa hồng** khi đơn áp voucher hoặc bị hủy (`SQA-BUG-05`); (2) **Gian lận Self-Referral** khi Đại sứ tự đặt đơn qua mã của mình để trục lợi kép (`SQA-BUG-06A`); và (3) **IDOR ngang giữa các Đại sứ** khi Đại sứ A xem được tệp khách và doanh số của Đại sứ B (`DEF-AC-009`).

5. **Hỏi: Nếu chỉ ẩn nút "Quản trị" và "Portal Đại sứ" trên giao diện React khi chưa đăng nhập thì có đóng được lỗi `DEF-AC-001` không?**
   - **Đáp:** Tuyệt đối **không**. Ẩn nút trên React (`RoleGuard`) chỉ cải thiện UX và tiêu chí `AC-D01/D02`. Kẻ tấn công vẫn gọi trực tiếp REST API qua `curl` hoặc Postman. Ranh giới bảo mật thật sự bắt buộc phải nằm ở Backend (`SecurityFilterChain` + `JwtAuthenticationFilter` + `@PreAuthorize`), như nhóm đã chứng minh bằng `AccessControlSecurityTest` ở bản `v2.0`.

6. **Hỏi: Phân biệt lỗ hổng Phân quyền Dọc (Vertical) và Phân quyền Ngang (Horizontal / IDOR) trên chính dự án LotusShop?**
   - **Đáp:** **Phân quyền dọc (BFLA – OWASP API5)** là leo thang lên vai trò cao hơn, ví dụ `Guest`/`Customer` gọi được `DELETE /api/products/{id}` hoặc `POST /api/seed/reset` của `Admin` (`DEF-AC-001`, `003`). **Phân quyền ngang (BOLA/IDOR – OWASP API1)** là hai người cùng cấp vai trò nhưng xâm phạm dữ liệu của nhau, ví dụ `Customer A` hủy đơn `ORD-1003` của `Customer B` (`DEF-AC-002`) hoặc Đại sứ `AMB-LOTUSLIFE` xem bảng hoa hồng của `AMB-UEHGREEN` (`DEF-AC-009`).

7. **Hỏi: Tại sao khi thêm Spring Security vào bản v2.0, nếu không sửa `GlobalExceptionHandler` thì lỗi sai quyền `@PreAuthorize` lại có nguy cơ trả về `500 Internal Server Error` thay vì `403`?**
   - **Đáp:** Đây là phát hiện rất quan trọng từ đợt Inspection (`AC-E01`): `@PreAuthorize` ném `AccessDeniedException` bên trong tầng DispatcherServlet/AOP; nếu `GlobalExceptionHandler` có `@ExceptionHandler(Exception.class)` bắt toàn bộ ngoại lệ chung mà không khai báo riêng handler cho `AccessDeniedException` (hoặc không ném lại cho Spring Security xử lý), nó sẽ nuốt ngoại lệ và trả về `500`. Ở bản `v2.0`, nhóm đã xử lý tường minh trả đúng `403 Forbidden` kèm Audit Log.

8. **Hỏi: Nhóm xử lý bài toán dữ liệu kiểm thử bị thay đổi sau mỗi lần chạy test (State Pollution) như thế nào?**
   - **Đáp:** Ở kiểm thử tích hợp JUnit (`@BeforeEach`), nhóm gọi `DataSeeder.resetSeedData()` trong môi trường H2 độc lập để khôi phục chính xác trạng thái chuẩn (8 sản phẩm Sen, 2 voucher, 3 Đại sứ, 4 đơn hàng, 2 dự án set quà) trước mỗi test method. Ngoài ra, danh sách sản phẩm Đại sứ khuyên dùng được ánh xạ động theo chỉ số thứ tự thay vì cứng hóa `id` tự tăng, đảm bảo reset bao nhiêu lần cũng không gãy liên kết.

9. **Hỏi: Tại sao trong `ci-sqa.yml`, bước chạy Newman trên bản `v1.0 Beta` lại đặt `continue-on-error: true`?**
   - **Đáp:** Vì bộ Postman Collection được viết theo **kỳ vọng bảo mật chuẩn (To-Be)** (kỳ vọng API chặn IDOR trả `403` và chặn `@@@`). Khi chạy trên bản `v1.0 Beta` đang cài lỗi, Newman chắc chắn báo FAIL ở các assertion bảo mật và xuất file `newman-report.json` làm **bằng chứng lỗi tự động trên CI** mà không chặn việc xuất artifact báo cáo. Còn trên bản `v2.0 Production`, toàn bộ kiểm thử bảo mật đều PASS 100%.

10. **Hỏi: Nhóm dùng kỹ thuật thiết kế Test Case hộp đen nào cho Voucher `UEH10` và Tồn kho?**
    - **Đáp:** Kết hợp **Phân hoạch tương đương (Equivalence Partitioning)** và **Phân tích giá trị biên (Boundary Value Analysis)**:
      - Với `UEH10` (đơn tối thiểu `200k`, trần giảm `50k` tương ứng điểm gãy `subtotal = 500k`): test 3 vùng `< 200k` (`150k` → lỗi `400`), vùng `[200k, 500k]` (`300k` → giảm `30k`), và vùng `> 500k` (`1.000k` → phát hiện `SQA-BUG-02` giảm `100k` thay vì `50k`).
      - Với Tồn kho: dữ liệu mẫu thiết kế sẵn đúng 3 điểm biên `stock = 0` (khóa mua), `stock = 1` (mua 1 thành công về 0, mua 2 báo lỗi `400`) và `stock = 3` (`< 5`, kích hoạt cảnh báo sắp hết hàng trên Dashboard).

11. **Hỏi: Cơ chế Non-conformity (NC) của nhóm hoạt động ra sao nếu một Developer tự ý merge code sửa lỗi mà không viết Regression Test?**
    - **Đáp:** Đó là một **NC-Process (Sai lệch quy trình)**. QA Lead ghi nhận Issue gắn nhãn `NC-Process`, yêu cầu bổ sung JUnit Regression Test và cấu hình Branch Protection kết hợp GitHub Actions `ci-sqa.yml` làm hành động phòng ngừa (Preventive Action) để không PR nào có thể merge nếu thiếu test xanh.

12. **Hỏi: Tại sao `order_items.product_id` trong CSDL lại không đặt khóa ngoại cứng `ON DELETE RESTRICT` hay `CASCADE` tới bảng `products`?**
    - **Đáp:** Đây là quyết định thiết kế bảo toàn lịch sử kế toán: `order_items` lưu **snapshot** tên sản phẩm, danh mục, đơn giá tại thời điểm mua. Khi Admin xóa một sản phẩm ngừng kinh doanh khỏi kệ hàng, hóa đơn lịch sử và doanh thu trên Dashboard vẫn giữ nguyên toàn vẹn, không bị mất dòng chi tiết đơn hàng.

13. **Hỏi: Trong bốn tiêu chí đánh giá CASE Tools (Compatibility, Usability, Maintainability, Manageability), tại sao nhóm kết hợp cả Postman và JUnit MockMvc mà không chỉ chọn một?**
    - **Đáp:** Hai công cụ bù trừ điểm yếu cho nhau: **Postman** có *Usability = 5/5* (trực quan, dễ demo trực tiếp và chụp minh chứng HTTP), nhưng *Maintainability = 3/5* khi API thay đổi; ngược lại **JUnit 5 + MockMvc** có *Maintainability = 5/5* và *Compatibility = 5/5* vì nằm chung mã nguồn Java, biên dịch tĩnh cùng kiểu dữ liệu và chặn lỗi hồi quy ngay trong `mvnw test`.

14. **Hỏi: Khi nâng cấp lên bản `v2.0 Production`, mật khẩu người dùng và khóa ký JWT được bảo vệ như thế nào?**
    - **Đáp:** Mật khẩu tài khoản (`admin`, `uehgreen`, `thaolien`, `minhanh`) được băm một chiều bằng **`BCryptPasswordEncoder`** (không lưu plaintext); khóa ký JWT chuẩn HMAC-SHA256 tối thiểu 256-bit được đọc qua cấu hình môi trường `${JWT_SECRET}`, và phiên làm việc đặt ở chế độ `SessionCreationPolicy.STATELESS`.

15. **Hỏi: Nếu sau buổi bảo vệ này nhóm đưa LotusShop B2A2C ra vận hành thực tế cho các CLB tại UEH, bước cải tiến chất lượng tiếp theo là gì?**
    - **Đáp:** (1) Chuyển lưu trữ JWT trên trình duyệt từ `sessionStorage` sang `HttpOnly + Secure Cookie` kèm CSRF Token; (2) Bổ sung khóa bi quan/lạc quan (`@Version` Optimistic Locking) trên cột `Product.stock` để chống Race Condition khi Flash Sale hàng trăm sinh viên đặt cùng một hộp quà cuối cùng (`stock = 1`); và (3) Tích hợp cổng thanh toán QR tự động đối soát trạng thái `COMPLETED` để giải ngân hoa hồng cho CLB.
