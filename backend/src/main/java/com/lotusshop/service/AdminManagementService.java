package com.lotusshop.service;

import com.lotusshop.dto.AdminAmbassadorResponse;
import com.lotusshop.dto.AdminCreateAmbassadorRequest;
import com.lotusshop.dto.AdminCreateUserRequest;
import com.lotusshop.dto.AdminUpdateAmbassadorRequest;
import com.lotusshop.dto.AdminUserResponse;
import com.lotusshop.dto.AmbassadorResponse;
import com.lotusshop.exception.BusinessException;
import com.lotusshop.exception.ResourceNotFoundException;
import com.lotusshop.model.Ambassador;
import com.lotusshop.model.AppUser;
import com.lotusshop.model.GiftRequestStatus;
import com.lotusshop.model.GiftSetRequest;
import com.lotusshop.model.Order;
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
import org.springframework.security.crypto.password.PasswordEncoder;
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
import java.util.stream.Collectors;

@Service
public class AdminManagementService {

    private static final Logger log = LoggerFactory.getLogger(AdminManagementService.class);

    private final AmbassadorRepository ambassadorRepository;
    private final OrderRepository orderRepository;
    private final GiftSetRequestRepository giftSetRequestRepository;
    private final AppUserRepository appUserRepository;
    private final ProductRepository productRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminManagementService(
            AmbassadorRepository ambassadorRepository,
            OrderRepository orderRepository,
            GiftSetRequestRepository giftSetRequestRepository,
            AppUserRepository appUserRepository,
            ProductRepository productRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.ambassadorRepository = ambassadorRepository;
        this.orderRepository = orderRepository;
        this.giftSetRequestRepository = giftSetRequestRepository;
        this.appUserRepository = appUserRepository;
        this.productRepository = productRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<AdminAmbassadorResponse> getAllAmbassadorsWithMetrics() {
        return getAllAmbassadorsWithMetrics(null, null);
    }

    public List<AdminAmbassadorResponse> getAllAmbassadorsWithMetrics(Boolean activeFilter, String search) {
        String q = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        List<Product> allProducts = productRepository.findAll();
        return ambassadorRepository.findAllByOrderByCodeAsc().stream()
                .filter(a -> activeFilter == null || a.isActive() == activeFilter)
                .filter(a -> q.isEmpty()
                        || a.getCode().toLowerCase(Locale.ROOT).contains(q)
                        || a.getName().toLowerCase(Locale.ROOT).contains(q)
                        || a.getSegment().toLowerCase(Locale.ROOT).contains(q)
                        || a.getEmail().toLowerCase(Locale.ROOT).contains(q)
                        || a.getPhone().toLowerCase(Locale.ROOT).contains(q))
                .map(a -> toAdminAmbassadorResponse(a, allProducts))
                .toList();
    }

    @Transactional
    public AdminAmbassadorResponse createAmbassador(AdminCreateAmbassadorRequest req, String adminUsername) {
        String normalizedCode = req.code().trim().toUpperCase(Locale.ROOT);
        if (ambassadorRepository.findByCodeIgnoreCase(normalizedCode).isPresent()) {
            throw new BusinessException("Mã Đại sứ \"" + normalizedCode + "\" đã tồn tại");
        }
        String normalizedEmail = req.email().trim().toLowerCase(Locale.ROOT);
        if (ambassadorRepository.findByEmailIgnoreCase(normalizedEmail).isPresent()
                || appUserRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new BusinessException("Email \"" + normalizedEmail + "\" đã được sử dụng");
        }
        String normalizedPhone = OrderService.normalizePhone(req.phone());

        List<Product> allProducts = productRepository.findAll().stream()
                .sorted(Comparator.comparing(Product::getId))
                .toList();

        Ambassador entity = new Ambassador();
        entity.setCode(normalizedCode);
        entity.setName(req.name().trim());
        entity.setSegment(req.segment().trim());
        entity.setPhone(normalizedPhone);
        entity.setEmail(normalizedEmail);
        entity.setBio(req.bio() == null ? "" : req.bio().trim());
        entity.setAvatarUrl(req.avatarUrl() == null || req.avatarUrl().isBlank() ? null : req.avatarUrl().trim());
        entity.setCommissionRate(req.commissionRate());
        entity.setPartnerDiscountRate(req.partnerDiscountRate());
        entity.setActive(true);
        applyCuratedProducts(entity, req.curatedProductIds(), allProducts);

        Ambassador saved = ambassadorRepository.save(entity);

        if (Boolean.TRUE.equals(req.createAccount())) {
            String rawUsername = req.username() == null || req.username().isBlank()
                    ? normalizedCode.toLowerCase(Locale.ROOT).replace("amb-", "")
                    : req.username().trim().toLowerCase(Locale.ROOT);
            if (rawUsername.contains("@") || rawUsername.contains(" ") || rawUsername.length() < 3) {
                throw new BusinessException("Tên đăng nhập tài khoản Đại sứ phải từ 3 ký tự và không chứa '@' hoặc khoảng trắng");
            }
            if (appUserRepository.existsByUsernameIgnoreCase(rawUsername)) {
                throw new BusinessException("Tên đăng nhập \"" + rawUsername + "\" đã được sử dụng");
            }
            String rawPassword = req.password() == null || req.password().isBlank() ? "Lotus@2026" : req.password();
            if (rawPassword.length() < 6) {
                throw new BusinessException("Mật khẩu tài khoản Đại sứ tối thiểu 6 ký tự");
            }
            AppUser account = new AppUser(
                    rawUsername,
                    passwordEncoder.encode(rawPassword),
                    saved.getName(),
                    UserRole.AMBASSADOR,
                    saved.getPhone(),
                    saved.getCode()
            );
            account.setEmail(saved.getEmail());
            account.setAvatarUrl(saved.getAvatarUrl());
            appUserRepository.save(account);
        }

        log.info("[AUDIT-ADMIN-AMB] Admin '{}' created ambassador '{}'", adminUsername, saved.getCode());
        return toAdminAmbassadorResponse(saved, allProducts);
    }

    @Transactional
    public AdminAmbassadorResponse updateAmbassador(Long id, AdminUpdateAmbassadorRequest req, String adminUsername) {
        Ambassador ambassador = ambassadorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy Đại sứ với ID: " + id));
        String normalizedEmail = req.email().trim().toLowerCase(Locale.ROOT);
        ambassadorRepository.findByEmailIgnoreCase(normalizedEmail)
                .filter(other -> !other.getId().equals(id))
                .ifPresent(other -> {
                    throw new BusinessException("Email \"" + normalizedEmail + "\" đã được Đại sứ khác sử dụng");
                });
        appUserRepository.findByEmailIgnoreCase(normalizedEmail)
                .filter(u -> u.getAmbassadorCode() == null || !u.getAmbassadorCode().equalsIgnoreCase(ambassador.getCode()))
                .ifPresent(u -> {
                    throw new BusinessException("Email \"" + normalizedEmail + "\" đã thuộc tài khoản khác");
                });

        String normalizedPhone = OrderService.normalizePhone(req.phone());
        List<Product> allProducts = productRepository.findAll().stream()
                .sorted(Comparator.comparing(Product::getId))
                .toList();

        ambassador.setName(req.name().trim());
        ambassador.setSegment(req.segment().trim());
        ambassador.setPhone(normalizedPhone);
        ambassador.setEmail(normalizedEmail);
        ambassador.setBio(req.bio() == null ? "" : req.bio().trim());
        if (req.avatarUrl() != null) {
            ambassador.setAvatarUrl(req.avatarUrl().isBlank() ? null : req.avatarUrl().trim());
        }
        ambassador.setCommissionRate(req.commissionRate());
        ambassador.setPartnerDiscountRate(req.partnerDiscountRate());
        if (req.active() != null) {
            ambassador.setActive(req.active());
        }
        if (req.curatedProductIds() != null) {
            applyCuratedProducts(ambassador, req.curatedProductIds(), allProducts);
        }

        Ambassador saved = ambassadorRepository.save(ambassador);
        appUserRepository.findByAmbassadorCodeIgnoreCase(saved.getCode()).ifPresent(linked -> {
            linked.setFullName(saved.getName());
            linked.setPhone(saved.getPhone());
            linked.setEmail(saved.getEmail());
            if (req.avatarUrl() != null) {
                linked.setAvatarUrl(saved.getAvatarUrl());
            }
            appUserRepository.save(linked);
        });

        log.info("[AUDIT-ADMIN-AMB] Admin '{}' updated ambassador '{}'", adminUsername, saved.getCode());
        return toAdminAmbassadorResponse(saved, allProducts);
    }

    @Transactional
    public AdminAmbassadorResponse updateAmbassadorStatus(Long id, boolean active, String adminUsername) {
        Ambassador ambassador = ambassadorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy Đại sứ với ID: " + id));
        ambassador.setActive(active);
        Ambassador saved = ambassadorRepository.save(ambassador);
        log.info("[AUDIT-ADMIN-AMB] Admin '{}' set ambassador '{}' active={}",
                adminUsername, saved.getCode(), active);
        return toAdminAmbassadorResponse(saved, productRepository.findAll());
    }

    @Transactional
    public AdminAmbassadorResponse updateAmbassadorCommission(
            Long id,
            BigDecimal commissionRate,
            BigDecimal partnerDiscountRate,
            String adminUsername
    ) {
        Ambassador ambassador = ambassadorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy Đại sứ với ID: " + id));
        ambassador.setCommissionRate(commissionRate);
        ambassador.setPartnerDiscountRate(partnerDiscountRate);
        Ambassador saved = ambassadorRepository.save(ambassador);
        log.info("[AUDIT-ADMIN-AMB] Admin '{}' updated '{}' commissionRate={}% partnerDiscount={}%",
                adminUsername, saved.getCode(), commissionRate, partnerDiscountRate);
        return toAdminAmbassadorResponse(saved, productRepository.findAll());
    }

    public List<AdminUserResponse> getAllUsers(UserRole roleFilter, String search) {
        String q = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        return appUserRepository.findAllByOrderByIdAsc().stream()
                .filter(u -> roleFilter == null || u.getRole() == roleFilter)
                .filter(u -> q.isEmpty()
                        || u.getUsername().toLowerCase(Locale.ROOT).contains(q)
                        || u.getFullName().toLowerCase(Locale.ROOT).contains(q)
                        || (u.getPhone() != null && u.getPhone().toLowerCase(Locale.ROOT).contains(q))
                        || (u.getEmail() != null && u.getEmail().toLowerCase(Locale.ROOT).contains(q))
                        || (u.getAmbassadorCode() != null && u.getAmbassadorCode().toLowerCase(Locale.ROOT).contains(q)))
                .map(AdminUserResponse::from)
                .toList();
    }

    @Transactional
    public AdminUserResponse createUser(AdminCreateUserRequest req, String adminUsername) {
        String normalizedUsername = req.username().trim().toLowerCase(Locale.ROOT);
        if (normalizedUsername.contains("@") || normalizedUsername.contains(" ")) {
            throw new BusinessException("Tên đăng nhập không được chứa '@' hoặc khoảng trắng");
        }
        if (appUserRepository.existsByUsernameIgnoreCase(normalizedUsername)) {
            throw new BusinessException("Tên đăng nhập \"" + normalizedUsername + "\" đã tồn tại");
        }
        String normalizedPhone = OrderService.normalizePhone(req.phone());
        String normalizedEmail = req.email() == null || req.email().isBlank()
                ? null
                : req.email().trim().toLowerCase(Locale.ROOT);
        if (normalizedEmail != null && appUserRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new BusinessException("Email \"" + normalizedEmail + "\" đã tồn tại");
        }

        String resolvedCode = resolveAmbassadorCodeForRole(req.role(), req.ambassadorCode(), null);
        AppUser created = new AppUser(
                normalizedUsername,
                passwordEncoder.encode(req.password()),
                req.fullName().trim(),
                req.role(),
                normalizedPhone,
                resolvedCode
        );
        created.setEmail(normalizedEmail);
        AppUser saved = appUserRepository.save(created);
        log.info("[AUDIT-ADMIN-USER] Admin '{}' created user '{}' role={} ambassadorCode={}",
                adminUsername, saved.getUsername(), saved.getRole(), resolvedCode);
        return AdminUserResponse.from(saved);
    }

    @Transactional
    public AdminUserResponse updateUserStatus(Long id, boolean active, String adminUsername) {
        AppUser user = appUserRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản với ID: " + id));
        if (!active && user.getUsername().equalsIgnoreCase(adminUsername)) {
            throw new BusinessException("Không thể tự khóa tài khoản Quản trị viên đang đăng nhập");
        }
        user.setActive(active);
        AppUser saved = appUserRepository.save(user);
        log.info("[AUDIT-ADMIN-USER] Admin '{}' set user '{}' active={}",
                adminUsername, saved.getUsername(), active);
        return AdminUserResponse.from(saved);
    }

    @Transactional
    public AdminUserResponse updateUserRole(
            Long id,
            UserRole targetRole,
            String rawAmbassadorCode,
            String adminUsername
    ) {
        AppUser user = appUserRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản với ID: " + id));
        if (user.getUsername().equalsIgnoreCase(adminUsername) && targetRole != UserRole.ADMIN) {
            throw new BusinessException("Không thể tự hạ quyền tài khoản Quản trị viên đang đăng nhập");
        }

        String resolvedCode = resolveAmbassadorCodeForRole(targetRole, rawAmbassadorCode, user);
        user.setRole(targetRole);
        user.setAmbassadorCode(resolvedCode);
        AppUser saved = appUserRepository.save(user);
        log.info("[AUDIT-ADMIN-USER] Admin '{}' updated user '{}' role={} ambassadorCode={}",
                adminUsername, saved.getUsername(), targetRole, resolvedCode);
        return AdminUserResponse.from(saved);
    }

    @Transactional
    public AdminUserResponse resetUserPassword(Long id, String newPassword, String adminUsername) {
        AppUser user = appUserRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản với ID: " + id));
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        AppUser saved = appUserRepository.save(user);
        log.info("[AUDIT-ADMIN-PWD-RESET] Admin '{}' reset password for user '{}'",
                adminUsername, saved.getUsername());
        return AdminUserResponse.from(saved);
    }

    private String resolveAmbassadorCodeForRole(UserRole targetRole, String rawAmbassadorCode, AppUser currentUser) {
        if (targetRole != UserRole.AMBASSADOR) {
            return null;
        }
        String candidate;
        if (rawAmbassadorCode != null && !rawAmbassadorCode.isBlank()) {
            candidate = rawAmbassadorCode.trim().toUpperCase(Locale.ROOT);
        } else if (currentUser != null && currentUser.getAmbassadorCode() != null && !currentUser.getAmbassadorCode().isBlank()) {
            candidate = currentUser.getAmbassadorCode().trim().toUpperCase(Locale.ROOT);
        } else {
            throw new BusinessException("Vui lòng chọn Mã Đại sứ liên kết khi cấp vai trò Đại sứ");
        }

        Ambassador amb = ambassadorRepository.findByCodeIgnoreCase(candidate)
                .orElseThrow(() -> new BusinessException("Mã Đại sứ \"" + candidate + "\" không tồn tại trong hệ thống"));

        appUserRepository.findByAmbassadorCodeIgnoreCase(amb.getCode())
                .filter(existing -> currentUser == null || !existing.getId().equals(currentUser.getId()))
                .ifPresent(existing -> {
                    throw new BusinessException("Mã Đại sứ \"" + amb.getCode()
                            + "\" đã được gắn cho tài khoản @" + existing.getUsername());
                });

        return amb.getCode();
    }

    private void applyCuratedProducts(Ambassador ambassador, List<Long> curatedIds, List<Product> sortedProducts) {
        if (curatedIds == null) {
            return;
        }
        Map<Long, Integer> idToIndex = new LinkedHashMap<>();
        for (int i = 0; i < sortedProducts.size(); i++) {
            idToIndex.put(sortedProducts.get(i).getId(), i);
        }
        List<Long> validSelectedIds = curatedIds.stream()
                .filter(Objects::nonNull)
                .filter(idToIndex::containsKey)
                .distinct()
                .toList();
        ambassador.setCuratedProductIds(
                validSelectedIds.stream().map(String::valueOf).collect(Collectors.joining(","))
        );
        ambassador.setCuratedProductIndexes(
                validSelectedIds.stream().map(idToIndex::get).sorted().map(String::valueOf).collect(Collectors.joining(","))
        );
    }

    private AdminAmbassadorResponse toAdminAmbassadorResponse(Ambassador ambassador, List<Product> allProducts) {
        AmbassadorResponse resolvedProfile = AmbassadorResponse.from(ambassador, allProducts);
        List<Order> orders = orderRepository.findByAmbassadorCodeIgnoreCaseOrderByCreatedAtDesc(ambassador.getCode());
        List<GiftSetRequest> giftRequests = giftSetRequestRepository
                .findByAmbassadorCodeIgnoreCaseOrderByCreatedAtDesc(ambassador.getCode());

        int completedCount = 0;
        int pendingCount = 0;
        int cancelledCount = 0;
        BigDecimal completedNetRevenue = BigDecimal.ZERO;
        BigDecimal earnedCommission = BigDecimal.ZERO;
        BigDecimal pendingCommission = BigDecimal.ZERO;

        for (Order order : orders) {
            BigDecimal orderComm = order.getCommissionAmount() != null
                    ? order.getCommissionAmount()
                    : order.getFinalTotal().multiply(ambassador.getCommissionRate())
                            .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
            if (order.getStatus() == OrderStatus.COMPLETED) {
                completedCount++;
                completedNetRevenue = completedNetRevenue.add(order.getFinalTotal());
                earnedCommission = earnedCommission.add(orderComm);
            } else if (order.getStatus() == OrderStatus.CANCELLED) {
                cancelledCount++;
            } else {
                pendingCount++;
                pendingCommission = pendingCommission.add(orderComm);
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

        return new AdminAmbassadorResponse(
                ambassador.getId(),
                ambassador.getCode(),
                ambassador.getName(),
                ambassador.getSegment(),
                ambassador.getPhone(),
                ambassador.getEmail(),
                ambassador.getBio(),
                ambassador.getAvatarUrl(),
                ambassador.getCommissionRate(),
                ambassador.getPartnerDiscountRate(),
                resolvedProfile.curatedProductIds(),
                ambassador.isActive(),
                ambassador.getCreatedAt(),
                orders.size(),
                completedCount,
                pendingCount,
                cancelledCount,
                completedNetRevenue,
                earnedCommission,
                pendingCommission,
                giftServiceCommission,
                pendingGiftCommission,
                totalPayoutEligible,
                giftRequests.size(),
                tier
        );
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
