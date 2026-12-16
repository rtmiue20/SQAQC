package com.lotusshop.service;

import com.lotusshop.dto.CreateOrderRequest;
import com.lotusshop.dto.OrderItemRequest;
import com.lotusshop.dto.OrderResponse;
import com.lotusshop.dto.VoucherValidateResponse;
import com.lotusshop.exception.BusinessException;
import com.lotusshop.exception.ResourceNotFoundException;
import com.lotusshop.model.Ambassador;
import com.lotusshop.model.AppUser;
import com.lotusshop.model.Order;
import com.lotusshop.model.OrderItem;
import com.lotusshop.model.OrderStatus;
import com.lotusshop.model.Product;
import com.lotusshop.model.UserRole;
import com.lotusshop.repository.AmbassadorRepository;
import com.lotusshop.repository.AppUserRepository;
import com.lotusshop.repository.OrderRepository;
import com.lotusshop.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;

@Service
public class OrderService {

    private static final Logger log = LoggerFactory.getLogger(OrderService.class);
    private static final Pattern PHONE_PATTERN = Pattern.compile("^[0-9]{9,12}$");
    private static final BigDecimal AMBASSADOR_PARTNER_DISCOUNT_CAP = new BigDecimal("50000");

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final VoucherService voucherService;
    private final AmbassadorRepository ambassadorRepository;
    private final AppUserRepository appUserRepository;

    public OrderService(
            OrderRepository orderRepository,
            ProductRepository productRepository,
            VoucherService voucherService,
            AmbassadorRepository ambassadorRepository,
            AppUserRepository appUserRepository
    ) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.voucherService = voucherService;
        this.ambassadorRepository = ambassadorRepository;
        this.appUserRepository = appUserRepository;
    }

    public static String normalizePhone(String raw) {
        String normalized = Objects.toString(raw, "").trim().replaceAll("\\s+", "");
        if (!PHONE_PATTERN.matcher(normalized).matches()) {
            throw new BusinessException("Số điện thoại không hợp lệ (vui lòng nhập 9-12 chữ số)");
        }
        return normalized;
    }

    public List<OrderResponse> getAllOrders(OrderStatus status) {
        return getAllOrders(status, null);
    }

    public List<OrderResponse> getAllOrders(OrderStatus status, String search) {
        List<Order> orders = (status == null)
                ? orderRepository.findAllByOrderByCreatedAtDesc()
                : orderRepository.findByStatusOrderByCreatedAtDesc(status);
        String q = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        return orders.stream()
                .filter(o -> q.isEmpty()
                        || o.getOrderCode().toLowerCase(Locale.ROOT).contains(q)
                        || o.getCustomerName().toLowerCase(Locale.ROOT).contains(q)
                        || o.getCustomerPhone().toLowerCase(Locale.ROOT).contains(q)
                        || (o.getAmbassadorCode() != null && o.getAmbassadorCode().toLowerCase(Locale.ROOT).contains(q)))
                .map(OrderResponse::from)
                .toList();
    }

    // [FIX SQA-BUG-04] Fail-closed lookup (McCabe V(G) = 1); invalid/blank/special-char phones throw 400
    public List<OrderResponse> lookupByPhone(String phone, String orderCode) {
        String normalizedPhone = normalizePhone(phone);
        String codeFilter = orderCode == null ? "" : orderCode.trim().toUpperCase(Locale.ROOT);
        return orderRepository.findByCustomerPhoneOrderByCreatedAtDesc(normalizedPhone).stream()
                .filter(o -> codeFilter.isEmpty() || o.getOrderCode().toUpperCase(Locale.ROOT).contains(codeFilter))
                .map(OrderResponse::from)
                .toList();
    }

    public List<OrderResponse> getOrdersOfAuthenticatedUser(String username) {
        AppUser user = appUserRepository.findByUsernameIgnoreCase(username)
                .orElseThrow(() -> new AccessDeniedException("Không xác định được tài khoản người dùng"));
        Map<Long, Order> merged = new LinkedHashMap<>();
        for (Order o : orderRepository.findByOwnerUsernameOrderByCreatedAtDesc(user.getUsername())) {
            merged.put(o.getId(), o);
        }
        if (user.getPhone() != null && !user.getPhone().isBlank()) {
            for (Order o : orderRepository.findByCustomerPhoneOrderByCreatedAtDesc(user.getPhone())) {
                if (o.getOwnerUsername() == null) {
                    merged.putIfAbsent(o.getId(), o);
                }
            }
        }
        return merged.values().stream()
                .sorted(Comparator.comparing(Order::getCreatedAt).reversed())
                .map(OrderResponse::from)
                .toList();
    }

    @Transactional
    public OrderResponse createOrder(CreateOrderRequest request, String authenticatedUsername) {
        String normalizedPhone = normalizePhone(request.customerPhone());

        AppUser currentUser = null;
        if (authenticatedUsername != null && !authenticatedUsername.isBlank()) {
            currentUser = appUserRepository.findByUsernameIgnoreCase(authenticatedUsername).orElse(null);
        }

        Map<Long, Integer> quantityByProductId = new LinkedHashMap<>();
        for (OrderItemRequest itemReq : request.items()) {
            quantityByProductId.merge(itemReq.productId(), itemReq.quantity(), Integer::sum);
        }

        Order order = new Order();
        order.setOrderCode(generateNextOrderCode());
        order.setCustomerName(request.customerName().trim());
        order.setCustomerPhone(normalizedPhone);
        order.setCustomerAddress(request.customerAddress().trim());
        order.setStatus(OrderStatus.PENDING);
        if (currentUser != null) {
            order.setOwnerUsername(currentUser.getUsername());
        }

        BigDecimal subtotal = BigDecimal.ZERO;

        for (Map.Entry<Long, Integer> entry : quantityByProductId.entrySet()) {
            Long productId = entry.getKey();
            Integer qty = entry.getValue();

            Product product = productRepository.findByIdForUpdate(productId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm ID: " + productId));

            if (product.getStock() < qty) {
                throw new BusinessException("Sản phẩm \"" + product.getName()
                        + "\" không đủ tồn kho (còn " + product.getStock() + ")");
            }

            product.setStock(product.getStock() - qty);
            productRepository.save(product);

            BigDecimal lineTotal = product.getPrice().multiply(BigDecimal.valueOf(qty));
            subtotal = subtotal.add(lineTotal);

            OrderItem item = new OrderItem(
                    product.getId(),
                    product.getName(),
                    product.getCategory(),
                    product.getImageUrl(),
                    product.getPrice(),
                    qty,
                    lineTotal
            );
            order.addItem(item);
        }

        Ambassador resolvedAmbassador = null;
        if (request.ambassadorCode() != null && !request.ambassadorCode().isBlank()) {
            String ambCode = request.ambassadorCode().trim().toUpperCase(Locale.ROOT);
            resolvedAmbassador = ambassadorRepository.findByCodeIgnoreCase(ambCode)
                    .filter(Ambassador::isActive)
                    .orElseThrow(() -> new BusinessException("Mã Đại sứ \"" + ambCode + "\" không hợp lệ hoặc đã ngừng hoạt động"));

            // [FIX SQA-BUG-06A] Block Self-Referral fraud (matching normalized phone OR matching logged-in ambassador account)
            String ambassadorPhone = resolvedAmbassador.getPhone() == null
                    ? ""
                    : resolvedAmbassador.getPhone().trim().replaceAll("\\s+", "");
            boolean samePhone = normalizedPhone.equals(ambassadorPhone);
            boolean sameAccount = currentUser != null
                    && currentUser.getAmbassadorCode() != null
                    && currentUser.getAmbassadorCode().equalsIgnoreCase(resolvedAmbassador.getCode());
            if (samePhone || sameAccount) {
                throw new BusinessException("Đại sứ không được tự sử dụng mã giới thiệu của chính mình để đặt hàng (Self-Referral)");
            }
        }

        BigDecimal discountAmount = BigDecimal.ZERO;
        String appliedVoucherCode = null;
        if (request.voucherCode() != null && !request.voucherCode().isBlank()) {
            VoucherValidateResponse voucherResult = voucherService.validateVoucher(request.voucherCode(), subtotal);
            appliedVoucherCode = voucherResult.code();
            discountAmount = voucherResult.discountAmount();
        } else if (resolvedAmbassador != null && resolvedAmbassador.getPartnerDiscountRate().compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal partnerDiscount = subtotal
                    .multiply(resolvedAmbassador.getPartnerDiscountRate())
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP)
                    .min(AMBASSADOR_PARTNER_DISCOUNT_CAP);
            discountAmount = partnerDiscount.min(subtotal);
        }

        BigDecimal finalTotal = subtotal.subtract(discountAmount).max(BigDecimal.ZERO);

        if (resolvedAmbassador != null) {
            order.setAmbassadorCode(resolvedAmbassador.getCode());
            order.setAmbassadorName(resolvedAmbassador.getName());
            // [FIX SQA-BUG-05] Calculate commission on net finalTotal (after discount), not gross subtotal
            BigDecimal commission = finalTotal
                    .multiply(resolvedAmbassador.getCommissionRate())
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
            order.setCommissionAmount(commission);
        }

        order.setSubtotal(subtotal);
        order.setVoucherCode(appliedVoucherCode);
        order.setDiscountAmount(discountAmount);
        order.setFinalTotal(finalTotal);

        Order saved = orderRepository.save(order);
        log.info("[AUDIT-ORDER-CREATE] Created {} finalTotal={} ambassador={}",
                saved.getOrderCode(), saved.getFinalTotal(), saved.getAmbassadorCode());
        return OrderResponse.from(saved);
    }

    @Transactional
    public OrderResponse cancelOrderByCustomer(Long orderId, String authenticatedUsername) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + orderId));

        // [FIX DEF-AC-002] Anti-IDOR ownership check
        AppUser caller = appUserRepository.findByUsernameIgnoreCase(authenticatedUsername)
                .orElseThrow(() -> new AccessDeniedException("Phiên đăng nhập không hợp lệ"));

        if (caller.getRole() != UserRole.ADMIN) {
            boolean ownsByUsername = order.getOwnerUsername() != null
                    && order.getOwnerUsername().equalsIgnoreCase(caller.getUsername());
            boolean ownsByPhone = order.getOwnerUsername() == null
                    && caller.getPhone() != null
                    && caller.getPhone().equals(order.getCustomerPhone());
            if (!ownsByUsername && !ownsByPhone) {
                log.warn("[AUDIT-IDOR-BLOCKED] User '{}' attempted to cancel order {} belonging to '{}'",
                        caller.getUsername(), order.getOrderCode(), order.getCustomerPhone());
                throw new AccessDeniedException("Bạn không có quyền hủy đơn hàng của khách hàng khác");
            }
        }

        if (order.getStatus() != OrderStatus.PENDING) {
            throw new BusinessException("Chỉ có thể hủy đơn hàng đang ở trạng thái Chờ xác nhận");
        }

        // [FIX SQA-BUG-03 & SQA-BUG-05] Restore product inventory AND reset commissionAmount to 0
        restoreStock(order);
        order.setStatus(OrderStatus.CANCELLED);
        order.setCommissionAmount(BigDecimal.ZERO);

        Order saved = orderRepository.save(order);
        log.info("[AUDIT-ORDER-CANCEL] User '{}' cancelled {} and restored inventory",
                caller.getUsername(), saved.getOrderCode());
        return OrderResponse.from(saved);
    }

    @Transactional
    public OrderResponse updateOrderStatusByAdmin(Long orderId, OrderStatus targetStatus) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng với ID: " + orderId));

        OrderStatus current = order.getStatus();
        if (current == targetStatus) {
            throw new BusinessException("Đơn hàng đã ở trạng thái " + targetStatus.getLabel());
        }

        boolean validTransition = switch (current) {
            case PENDING -> targetStatus == OrderStatus.CONFIRMED
                    || targetStatus == OrderStatus.SHIPPING
                    || targetStatus == OrderStatus.CANCELLED;
            case CONFIRMED -> targetStatus == OrderStatus.SHIPPING
                    || targetStatus == OrderStatus.CANCELLED;
            case SHIPPING -> targetStatus == OrderStatus.COMPLETED
                    || targetStatus == OrderStatus.CANCELLED;
            case COMPLETED, CANCELLED -> false;
        };

        if (!validTransition) {
            throw new BusinessException("Không thể chuyển trạng thái từ \""
                    + current.getLabel() + "\" sang \"" + targetStatus.getLabel() + "\"");
        }

        if (targetStatus == OrderStatus.CANCELLED) {
            restoreStock(order);
            order.setCommissionAmount(BigDecimal.ZERO);
        }

        order.setStatus(targetStatus);
        Order saved = orderRepository.save(order);
        log.info("[AUDIT-ADMIN-ORDER] Transitioned {} from {} to {}", saved.getOrderCode(), current, targetStatus);
        return OrderResponse.from(saved);
    }

    private void restoreStock(Order order) {
        for (OrderItem item : order.getItems()) {
            if (item.getProductId() != null) {
                productRepository.findByIdForUpdate(item.getProductId()).ifPresent(product -> {
                    product.setStock(product.getStock() + item.getQuantity());
                    productRepository.save(product);
                });
            }
        }
    }

    private String generateNextOrderCode() {
        long nextNumber = 1001 + orderRepository.count();
        while (orderRepository.existsByOrderCode("ORD-" + nextNumber)) {
            nextNumber++;
        }
        return "ORD-" + nextNumber;
    }
}
