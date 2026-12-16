package com.lotusshop.service;

import com.lotusshop.dto.AmbassadorDashboardResponse;
import com.lotusshop.dto.AmbassadorResponse;
import com.lotusshop.dto.B2AAnalyticsResponse;
import com.lotusshop.dto.GiftSetRequestResponse;
import com.lotusshop.dto.OrderResponse;
import com.lotusshop.dto.UpdateAmbassadorProfileRequest;
import com.lotusshop.exception.BusinessException;
import com.lotusshop.exception.ResourceNotFoundException;
import com.lotusshop.model.Ambassador;
import com.lotusshop.model.AppUser;
import com.lotusshop.model.GiftRequestStatus;
import com.lotusshop.model.GiftSetRequest;
import com.lotusshop.model.Order;
import com.lotusshop.model.OrderItem;
import com.lotusshop.model.OrderStatus;
import com.lotusshop.model.Product;
import com.lotusshop.model.UserRole;
import com.lotusshop.repository.AmbassadorRepository;
import com.lotusshop.repository.AppUserRepository;
import com.lotusshop.repository.GiftSetRequestRepository;
import com.lotusshop.repository.OrderRepository;
import com.lotusshop.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class AmbassadorService {

    private static final Logger log = LoggerFactory.getLogger(AmbassadorService.class);

    private final AmbassadorRepository ambassadorRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final GiftSetRequestRepository giftSetRequestRepository;
    private final AppUserRepository appUserRepository;

    public AmbassadorService(
            AmbassadorRepository ambassadorRepository,
            ProductRepository productRepository,
            OrderRepository orderRepository,
            GiftSetRequestRepository giftSetRequestRepository,
            AppUserRepository appUserRepository
    ) {
        this.ambassadorRepository = ambassadorRepository;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.giftSetRequestRepository = giftSetRequestRepository;
        this.appUserRepository = appUserRepository;
    }

    public List<AmbassadorResponse> getActiveAmbassadors() {
        List<Product> products = productRepository.findAll();
        return ambassadorRepository.findByActiveTrueOrderByCodeAsc().stream()
                .map(amb -> AmbassadorResponse.from(amb, products))
                .toList();
    }

    public AmbassadorResponse getAmbassadorByCode(String rawCode) {
        Ambassador ambassador = findActiveOrThrow(rawCode);
        return AmbassadorResponse.from(ambassador, productRepository.findAll());
    }

    public Ambassador findActiveOrThrow(String rawCode) {
        String code = rawCode == null ? "" : rawCode.trim().toUpperCase(Locale.ROOT);
        return ambassadorRepository.findByCodeIgnoreCase(code)
                .filter(Ambassador::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy Đại sứ thương hiệu với mã: " + code));
    }

    public AmbassadorDashboardResponse getAmbassadorDashboard(String rawCode, String authenticatedUsername) {
        String code = rawCode == null ? "" : rawCode.trim().toUpperCase(Locale.ROOT);
        Ambassador ambassador = ambassadorRepository.findByCodeIgnoreCase(code)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy Đại sứ thương hiệu với mã: " + code));

        // [FIX DEF-AC-009] Anti-IDOR horizontal check: An Ambassador can ONLY view their own code's financial dashboard
        AppUser caller = appUserRepository.findByUsernameIgnoreCase(authenticatedUsername)
                .orElseThrow(() -> new AccessDeniedException("Phiên đăng nhập không hợp lệ"));

        if (caller.getRole() != UserRole.ADMIN) {
            if (caller.getAmbassadorCode() == null
                    || !caller.getAmbassadorCode().equalsIgnoreCase(ambassador.getCode())) {
                log.warn("[AUDIT-IDOR-AMB] User '{}' attempted to inspect dashboard of '{}'",
                        caller.getUsername(), ambassador.getCode());
                throw new AccessDeniedException("Đại sứ chỉ được phép truy cập Dashboard doanh số của chính mình");
            }
        }

        List<Product> products = productRepository.findAll();
        AmbassadorResponse profile = AmbassadorResponse.from(ambassador, products);

        List<Order> orders = orderRepository.findByAmbassadorCodeIgnoreCaseOrderByCreatedAtDesc(ambassador.getCode());
        List<GiftSetRequest> giftRequests = giftSetRequestRepository
                .findByAmbassadorCodeIgnoreCaseOrderByCreatedAtDesc(ambassador.getCode());

        int completedCount = 0;
        int pendingCount = 0;
        int cancelledCount = 0;
        BigDecimal grossSubtotal = BigDecimal.ZERO;
        BigDecimal completedNetRevenue = BigDecimal.ZERO;
        BigDecimal earnedCommission = BigDecimal.ZERO;
        BigDecimal pendingCommission = BigDecimal.ZERO;

        for (Order order : orders) {
            if (order.getStatus() == OrderStatus.COMPLETED) {
                completedCount++;
                grossSubtotal = grossSubtotal.add(order.getSubtotal());
                completedNetRevenue = completedNetRevenue.add(order.getFinalTotal());
                // [FIX SQA-BUG-05] Commission is earned strictly on COMPLETED orders' persisted commissionAmount (computed on finalTotal)
                earnedCommission = earnedCommission.add(resolveOrderCommission(order, ambassador));
            } else if (order.getStatus() == OrderStatus.CANCELLED) {
                cancelledCount++;
            } else {
                pendingCount++;
                grossSubtotal = grossSubtotal.add(order.getSubtotal());
                pendingCommission = pendingCommission.add(resolveOrderCommission(order, ambassador));
            }
        }

        BigDecimal giftServiceCommission = giftRequests.stream()
                .filter(g -> g.getStatus() == GiftRequestStatus.COMPLETED)
                .map(GiftSetRequest::getEstimatedCommission)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal pendingGiftCommission = giftRequests.stream()
                .filter(g -> g.getStatus() == GiftRequestStatus.NEW || g.getStatus() == GiftRequestStatus.QUOTED)
                .map(GiftSetRequest::getEstimatedCommission)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalPayoutEligible = earnedCommission.add(giftServiceCommission);
        String tier = resolveTier(completedNetRevenue);

        return new AmbassadorDashboardResponse(
                profile,
                orders.size(),
                completedCount,
                pendingCount,
                cancelledCount,
                grossSubtotal,
                completedNetRevenue,
                earnedCommission,
                pendingCommission,
                giftServiceCommission,
                pendingGiftCommission,
                totalPayoutEligible,
                tier,
                orders.stream().map(OrderResponse::from).toList(),
                giftRequests.stream().map(GiftSetRequestResponse::from).toList()
        );
    }

    @Transactional
    public AmbassadorResponse updateAmbassadorProfile(
            String rawCode,
            UpdateAmbassadorProfileRequest req,
            String authenticatedUsername
    ) {
        String code = rawCode == null ? "" : rawCode.trim().toUpperCase(Locale.ROOT);
        Ambassador ambassador = ambassadorRepository.findByCodeIgnoreCase(code)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy Đại sứ thương hiệu với mã: " + code));
        AppUser caller = appUserRepository.findByUsernameIgnoreCase(authenticatedUsername)
                .orElseThrow(() -> new AccessDeniedException("Phiên đăng nhập không hợp lệ"));

        if (caller.getRole() != UserRole.ADMIN) {
            if (caller.getAmbassadorCode() == null
                    || !caller.getAmbassadorCode().equalsIgnoreCase(ambassador.getCode())) {
                log.warn("[AUDIT-IDOR-AMB-PROFILE] User '{}' attempted to edit profile of '{}'",
                        caller.getUsername(), ambassador.getCode());
                throw new AccessDeniedException("Đại sứ chỉ được phép cập nhật hồ sơ của chính mình");
            }
        }

        String normalizedEmail = req.email().trim().toLowerCase(Locale.ROOT);
        ambassadorRepository.findByEmailIgnoreCase(normalizedEmail)
                .filter(other -> !other.getId().equals(ambassador.getId()))
                .ifPresent(other -> {
                    throw new BusinessException("Email \"" + normalizedEmail + "\" đã được Đại sứ khác sử dụng");
                });
        appUserRepository.findByEmailIgnoreCase(normalizedEmail)
                .filter(u -> u.getAmbassadorCode() == null || !u.getAmbassadorCode().equalsIgnoreCase(ambassador.getCode()))
                .ifPresent(u -> {
                    throw new BusinessException("Email \"" + normalizedEmail + "\" đã thuộc về tài khoản khác");
                });

        String normalizedPhone = OrderService.normalizePhone(req.phone());

        ambassador.setName(req.name().trim());
        ambassador.setSegment(req.segment().trim());
        ambassador.setPhone(normalizedPhone);
        ambassador.setEmail(normalizedEmail);
        ambassador.setBio(req.bio().trim());
        if (req.avatarUrl() != null) {
            ambassador.setAvatarUrl(req.avatarUrl().isBlank() ? null : req.avatarUrl().trim());
        }

        List<Product> allProducts = productRepository.findAll().stream()
                .sorted(Comparator.comparing(Product::getId))
                .toList();

        if (req.curatedProductIds() != null) {
            Map<Long, Integer> idToIndex = new LinkedHashMap<>();
            for (int i = 0; i < allProducts.size(); i++) {
                idToIndex.put(allProducts.get(i).getId(), i);
            }
            List<Long> validSelectedIds = req.curatedProductIds().stream()
                    .filter(Objects::nonNull)
                    .filter(idToIndex::containsKey)
                    .distinct()
                    .toList();
            String idCsv = validSelectedIds.stream()
                    .map(String::valueOf)
                    .collect(Collectors.joining(","));
            String indexCsv = validSelectedIds.stream()
                    .map(idToIndex::get)
                    .sorted()
                    .map(String::valueOf)
                    .collect(Collectors.joining(","));
            ambassador.setCuratedProductIds(idCsv);
            ambassador.setCuratedProductIndexes(indexCsv);
        }

        Ambassador saved = ambassadorRepository.save(ambassador);

        // Sync linked AppUser display name, phone & email if present
        appUserRepository.findByAmbassadorCodeIgnoreCase(saved.getCode()).ifPresent(linked -> {
            linked.setFullName(saved.getName());
            linked.setPhone(saved.getPhone());
            linked.setEmail(saved.getEmail());
            if (req.avatarUrl() != null) {
                linked.setAvatarUrl(saved.getAvatarUrl());
            }
            appUserRepository.save(linked);
        });

        log.info("[AUDIT-AMB-PROFILE] User '{}' updated profile of ambassador '{}'",
                caller.getUsername(), saved.getCode());

        return AmbassadorResponse.from(saved, allProducts);
    }

    @Transactional(readOnly = true)
    public B2AAnalyticsResponse getB2AAnalytics() {
        List<Ambassador> allAmbassadors = ambassadorRepository.findAll().stream()
                .sorted(Comparator.comparing(Ambassador::getCode))
                .toList();
        List<Ambassador> activeAmbassadors = allAmbassadors.stream()
                .filter(Ambassador::isActive)
                .toList();
        List<Product> products = productRepository.findAll().stream()
                .sorted(Comparator.comparing(Product::getId))
                .toList();
        List<Order> orders = orderRepository.findAllByOrderByCreatedAtDesc();
        List<GiftSetRequest> giftRequests = giftSetRequestRepository.findAllByOrderByCreatedAtDesc();

        int totalStock = products.stream().mapToInt(Product::getStock).sum();
        int b2aOrdersCount = (int) orders.stream()
                .filter(o -> o.getAmbassadorCode() != null && !o.getAmbassadorCode().isBlank())
                .count();
        int b2aOrderSharePercent = orders.isEmpty()
                ? 0
                : (int) Math.round((b2aOrdersCount * 100.0) / orders.size());

        int completedOrders = 0;
        int shippingOrders = 0;
        int pendingOrders = 0;
        int cancelledOrders = 0;
        BigDecimal completedB2aRevenue = BigDecimal.ZERO;
        BigDecimal totalEarnedCommission = BigDecimal.ZERO;
        BigDecimal totalPendingCommission = BigDecimal.ZERO;

        Map<String, Ambassador> ambByCode = allAmbassadors.stream()
                .collect(Collectors.toMap(a -> a.getCode().toUpperCase(Locale.ROOT), a -> a, (a, b) -> a));

        Map<String, Integer> unitsSoldByCategory = new LinkedHashMap<>();
        Map<String, BigDecimal> revenueByCategory = new LinkedHashMap<>();
        Map<Long, Integer> unitsSoldByProductId = new LinkedHashMap<>();

        for (Product p : products) {
            unitsSoldByCategory.putIfAbsent(p.getCategory(), 0);
            revenueByCategory.putIfAbsent(p.getCategory(), BigDecimal.ZERO);
            unitsSoldByProductId.putIfAbsent(p.getId(), 0);
        }

        for (Order order : orders) {
            if (order.getStatus() == OrderStatus.COMPLETED) completedOrders++;
            else if (order.getStatus() == OrderStatus.SHIPPING) shippingOrders++;
            else if (order.getStatus() == OrderStatus.PENDING || order.getStatus() == OrderStatus.CONFIRMED) pendingOrders++;
            else if (order.getStatus() == OrderStatus.CANCELLED) cancelledOrders++;

            boolean isB2a = order.getAmbassadorCode() != null && !order.getAmbassadorCode().isBlank();
            Ambassador amb = isB2a ? ambByCode.get(order.getAmbassadorCode().toUpperCase(Locale.ROOT)) : null;

            if (isB2a && order.getStatus() == OrderStatus.COMPLETED) {
                completedB2aRevenue = completedB2aRevenue.add(order.getFinalTotal());
                if (amb != null) {
                    totalEarnedCommission = totalEarnedCommission.add(resolveOrderCommission(order, amb));
                } else if (order.getCommissionAmount() != null) {
                    totalEarnedCommission = totalEarnedCommission.add(order.getCommissionAmount());
                }
            } else if (isB2a && order.getStatus() != OrderStatus.CANCELLED) {
                if (amb != null) {
                    totalPendingCommission = totalPendingCommission.add(resolveOrderCommission(order, amb));
                } else if (order.getCommissionAmount() != null) {
                    totalPendingCommission = totalPendingCommission.add(order.getCommissionAmount());
                }
            }

            if (order.getStatus() != OrderStatus.CANCELLED && order.getItems() != null) {
                for (OrderItem item : order.getItems()) {
                    String cat = item.getProductCategory() != null ? item.getProductCategory() : "Khác";
                    unitsSoldByCategory.merge(cat, item.getQuantity(), Integer::sum);
                    revenueByCategory.merge(cat, item.getLineTotal(), BigDecimal::add);
                    if (item.getProductId() != null) {
                        unitsSoldByProductId.merge(item.getProductId(), item.getQuantity(), Integer::sum);
                    }
                }
            }
        }

        int completedGifts = 0;
        int quotedGifts = 0;
        int newGifts = 0;
        int cancelledGifts = 0;
        BigDecimal totalGiftBudget = BigDecimal.ZERO;
        BigDecimal totalGiftCommission = BigDecimal.ZERO;
        BigDecimal totalPendingGiftCommission = BigDecimal.ZERO;

        for (GiftSetRequest g : giftRequests) {
            if (g.getStatus() == GiftRequestStatus.COMPLETED) completedGifts++;
            else if (g.getStatus() == GiftRequestStatus.QUOTED) quotedGifts++;
            else if (g.getStatus() == GiftRequestStatus.NEW) newGifts++;
            else if (g.getStatus() == GiftRequestStatus.CANCELLED) cancelledGifts++;

            if (g.getStatus() != GiftRequestStatus.CANCELLED) {
                totalGiftBudget = totalGiftBudget.add(g.getEstimatedTotal() != null ? g.getEstimatedTotal() : BigDecimal.ZERO);
                BigDecimal giftComm = g.getEstimatedCommission() != null ? g.getEstimatedCommission() : BigDecimal.ZERO;
                if (g.getStatus() == GiftRequestStatus.COMPLETED) {
                    totalGiftCommission = totalGiftCommission.add(giftComm);
                } else if (g.getStatus() == GiftRequestStatus.NEW || g.getStatus() == GiftRequestStatus.QUOTED) {
                    totalPendingGiftCommission = totalPendingGiftCommission.add(giftComm);
                }
            }
        }

        BigDecimal minCommRate = activeAmbassadors.stream()
                .map(Ambassador::getCommissionRate)
                .min(Comparator.naturalOrder())
                .orElse(BigDecimal.ZERO);
        BigDecimal maxCommRate = activeAmbassadors.stream()
                .map(Ambassador::getCommissionRate)
                .max(Comparator.naturalOrder())
                .orElse(BigDecimal.ZERO);
        BigDecimal partnerDiscountRate = activeAmbassadors.stream()
                .map(Ambassador::getPartnerDiscountRate)
                .findFirst()
                .orElse(new BigDecimal("5.00"));

        // Category Demand Breakdown (from real DB products + non-cancelled order_items)
        BigDecimal totalCatRevenue = revenueByCategory.values().stream()
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        int totalCatUnits = unitsSoldByCategory.values().stream().mapToInt(Integer::intValue).sum();

        List<B2AAnalyticsResponse.CategoryDemandItem> categoryDemands = new ArrayList<>();
        for (String cat : unitsSoldByCategory.keySet()) {
            int prodCount = (int) products.stream().filter(p -> cat.equals(p.getCategory())).count();
            int catStock = products.stream().filter(p -> cat.equals(p.getCategory())).mapToInt(Product::getStock).sum();
            int sold = unitsSoldByCategory.getOrDefault(cat, 0);
            BigDecimal rev = revenueByCategory.getOrDefault(cat, BigDecimal.ZERO);
            int share;
            if (totalCatRevenue.compareTo(BigDecimal.ZERO) > 0) {
                share = rev.multiply(BigDecimal.valueOf(100))
                        .divide(totalCatRevenue, 0, RoundingMode.HALF_UP)
                        .intValue();
            } else if (totalCatUnits > 0) {
                share = (int) Math.round((sold * 100.0) / totalCatUnits);
            } else {
                share = products.isEmpty() ? 0 : (int) Math.round((prodCount * 100.0) / products.size());
            }
            categoryDemands.add(new B2AAnalyticsResponse.CategoryDemandItem(
                    cat, prodCount, catStock, sold, rev, share
            ));
        }
        categoryDemands.sort((a, b) -> b.revenue().compareTo(a.revenue()));

        // Per-Ambassador Aggregated Performance (zero customer PII)
        List<B2AAnalyticsResponse.AmbassadorPerformanceItem> ambPerformances = new ArrayList<>();
        for (Ambassador amb : activeAmbassadors) {
            AmbassadorResponse ambRes = AmbassadorResponse.from(amb, products);
            List<Order> ambOrders = orders.stream()
                    .filter(o -> o.getAmbassadorCode() != null && o.getAmbassadorCode().equalsIgnoreCase(amb.getCode()))
                    .toList();
            List<GiftSetRequest> ambGifts = giftRequests.stream()
                    .filter(g -> g.getAmbassadorCode() != null && g.getAmbassadorCode().equalsIgnoreCase(amb.getCode()))
                    .toList();

            int aComp = 0;
            int aPend = 0;
            int aCanc = 0;
            BigDecimal aRev = BigDecimal.ZERO;
            BigDecimal aEarned = BigDecimal.ZERO;
            BigDecimal aPendComm = BigDecimal.ZERO;
            for (Order o : ambOrders) {
                if (o.getStatus() == OrderStatus.COMPLETED) {
                    aComp++;
                    aRev = aRev.add(o.getFinalTotal());
                    aEarned = aEarned.add(resolveOrderCommission(o, amb));
                } else if (o.getStatus() == OrderStatus.CANCELLED) {
                    aCanc++;
                } else {
                    aPend++;
                    aPendComm = aPendComm.add(resolveOrderCommission(o, amb));
                }
            }
            BigDecimal aGiftComm = ambGifts.stream()
                    .filter(g -> g.getStatus() == GiftRequestStatus.COMPLETED)
                    .map(GiftSetRequest::getEstimatedCommission)
                    .filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);

            ambPerformances.add(new B2AAnalyticsResponse.AmbassadorPerformanceItem(
                    amb.getCode(),
                    amb.getName(),
                    amb.getSegment(),
                    amb.getAvatarUrl(),
                    amb.getCommissionRate(),
                    amb.getPartnerDiscountRate(),
                    ambRes.curatedProductIds().size(),
                    ambOrders.size(),
                    aComp,
                    aPend,
                    aCanc,
                    aRev,
                    aEarned,
                    aPendComm,
                    ambGifts.size(),
                    aGiftComm,
                    resolveTier(aRev)
            ));
        }

        // Daily series across last 7 days from real DB orders
        LocalDate today = LocalDate.now();
        DateTimeFormatter labelFmt = DateTimeFormatter.ofPattern("dd/MM");
        List<B2AAnalyticsResponse.DailySeriesPoint> dailySeries = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate day = today.minusDays(i);
            BigDecimal dayRev = BigDecimal.ZERO;
            BigDecimal dayB2aRev = BigDecimal.ZERO;
            int dayOrders = 0;
            int dayB2aOrders = 0;
            for (Order o : orders) {
                if (o.getCreatedAt() != null && o.getCreatedAt().toLocalDate().equals(day)
                        && o.getStatus() != OrderStatus.CANCELLED) {
                    dayOrders++;
                    dayRev = dayRev.add(o.getFinalTotal());
                    if (o.getAmbassadorCode() != null && !o.getAmbassadorCode().isBlank()) {
                        dayB2aOrders++;
                        dayB2aRev = dayB2aRev.add(o.getFinalTotal());
                    }
                }
            }
            dailySeries.add(new B2AAnalyticsResponse.DailySeriesPoint(
                    day.toString(),
                    day.format(labelFmt),
                    dayRev,
                    dayB2aRev,
                    dayOrders,
                    dayB2aOrders
            ));
        }

        // Top products sorted by real units sold then price
        List<B2AAnalyticsResponse.TopProductItem> topProducts = products.stream()
                .map(p -> new B2AAnalyticsResponse.TopProductItem(
                        p.getId(),
                        p.getName(),
                        p.getCategory(),
                        p.getPrice(),
                        p.getStock(),
                        unitsSoldByProductId.getOrDefault(p.getId(), 0)
                ))
                .sorted(Comparator.comparingInt(B2AAnalyticsResponse.TopProductItem::unitsSold).reversed()
                        .thenComparing(B2AAnalyticsResponse.TopProductItem::price, Comparator.reverseOrder()))
                .toList();

        return new B2AAnalyticsResponse(
                allAmbassadors.size(),
                activeAmbassadors.size(),
                products.size(),
                totalStock,
                orders.size(),
                b2aOrdersCount,
                b2aOrderSharePercent,
                completedB2aRevenue,
                totalEarnedCommission,
                totalPendingCommission,
                giftRequests.size(),
                totalGiftBudget,
                totalGiftCommission,
                totalPendingGiftCommission,
                minCommRate,
                maxCommRate,
                partnerDiscountRate,
                AmbassadorResponse.PARTNER_DISCOUNT_CAP,
                GiftSetRequestService.SERVICE_COMMISSION_RATE,
                new B2AAnalyticsResponse.StatusBreakdown(
                        completedOrders, shippingOrders, pendingOrders, cancelledOrders,
                        completedGifts, quotedGifts, newGifts, cancelledGifts
                ),
                categoryDemands,
                ambPerformances,
                dailySeries,
                topProducts
        );
    }

    private BigDecimal resolveOrderCommission(Order order, Ambassador ambassador) {
        if (order.getCommissionAmount() != null) {
            return order.getCommissionAmount();
        }
        return order.getFinalTotal()
                .multiply(ambassador.getCommissionRate())
                .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
    }

    private String resolveTier(BigDecimal completedRevenue) {
        if (completedRevenue.compareTo(new BigDecimal("5000000")) >= 0) {
            return "Lotus Gold Partner";
        }
        if (completedRevenue.compareTo(new BigDecimal("2000000")) >= 0) {
            return "Lotus Emerald Partner";
        }
        return "Lotus Seed Partner";
    }
}
