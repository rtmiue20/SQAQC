package com.lotusshop.controller;

import com.lotusshop.dto.AdminAmbassadorResponse;
import com.lotusshop.dto.AdminCreateAmbassadorRequest;
import com.lotusshop.dto.AdminCreateUserRequest;
import com.lotusshop.dto.AdminResetPasswordRequest;
import com.lotusshop.dto.AdminUpdateAmbassadorRequest;
import com.lotusshop.dto.AdminUserResponse;
import com.lotusshop.dto.AdminVoucherRequest;
import com.lotusshop.dto.DashboardSummaryResponse;
import com.lotusshop.dto.GiftSetRequestResponse;
import com.lotusshop.dto.OrderResponse;
import com.lotusshop.dto.ProductRequest;
import com.lotusshop.dto.ProductResponse;
import com.lotusshop.dto.ProductUpdateRequest;
import com.lotusshop.dto.UpdateActiveStatusRequest;
import com.lotusshop.dto.UpdateAmbassadorCommissionRequest;
import com.lotusshop.dto.UpdateGiftRequestStatusRequest;
import com.lotusshop.dto.UpdateOrderStatusRequest;
import com.lotusshop.dto.UpdateUserRoleRequest;
import com.lotusshop.dto.VoucherResponse;
import com.lotusshop.model.GiftRequestStatus;
import com.lotusshop.model.OrderStatus;
import com.lotusshop.model.UserRole;
import com.lotusshop.service.AdminManagementService;
import com.lotusshop.service.DashboardService;
import com.lotusshop.service.GiftSetRequestService;
import com.lotusshop.service.OrderService;
import com.lotusshop.service.ProductService;
import com.lotusshop.service.VoucherService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminManagementController {

    private final AdminManagementService adminManagementService;
    private final DashboardService dashboardService;
    private final ProductService productService;
    private final OrderService orderService;
    private final GiftSetRequestService giftSetRequestService;
    private final VoucherService voucherService;

    public AdminManagementController(
            AdminManagementService adminManagementService,
            DashboardService dashboardService,
            ProductService productService,
            OrderService orderService,
            GiftSetRequestService giftSetRequestService,
            VoucherService voucherService
    ) {
        this.adminManagementService = adminManagementService;
        this.dashboardService = dashboardService;
        this.productService = productService;
        this.orderService = orderService;
        this.giftSetRequestService = giftSetRequestService;
        this.voucherService = voucherService;
    }

    // ==================== DASHBOARD OVERVIEW ====================

    @GetMapping("/dashboard")
    public ResponseEntity<DashboardSummaryResponse> getDashboard() {
        return ResponseEntity.ok(dashboardService.getSummary());
    }

    // ==================== PRODUCT MANAGEMENT ====================

    @GetMapping("/products")
    public ResponseEntity<List<ProductResponse>> getProducts(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String stockStatus,
            @RequestParam(required = false, defaultValue = "default") String sort
    ) {
        return ResponseEntity.ok(productService.getAdminProducts(search, category, stockStatus, sort));
    }

    @PostMapping("/products")
    public ResponseEntity<ProductResponse> createProduct(@Valid @RequestBody ProductRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.createProduct(request));
    }

    @PutMapping("/products/{id}")
    public ResponseEntity<ProductResponse> updateProduct(
            @PathVariable Long id,
            @Valid @RequestBody ProductUpdateRequest request
    ) {
        return ResponseEntity.ok(productService.updateProduct(id, request));
    }

    @DeleteMapping("/products/{id}")
    public ResponseEntity<Map<String, Object>> deleteProduct(@PathVariable Long id) {
        productService.deleteProduct(id);
        return ResponseEntity.ok(Map.of("deleted", true, "id", id));
    }

    // ==================== ORDER MANAGEMENT ====================

    @GetMapping("/orders")
    public ResponseEntity<List<OrderResponse>> getOrders(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(orderService.getAllOrders(status, search));
    }

    @PatchMapping("/orders/{id}/status")
    public ResponseEntity<OrderResponse> updateOrderStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateOrderStatusRequest request
    ) {
        return ResponseEntity.ok(orderService.updateOrderStatusByAdmin(id, request.status()));
    }

    // ==================== GIFT SET REQUESTS (B2A) ====================

    @GetMapping("/gift-requests")
    public ResponseEntity<List<GiftSetRequestResponse>> getGiftRequests(
            @RequestParam(required = false) GiftRequestStatus status,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(giftSetRequestService.getRequests(status, search));
    }

    @PatchMapping("/gift-requests/{id}/status")
    public ResponseEntity<GiftSetRequestResponse> updateGiftRequestStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateGiftRequestStatusRequest request
    ) {
        return ResponseEntity.ok(giftSetRequestService.updateStatus(id, request));
    }

    // ==================== VOUCHER MANAGEMENT ====================

    @GetMapping("/vouchers")
    public ResponseEntity<List<VoucherResponse>> getVouchers(
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(voucherService.getAdminVouchers(active, search));
    }

    @PostMapping("/vouchers")
    public ResponseEntity<VoucherResponse> createVoucher(
            @Valid @RequestBody AdminVoucherRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(voucherService.createVoucher(request, authentication.getName()));
    }

    @PutMapping("/vouchers/{id}")
    public ResponseEntity<VoucherResponse> updateVoucher(
            @PathVariable Long id,
            @Valid @RequestBody AdminVoucherRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(voucherService.updateVoucher(id, request, authentication.getName()));
    }

    @PatchMapping("/vouchers/{id}/status")
    public ResponseEntity<VoucherResponse> updateVoucherStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateActiveStatusRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(voucherService.updateVoucherStatus(id, request.active(), authentication.getName()));
    }

    @DeleteMapping("/vouchers/{id}")
    public ResponseEntity<Map<String, Object>> deleteVoucher(
            @PathVariable Long id,
            Authentication authentication
    ) {
        voucherService.deleteVoucher(id, authentication.getName());
        return ResponseEntity.ok(Map.of("deleted", true, "id", id));
    }

    // ==================== AMBASSADORS & COMMISSIONS ====================

    @GetMapping("/ambassadors")
    public ResponseEntity<List<AdminAmbassadorResponse>> getAmbassadors(
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(adminManagementService.getAllAmbassadorsWithMetrics(active, search));
    }

    @PostMapping("/ambassadors")
    public ResponseEntity<AdminAmbassadorResponse> createAmbassador(
            @Valid @RequestBody AdminCreateAmbassadorRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminManagementService.createAmbassador(request, authentication.getName()));
    }

    @PutMapping("/ambassadors/{id}")
    public ResponseEntity<AdminAmbassadorResponse> updateAmbassador(
            @PathVariable Long id,
            @Valid @RequestBody AdminUpdateAmbassadorRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                adminManagementService.updateAmbassador(id, request, authentication.getName())
        );
    }

    @PatchMapping("/ambassadors/{id}/status")
    public ResponseEntity<AdminAmbassadorResponse> updateAmbassadorStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateActiveStatusRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                adminManagementService.updateAmbassadorStatus(id, request.active(), authentication.getName())
        );
    }

    @PatchMapping("/ambassadors/{id}/commission")
    public ResponseEntity<AdminAmbassadorResponse> updateAmbassadorCommission(
            @PathVariable Long id,
            @Valid @RequestBody UpdateAmbassadorCommissionRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                adminManagementService.updateAmbassadorCommission(
                        id,
                        request.commissionRate(),
                        request.partnerDiscountRate(),
                        authentication.getName()
                )
        );
    }

    // ==================== USERS & RBAC ROLES ====================

    @GetMapping("/users")
    public ResponseEntity<List<AdminUserResponse>> getUsers(
            @RequestParam(required = false) UserRole role,
            @RequestParam(required = false) String search
    ) {
        return ResponseEntity.ok(adminManagementService.getAllUsers(role, search));
    }

    @PostMapping("/users")
    public ResponseEntity<AdminUserResponse> createUser(
            @Valid @RequestBody AdminCreateUserRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminManagementService.createUser(request, authentication.getName()));
    }

    @PatchMapping("/users/{id}/reset-password")
    public ResponseEntity<AdminUserResponse> resetUserPassword(
            @PathVariable Long id,
            @Valid @RequestBody AdminResetPasswordRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                adminManagementService.resetUserPassword(id, request.newPassword(), authentication.getName())
        );
    }

    @PatchMapping("/users/{id}/status")
    public ResponseEntity<AdminUserResponse> updateUserStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateActiveStatusRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                adminManagementService.updateUserStatus(id, request.active(), authentication.getName())
        );
    }

    @PatchMapping("/users/{id}/role")
    public ResponseEntity<AdminUserResponse> updateUserRole(
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRoleRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                adminManagementService.updateUserRole(
                        id,
                        request.role(),
                        request.ambassadorCode(),
                        authentication.getName()
                )
        );
    }
}
