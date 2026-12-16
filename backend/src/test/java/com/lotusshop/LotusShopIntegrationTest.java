package com.lotusshop;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lotusshop.config.DataSeeder;
import com.lotusshop.model.OrderStatus;
import com.lotusshop.model.Product;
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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class LotusShopIntegrationTest {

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

    private String adminBearer;
    private String customerMinhAnhBearer;
    private String ambassadorUehGreenBearer;

    @BeforeEach
    void resetSeedBeforeEach() {
        var res = dataSeeder.resetSeedData();
        assertThat(res.productsCount()).isEqualTo(8);
        assertThat(res.vouchersCount()).isEqualTo(2);
        assertThat(res.ordersCount()).isEqualTo(4);
        assertThat(res.ambassadorsCount()).isEqualTo(3);
        assertThat(res.giftRequestsCount()).isEqualTo(2);

        adminBearer = "Bearer " + jwtService.generateToken("admin", "ADMIN", null);
        customerMinhAnhBearer = "Bearer " + jwtService.generateToken("minhanh", "CUSTOMER", null);
        ambassadorUehGreenBearer = "Bearer " + jwtService.generateToken("uehgreen", "AMBASSADOR", "AMB-UEHGREEN");
    }

    @Test
    void seedDataAndDashboardKpisMatchSpecification() throws Exception {
        List<Product> products = productRepository.findAll();
        assertThat(products).hasSize(8);
        assertThat(products).anyMatch(p -> p.getStock() == 1);
        assertThat(products).anyMatch(p -> p.getStock() == 0);

        mockMvc.perform(get("/api/dashboard/summary")
                        .header(HttpHeaders.AUTHORIZATION, adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalCompletedRevenue").value(2710000))
                .andExpect(jsonPath("$.totalOrders").value(4))
                .andExpect(jsonPath("$.lowStockCount").value(3))
                .andExpect(jsonPath("$.averageOrderValue").value(2710000));
    }

    @Test
    void fixSqaBug01_createAndEditProductBothRejectZeroAndNegativePrice() throws Exception {
        String zeroPricePayload = objectMapper.writeValueAsString(Map.of(
                "name", "Trà Sen Test Giá 0",
                "category", "Trà & Dưỡng sinh",
                "price", 0,
                "stock", 10,
                "imageUrl", ""
        ));

        mockMvc.perform(post("/api/products")
                        .header(HttpHeaders.AUTHORIZATION, adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(zeroPricePayload))
                .andExpect(status().isBadRequest());

        String negativePricePayload = objectMapper.writeValueAsString(Map.of(
                "name", "Tinh Dầu Sen Test Giá Âm",
                "category", "Chăm sóc & Hương trị liệu",
                "price", -50000,
                "stock", 5
        ));

        mockMvc.perform(post("/api/products")
                        .header(HttpHeaders.AUTHORIZATION, adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(negativePricePayload))
                .andExpect(status().isBadRequest());

        // Valid positive price succeeds
        String validPayload = objectMapper.writeValueAsString(Map.of(
                "name", "Trà Sen Tuyết Cổ Thụ",
                "category", "Trà & Dưỡng sinh",
                "price", 520000,
                "stock", 15
        ));
        MvcResult created = mockMvc.perform(post("/api/products")
                        .header(HttpHeaders.AUTHORIZATION, adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.price").value(520000))
                .andReturn();

        Long createdId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(put("/api/products/" + createdId)
                        .header(HttpHeaders.AUTHORIZATION, adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(negativePricePayload))
                .andExpect(status().isBadRequest());
    }

    @Test
    void fixSqaBug02_ueh10VoucherEnforces50kMaxDiscountCapAbove500kSubtotal() throws Exception {
        mockMvc.perform(post("/api/vouchers/validate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"UEH10\",\"subtotal\":150000}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/vouchers/validate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"UEH10\",\"subtotal\":300000}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.discountAmount").value(30000));

        // [FIXED SQA-BUG-02] Above 500k (1,000,000) -> strictly capped at 50,000 VND
        mockMvc.perform(post("/api/vouchers/validate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"UEH10\",\"subtotal\":1000000}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.discountAmount").value(50000))
                .andExpect(jsonPath("$.finalTotal").value(950000));
    }

    @Test
    void checkoutDeductsStockRejectsOverStockAndCapsVoucherDiscount() throws Exception {
        Product boundaryOne = productRepository.findAll().stream()
                .filter(p -> p.getStock() == 1)
                .findFirst()
                .orElseThrow();

        String overStockOrder = objectMapper.writeValueAsString(Map.of(
                "customerName", "Tester",
                "customerPhone", "0909998888",
                "customerAddress", "TP.HCM",
                "items", List.of(Map.of("productId", boundaryOne.getId(), "quantity", 2))
        ));
        mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(overStockOrder))
                .andExpect(status().isBadRequest());

        String validOrder = objectMapper.writeValueAsString(Map.of(
                "customerName", "Nguyễn Minh Anh",
                "customerPhone", "0901234567",
                "customerAddress", "TP.HCM",
                "voucherCode", "UEH10",
                "items", List.of(Map.of("productId", boundaryOne.getId(), "quantity", 1))
        ));
        mockMvc.perform(post("/api/orders")
                        .header(HttpHeaders.AUTHORIZATION, customerMinhAnhBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validOrder))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.discountAmount").value(50000)); // Capped at 50,000 instead of 75,000!

        assertThat(productRepository.findById(boundaryOne.getId()).orElseThrow().getStock()).isEqualTo(0);
    }

    @Test
    void fixSqaBug03_bothCustomerCancelAndAdminCancelRestoreInventoryAndZeroCommission() throws Exception {
        Product target = productRepository.findAll().stream()
                .filter(p -> p.getStock() >= 10)
                .findFirst()
                .orElseThrow();
        int initialStock = target.getStock();

        String orderBody = objectMapper.writeValueAsString(Map.of(
                "customerName", "Nguyễn Minh Anh",
                "customerPhone", "0901234567",
                "customerAddress", "Quận 10, TP.HCM",
                "ambassadorCode", "AMB-UEHGREEN",
                "items", List.of(Map.of("productId", target.getId(), "quantity", 2))
        ));

        MvcResult createRes = mockMvc.perform(post("/api/orders")
                        .header(HttpHeaders.AUTHORIZATION, customerMinhAnhBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderBody))
                .andExpect(status().isCreated())
                .andReturn();

        Long orderId = objectMapper.readTree(createRes.getResponse().getContentAsString()).get("id").asLong();
        assertThat(productRepository.findById(target.getId()).orElseThrow().getStock())
                .isEqualTo(initialStock - 2);

        // [FIXED SQA-BUG-03] Authenticated owner cancels -> stock restored to initialStock & commissionAmount = 0
        mockMvc.perform(post("/api/orders/" + orderId + "/customer-cancel")
                        .header(HttpHeaders.AUTHORIZATION, customerMinhAnhBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.commissionAmount").value(0));

        assertThat(productRepository.findById(target.getId()).orElseThrow().getStock())
                .isEqualTo(initialStock);

        // Admin cancel also restores stock
        var pendingOrder = orderRepository.findAll().stream()
                .filter(o -> o.getStatus() == OrderStatus.PENDING)
                .findFirst()
                .orElseThrow();
        Long seededProductId = pendingOrder.getItems().get(0).getProductId();
        int seededQty = pendingOrder.getItems().get(0).getQuantity();
        int stockBeforeAdminCancel = productRepository.findById(seededProductId).orElseThrow().getStock();

        mockMvc.perform(patch("/api/orders/" + pendingOrder.getId() + "/status")
                        .header(HttpHeaders.AUTHORIZATION, adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CANCELLED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        assertThat(productRepository.findById(seededProductId).orElseThrow().getStock())
                .isEqualTo(stockBeforeAdminCancel + seededQty);
    }

    @Test
    void fixSqaBug04_orderLookupIsFailClosedAndRejectsBlankOrSpecialCharacters() throws Exception {
        MvcResult exactRes = mockMvc.perform(get("/api/orders/lookup").param("phone", "0901234567"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode exactArray = objectMapper.readTree(exactRes.getResponse().getContentAsString());
        assertThat(exactArray.size()).isEqualTo(1);

        // [FIXED SQA-BUG-04] Blank & special-character queries fail-closed with 400 Bad Request
        mockMvc.perform(get("/api/orders/lookup").param("phone", ""))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/orders/lookup").param("phone", "   "))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/orders/lookup").param("phone", "@#$%"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void fixSqaBug05_ambassadorCommissionComputedStrictlyOnCompletedNetFinalTotal() throws Exception {
        // [FIXED SQA-BUG-05] AMB-UEHGREEN (12%) earns 12% * 2,710,000 (ORD-1001 COMPLETED finalTotal) = 325,200 VND!
        // ORD-1003 (PENDING: 1,760,000) goes to pendingCommission (211,200 VND), ORD-1004 (CANCELLED) = 0 VND.
        mockMvc.perform(get("/api/ambassadors/AMB-UEHGREEN/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, ambassadorUehGreenBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalReferredOrders").value(3))
                .andExpect(jsonPath("$.completedOrdersCount").value(1))
                .andExpect(jsonPath("$.earnedCommission").value(325200))
                .andExpect(jsonPath("$.pendingCommission").value(211200));
    }

    @Test
    void fixSqaBug06_blocksAmbassadorSelfReferralAndEnforcesGiftSetMinimums() throws Exception {
        Product item = productRepository.findAll().stream()
                .filter(p -> p.getStock() >= 10)
                .findFirst()
                .orElseThrow();

        // [FIXED SQA-BUG-06A] Ambassador using own phone 0905556666 + AMB-UEHGREEN is blocked with 400
        String selfReferralOrder = objectMapper.writeValueAsString(Map.of(
                "customerName", "Đại sứ Tự Mua",
                "customerPhone", "0905556666",
                "customerAddress", "Cơ sở B UEH",
                "ambassadorCode", "AMB-UEHGREEN",
                "items", List.of(Map.of("productId", item.getId(), "quantity", 1))
        ));

        mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(selfReferralOrder))
                .andExpect(status().isBadRequest());

        // [FIXED SQA-BUG-06B] Custom Gift Set Request with quantity < 5 or negative is rejected with 400
        String invalidGiftRequest = objectMapper.writeValueAsString(Map.of(
                "requesterName", "Tester Set Quà Âm",
                "requesterPhone", "0903112233",
                "organizationName", "CLB Test",
                "occasion", "Hội thảo",
                "quantity", -10,
                "budgetPerSet", 500000,
                "ambassadorCode", "AMB-UEHGREEN"
        ));

        mockMvc.perform(post("/api/gift-requests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidGiftRequest))
                .andExpect(status().isBadRequest());

        // Valid Custom Gift Set Request (>= 5 sets, >= 150,000 VND) succeeds
        String validGiftRequest = objectMapper.writeValueAsString(Map.of(
                "requesterName", "CLB Khởi Nghiệp UEH",
                "requesterPhone", "0903112233",
                "organizationName", "UEH Startup Club",
                "occasion", "Quà Diễn Giả Demo Day",
                "quantity", 20,
                "budgetPerSet", 500000,
                "ambassadorCode", "AMB-UEHGREEN"
        ));

        mockMvc.perform(post("/api/gift-requests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validGiftRequest))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estimatedTotal").value(10000000))
                .andExpect(jsonPath("$.estimatedCommission").value(800000));
    }

    @Test
    void giftRequestLookupMyAndHistoricalCommissionIntegrity() throws Exception {
        // Fail-closed gift request lookup
        mockMvc.perform(get("/api/gift-requests/lookup").param("phone", "@@@"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/gift-requests/lookup").param("phone", "0903112233"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].requestCode").value("GIFT-2001"));

        // Authenticated customer creates a gift request and sees it in /my and can cancel while NEW
        String giftPayload = objectMapper.writeValueAsString(Map.of(
                "requesterName", "Nguyễn Minh Anh",
                "requesterPhone", "0901234567",
                "organizationName", "CLB Sống Xanh",
                "occasion", "Hội nghị Mùa Thu",
                "quantity", 10,
                "budgetPerSet", 250000,
                "ambassadorCode", "AMB-UEHGREEN"
        ));
        String createdGift = mockMvc.perform(post("/api/gift-requests")
                        .header(HttpHeaders.AUTHORIZATION, customerMinhAnhBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(giftPayload))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long giftId = objectMapper.readTree(createdGift).get("id").asLong();

        mockMvc.perform(get("/api/gift-requests/my")
                        .header(HttpHeaders.AUTHORIZATION, customerMinhAnhBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));

        // Admin updates gift quote notes + budgetPerSet cleanly
        mockMvc.perform(patch("/api/admin/gift-requests/" + giftId + "/status")
                        .header(HttpHeaders.AUTHORIZATION, adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"QUOTED\",\"notes\":\"Đã gửi mẫu hộp tre qua email\",\"budgetPerSet\":300000}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estimatedTotal").value(3000000))
                .andExpect(jsonPath("$.estimatedCommission").value(240000))
                .andExpect(jsonPath("$.notes").value("Đã gửi mẫu hộp tre qua email"));

        // Historical completed order commission remains 325,200 even if Admin updates AMB-UEHGREEN rate to 20%
        MvcResult ambListRes = mockMvc.perform(get("/api/admin/ambassadors")
                        .header(HttpHeaders.AUTHORIZATION, adminBearer))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode ambArr = objectMapper.readTree(ambListRes.getResponse().getContentAsString());
        long uehGreenId = -1;
        for (JsonNode n : ambArr) {
            if ("AMB-UEHGREEN".equals(n.get("code").asText())) {
                uehGreenId = n.get("id").asLong();
            }
        }
        assertThat(uehGreenId).isPositive();

        mockMvc.perform(patch("/api/admin/ambassadors/" + uehGreenId + "/commission")
                        .header(HttpHeaders.AUTHORIZATION, adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"commissionRate\":20,\"partnerDiscountRate\":5}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.earnedCommission").value(325200));

        mockMvc.perform(get("/api/ambassadors/AMB-UEHGREEN/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, ambassadorUehGreenBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.earnedCommission").value(325200))
                .andExpect(jsonPath("$.giftServiceCommission").value(0))
                .andExpect(jsonPath("$.pendingGiftCommission").value(1800000));
    }
}
