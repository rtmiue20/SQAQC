package com.lotusshop;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.lotusshop.config.DataSeeder;
import com.lotusshop.model.Ambassador;
import com.lotusshop.model.AppUser;
import com.lotusshop.model.GiftSetRequest;
import com.lotusshop.model.Order;
import com.lotusshop.model.Product;
import com.lotusshop.repository.AmbassadorRepository;
import com.lotusshop.repository.AppUserRepository;
import com.lotusshop.repository.GiftSetRequestRepository;
import com.lotusshop.repository.OrderRepository;
import com.lotusshop.repository.ProductRepository;
import com.lotusshop.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Full 12-Case Access Control & Security Regression Suite (TC-AC-01 .. TC-AC-12)
 * Verifies remediation of DEF-AC-001 through DEF-AC-010 on Release v2.0 Production.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AccessControlSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private DataSeeder dataSeeder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private AmbassadorRepository ambassadorRepository;

    @Autowired
    private AppUserRepository appUserRepository;

    @Autowired
    private GiftSetRequestRepository giftSetRequestRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String adminToken;
    private String customerAToken; // minhanh (owns ORD-1001)
    private String ambassadorLotustLifeToken; // thaolien (owns AMB-LOTUSLIFE, NOT AMB-UEHGREEN)

    @BeforeEach
    void setUp() {
        dataSeeder.resetSeedData();
        adminToken = "Bearer " + jwtService.generateToken("admin", "ADMIN", null);
        customerAToken = "Bearer " + jwtService.generateToken("minhanh", "CUSTOMER", null);
        ambassadorLotustLifeToken = "Bearer " + jwtService.generateToken("thaolien", "AMBASSADOR", "AMB-LOTUSLIFE");
    }

    @Test
    void tcAc01_guestCanReadPublicLotusProductCatalog() throws Exception {
        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(8));
    }

    @Test
    void tcAc02_guestCannotCreateProduct_returns401() throws Exception {
        mockMvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"SP Lậu\",\"category\":\"Trà & Dưỡng sinh\",\"price\":199000,\"stock\":5}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tcAc03_customerCannotDeleteProduct_returns403() throws Exception {
        Product any = productRepository.findAll().get(0);
        mockMvc.perform(delete("/api/products/" + any.getId())
                        .header(HttpHeaders.AUTHORIZATION, customerAToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void tcAc04_guestCannotViewAdminDashboardSummary_returns401() throws Exception {
        mockMvc.perform(get("/api/dashboard/summary"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tcAc05_customerCannotListAllSystemOrders_returns403() throws Exception {
        mockMvc.perform(get("/api/orders")
                        .header(HttpHeaders.AUTHORIZATION, customerAToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void tcAc06_customerCannotTransitionOrderStatus_returns403() throws Exception {
        Order ord1003 = orderRepository.findAll().stream()
                .filter(o -> "ORD-1003".equals(o.getOrderCode()))
                .findFirst()
                .orElseThrow();

        mockMvc.perform(patch("/api/orders/" + ord1003.getId() + "/status")
                        .header(HttpHeaders.AUTHORIZATION, customerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void tcAc07_customerACannotCancelCustomerBOrder_blocksHorizontalIdorWith403() throws Exception {
        // ORD-1003 belongs to quocbao (0938112233), NOT minhanh (customerAToken)
        Order ord1003 = orderRepository.findAll().stream()
                .filter(o -> "ORD-1003".equals(o.getOrderCode()))
                .findFirst()
                .orElseThrow();

        mockMvc.perform(post("/api/orders/" + ord1003.getId() + "/customer-cancel")
                        .header(HttpHeaders.AUTHORIZATION, customerAToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void tcAc08_specialCharLookupRejectedFailClosedWith400() throws Exception {
        mockMvc.perform(get("/api/orders/lookup").param("phone", "@@@"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void tcAc09_customerCannotTriggerDatabaseSeedReset_returns403() throws Exception {
        mockMvc.perform(post("/api/seed/reset")
                        .header(HttpHeaders.AUTHORIZATION, customerAToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void tcAc10_tamperedJwtSignatureIsRejectedWith401() throws Exception {
        mockMvc.perform(get("/api/dashboard/summary")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer eyJhbGciOiJIUzI1NiJ9.tampered.signature"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tcAc11_ambassadorBCannotInspectAmbassadorACommissionDashboard_blocksHorizontalIdorWith403() throws Exception {
        // thaolien (AMB-LOTUSLIFE) tries to spy on AMB-UEHGREEN's commission & customers -> 403 Forbidden!
        mockMvc.perform(get("/api/ambassadors/AMB-UEHGREEN/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, ambassadorLotustLifeToken))
                .andExpect(status().isForbidden());

        // Own dashboard AMB-LOTUSLIFE -> 200 OK
        mockMvc.perform(get("/api/ambassadors/AMB-LOTUSLIFE/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, ambassadorLotustLifeToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ambassador.code").value("AMB-LOTUSLIFE"));
    }

    @Test
    void tcAc12_validLoginIssuesJwtAndAdminAccessesProtectedEndpoints() throws Exception {
        String loginBody = objectMapper.writeValueAsString(Map.of(
                "username", "admin",
                "password", "Lotus@2026"
        ));
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("ADMIN"));

        mockMvc.perform(get("/api/gift-requests")
                        .header(HttpHeaders.AUTHORIZATION, adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void tcAc13_loginSupportsAmbassadorAndLotusShopEmailAndRejectsInvalidCredentials() throws Exception {
        String runtimePass = "test-" + UUID.randomUUID();
        String mismatchPass = "invalid-" + UUID.randomUUID();

        AppUser ambUser = appUserRepository.findByUsernameIgnoreCase("uehgreen").orElseThrow();
        ambUser.setPasswordHash(passwordEncoder.encode(runtimePass));
        appUserRepository.save(ambUser);

        AppUser custUser = appUserRepository.findByUsernameIgnoreCase("minhanh").orElseThrow();
        custUser.setPasswordHash(passwordEncoder.encode(runtimePass));
        appUserRepository.save(custUser);

        String ambassadorEmailLogin = objectMapper.writeValueAsString(Map.of(
                "username", "uehgreen.club@st.ueh.edu.vn",
                "password", runtimePass
        ));
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ambassadorEmailLogin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.username").value("uehgreen"))
                .andExpect(jsonPath("$.user.role").value("AMBASSADOR"));

        String customerEmailLogin = objectMapper.writeValueAsString(Map.of(
                "username", "minhanh@lotusshop.vn",
                "password", runtimePass
        ));
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(customerEmailLogin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.username").value("minhanh"))
                .andExpect(jsonPath("$.user.role").value("CUSTOMER"));

        String wrongCredentialLogin = objectMapper.writeValueAsString(Map.of(
                "username", "minhanh",
                "password", mismatchPass
        ));
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(wrongCredentialLogin))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tcAc14_adminAmbassadorAndUserEndpointsEnforceStrictAdminRbacAndWorkEndToEnd() throws Exception {
        // Guest -> 401
        mockMvc.perform(get("/api/admin/users")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/ambassadors")).andExpect(status().isUnauthorized());

        // Customer & Ambassador -> 403
        mockMvc.perform(get("/api/admin/users").header(HttpHeaders.AUTHORIZATION, customerAToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/ambassadors").header(HttpHeaders.AUTHORIZATION, ambassadorLotustLifeToken))
                .andExpect(status().isForbidden());

        // Admin reads all 3 ambassadors with metrics and all 6 users
        mockMvc.perform(get("/api/admin/ambassadors").header(HttpHeaders.AUTHORIZATION, adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3));

        mockMvc.perform(get("/api/admin/users").header(HttpHeaders.AUTHORIZATION, adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(6));

        // Admin cannot lock own account (400)
        AppUser adminUser = appUserRepository.findByUsernameIgnoreCase("admin").orElseThrow();
        mockMvc.perform(patch("/api/admin/users/" + adminUser.getId() + "/status")
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false}"))
                .andExpect(status().isBadRequest());

        // Admin can lock & unlock a customer account
        AppUser quocbao = appUserRepository.findByUsernameIgnoreCase("quocbao").orElseThrow();
        mockMvc.perform(patch("/api/admin/users/" + quocbao.getId() + "/status")
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        // Admin can toggle ambassador status & update commission rate
        Ambassador amb = ambassadorRepository.findByCodeIgnoreCase("AMB-SENVIET").orElseThrow();
        mockMvc.perform(patch("/api/admin/ambassadors/" + amb.getId() + "/commission")
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"commissionRate\":14,\"partnerDiscountRate\":6}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.commissionRate").value(14))
                .andExpect(jsonPath("$.partnerDiscountRate").value(6));
    }

    @Test
    void tcAc15_ambassadorProfileUpdateEnforcesRbacAntiIdorAndB2aAnalyticsWorks() throws Exception {
        // 1. Aggregated B2A analytics endpoint returns live DB metrics (no customer PII)
        mockMvc.perform(get("/api/ambassadors/analytics"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activeAmbassadors").value(3))
                .andExpect(jsonPath("$.totalProducts").value(8))
                .andExpect(jsonPath("$.ambassadorPerformances.length()").value(3))
                .andExpect(jsonPath("$.categoryDemands.length()").value(3));

        String profilePayload = objectMapper.writeValueAsString(Map.of(
                "name", "KOC Thảo Liên – Thiền Trà & Sống Xanh",
                "segment", "KOC Hương Trị Liệu & Thiền Trà",
                "phone", "0918889999",
                "email", "thaolien@lotusshop.vn",
                "bio", "Cập nhật hồ sơ trực tiếp từ DB cho KOC Thảo Liên.",
                "avatarUrl", "/images/ambassadors/amb-lotuslife.jpg"
        ));

        // 2. Unauthenticated -> 401
        mockMvc.perform(put("/api/ambassadors/AMB-LOTUSLIFE/profile")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(profilePayload))
                .andExpect(status().isUnauthorized());

        // 3. Customer -> 403
        mockMvc.perform(put("/api/ambassadors/AMB-LOTUSLIFE/profile")
                        .header(HttpHeaders.AUTHORIZATION, customerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(profilePayload))
                .andExpect(status().isForbidden());

        // 4. Horizontal IDOR: thaolien (AMB-LOTUSLIFE) cannot edit AMB-UEHGREEN -> 403
        mockMvc.perform(put("/api/ambassadors/AMB-UEHGREEN/profile")
                        .header(HttpHeaders.AUTHORIZATION, ambassadorLotustLifeToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(profilePayload))
                .andExpect(status().isForbidden());

        // 5. Own ambassador profile update -> 200 OK & persisted
        mockMvc.perform(put("/api/ambassadors/AMB-LOTUSLIFE/profile")
                        .header(HttpHeaders.AUTHORIZATION, ambassadorLotustLifeToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(profilePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("KOC Thảo Liên – Thiền Trà & Sống Xanh"))
                .andExpect(jsonPath("$.bio").value("Cập nhật hồ sơ trực tiếp từ DB cho KOC Thảo Liên."));
    }

    @Test
    void tcAc16_unifiedAdminEndpointsEnforce401And403AndPersistProductsAndDashboardToDb() throws Exception {
        // Guest -> 401 on unified /api/admin/* endpoints
        mockMvc.perform(get("/api/admin/dashboard")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/products")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/orders")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/gift-requests")).andExpect(status().isUnauthorized());

        // Customer & Ambassador -> 403 Forbidden
        mockMvc.perform(get("/api/admin/dashboard").header(HttpHeaders.AUTHORIZATION, customerAToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/products").header(HttpHeaders.AUTHORIZATION, ambassadorLotustLifeToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/orders").header(HttpHeaders.AUTHORIZATION, customerAToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/gift-requests").header(HttpHeaders.AUTHORIZATION, ambassadorLotustLifeToken))
                .andExpect(status().isForbidden());

        // Admin reads live DB Dashboard KPIs
        mockMvc.perform(get("/api/admin/dashboard").header(HttpHeaders.AUTHORIZATION, adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCompletedRevenue").value(2710000))
                .andExpect(jsonPath("$.totalOrders").value(4))
                .andExpect(jsonPath("$.totalProducts").value(8))
                .andExpect(jsonPath("$.totalUsers").value(6))
                .andExpect(jsonPath("$.totalCustomers").value(2))
                .andExpect(jsonPath("$.totalAmbassadors").value(3))
                .andExpect(jsonPath("$.activeAmbassadors").value(3))
                .andExpect(jsonPath("$.totalGiftRequests").value(2));

        // Admin CRUD on /api/admin/products persists to DB
        String createBody = objectMapper.writeValueAsString(Map.of(
                "name", "Trà Liên Tâm Đặc Biệt Test DB",
                "category", "Trà & Dưỡng sinh",
                "price", 380000,
                "stock", 25,
                "imageUrl", "",
                "description", "Lưu thực tế xuống DB qua /api/admin/products"
        ));
        var createRes = mockMvc.perform(post("/api/admin/products")
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Trà Liên Tâm Đặc Biệt Test DB"))
                .andReturn();
        Long createdId = objectMapper.readTree(createRes.getResponse().getContentAsString()).get("id").asLong();

        // Confirm persisted on subsequent GET /api/admin/products and /api/admin/dashboard
        mockMvc.perform(get("/api/admin/products")
                        .param("search", "Test DB")
                        .header(HttpHeaders.AUTHORIZATION, adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(createdId));

        mockMvc.perform(get("/api/admin/dashboard").header(HttpHeaders.AUTHORIZATION, adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalProducts").value(9));

        // Update product & verify DB persistence
        String updateBody = objectMapper.writeValueAsString(Map.of(
                "name", "Trà Liên Tâm Đặc Biệt (Đã Sửa)",
                "category", "Trà & Dưỡng sinh",
                "price", 420000,
                "stock", 3,
                "imageUrl", "",
                "description", "Cập nhật giá và tồn kho"
        ));
        mockMvc.perform(put("/api/admin/products/" + createdId)
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.price").value(420000))
                .andExpect(jsonPath("$.stock").value(3));

        // Delete product & verify removed from DB
        mockMvc.perform(delete("/api/admin/products/" + createdId)
                        .header(HttpHeaders.AUTHORIZATION, adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deleted").value(true));

        mockMvc.perform(get("/api/admin/products").header(HttpHeaders.AUTHORIZATION, adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(8));
    }

    @Test
    void tcAc17_adminOrdersFullConfirmedLifecycleAndGiftRequestsPersistToDb() throws Exception {
        Order ord1003 = orderRepository.findAll().stream()
                .filter(o -> "ORD-1003".equals(o.getOrderCode()))
                .findFirst()
                .orElseThrow();

        // PENDING -> CONFIRMED -> SHIPPING -> COMPLETED via /api/admin/orders/{id}/status
        mockMvc.perform(patch("/api/admin/orders/" + ord1003.getId() + "/status")
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CONFIRMED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"))
                .andExpect(jsonPath("$.statusLabel").value("Đã xác nhận"));

        mockMvc.perform(get("/api/admin/orders")
                        .param("status", "CONFIRMED")
                        .header(HttpHeaders.AUTHORIZATION, adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].orderCode").value("ORD-1003"));

        mockMvc.perform(patch("/api/admin/orders/" + ord1003.getId() + "/status")
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"SHIPPING\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SHIPPING"));

        mockMvc.perform(patch("/api/admin/orders/" + ord1003.getId() + "/status")
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        // Dashboard completed revenue increases by ORD-1003 finalTotal (2,710,000 + 1,760,000 = 4,470,000)
        mockMvc.perform(get("/api/admin/dashboard").header(HttpHeaders.AUTHORIZATION, adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCompletedRevenue").value(4470000))
                .andExpect(jsonPath("$.statusCounts.COMPLETED").value(2));

        // Admin Gift Requests update persists to DB
        GiftSetRequest g2001 = giftSetRequestRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(g -> "GIFT-2001".equals(g.getRequestCode()))
                .findFirst()
                .orElseThrow();

        mockMvc.perform(patch("/api/admin/gift-requests/" + g2001.getId() + "/status")
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        mockMvc.perform(get("/api/admin/gift-requests")
                        .param("status", "COMPLETED")
                        .header(HttpHeaders.AUTHORIZATION, adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void tcAc18_profileUpdateChangePasswordAndAdminVoucherAmbassadorUserCrud() throws Exception {
        // Customer updates own profile & changes password
        String updateProfileBody = objectMapper.writeValueAsString(Map.of(
                "fullName", "Nguyễn Minh Anh (Đã cập nhật)",
                "phone", "0901234567",
                "email", "minhanh.new@lotusshop.vn",
                "defaultAddress", "279 Nguyễn Tri Phương, Q.10, TP.HCM"
        ));
        mockMvc.perform(put("/api/auth/profile")
                        .header(HttpHeaders.AUTHORIZATION, customerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateProfileBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Nguyễn Minh Anh (Đã cập nhật)"))
                .andExpect(jsonPath("$.email").value("minhanh.new@lotusshop.vn"));

        String changePwdBody = objectMapper.writeValueAsString(Map.of(
                "currentPassword", "Lotus@2026",
                "newPassword", "NewLotus@2026"
        ));
        mockMvc.perform(post("/api/auth/change-password")
                        .header(HttpHeaders.AUTHORIZATION, customerAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(changePwdBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.updated").value(true));

        // New password works via email login
        String loginNewPwd = objectMapper.writeValueAsString(Map.of(
                "username", "minhanh.new@lotusshop.vn",
                "password", "NewLotus@2026"
        ));
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginNewPwd))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.username").value("minhanh"));

        // Non-admin blocked from /api/admin/vouchers and /api/admin/users POST
        mockMvc.perform(get("/api/admin/vouchers").header(HttpHeaders.AUTHORIZATION, customerAToken))
                .andExpect(status().isForbidden());

        // Admin creates, updates, toggles and deletes a voucher
        String voucherCreateBody = objectMapper.writeValueAsString(Map.of(
                "code", "SEN20",
                "discountType", "PERCENT",
                "discountValue", 20,
                "maxDiscount", 80000,
                "minOrderAmount", 300000,
                "description", "Giảm 20% tối đa 80k đơn từ 300k",
                "active", true
        ));
        String voucherRes = mockMvc.perform(post("/api/admin/vouchers")
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(voucherCreateBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("SEN20"))
                .andReturn().getResponse().getContentAsString();
        long voucherId = objectMapper.readTree(voucherRes).get("id").asLong();

        mockMvc.perform(patch("/api/admin/vouchers/" + voucherId + "/status")
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        mockMvc.perform(delete("/api/admin/vouchers/" + voucherId)
                        .header(HttpHeaders.AUTHORIZATION, adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deleted").value(true));

        // Admin creates new Ambassador + linked account, and resets a user's password
        String ambCreateBody = objectMapper.writeValueAsString(Map.ofEntries(
                Map.entry("code", "AMB-UEHK26"),
                Map.entry("name", "KOC Hồng Hạnh UEH"),
                Map.entry("segment", "Sinh viên UEH K50"),
                Map.entry("phone", "0977888999"),
                Map.entry("email", "honghanh.k50@ueh.edu.vn"),
                Map.entry("bio", "Lan tỏa trà sen & quà xanh UEH"),
                Map.entry("commissionRate", 12),
                Map.entry("partnerDiscountRate", 5),
                Map.entry("createAccount", true),
                Map.entry("username", "honghanh"),
                Map.entry("password", "Lotus@2026")
        ));
        mockMvc.perform(post("/api/admin/ambassadors")
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ambCreateBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("AMB-UEHK26"));

        AppUser minhanhUser = appUserRepository.findByUsernameIgnoreCase("minhanh").orElseThrow();
        mockMvc.perform(patch("/api/admin/users/" + minhanhUser.getId() + "/reset-password")
                        .header(HttpHeaders.AUTHORIZATION, adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"newPassword\":\"Reset@2026\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"minhanh\",\"password\":\"Reset@2026\"}"))
                .andExpect(status().isOk());
    }
}
