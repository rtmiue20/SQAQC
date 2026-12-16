package com.lotusshop.service;

import com.lotusshop.dto.CreateGiftSetRequest;
import com.lotusshop.dto.GiftSetRequestResponse;
import com.lotusshop.dto.UpdateGiftRequestStatusRequest;
import com.lotusshop.exception.BusinessException;
import com.lotusshop.exception.ResourceNotFoundException;
import com.lotusshop.model.Ambassador;
import com.lotusshop.model.AppUser;
import com.lotusshop.model.GiftRequestStatus;
import com.lotusshop.model.GiftSetRequest;
import com.lotusshop.model.UserRole;
import com.lotusshop.repository.AmbassadorRepository;
import com.lotusshop.repository.AppUserRepository;
import com.lotusshop.repository.GiftSetRequestRepository;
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

@Service
public class GiftSetRequestService {

    private static final Logger log = LoggerFactory.getLogger(GiftSetRequestService.class);
    public static final BigDecimal SERVICE_COMMISSION_RATE = new BigDecimal("8.00");
    private static final BigDecimal MIN_BUDGET_PER_SET = new BigDecimal("150000");

    private final GiftSetRequestRepository giftSetRequestRepository;
    private final AmbassadorRepository ambassadorRepository;
    private final AppUserRepository appUserRepository;

    public GiftSetRequestService(
            GiftSetRequestRepository giftSetRequestRepository,
            AmbassadorRepository ambassadorRepository,
            AppUserRepository appUserRepository
    ) {
        this.giftSetRequestRepository = giftSetRequestRepository;
        this.ambassadorRepository = ambassadorRepository;
        this.appUserRepository = appUserRepository;
    }

    public List<GiftSetRequestResponse> getAllRequests() {
        return getRequests(null, null);
    }

    public List<GiftSetRequestResponse> getRequests(GiftRequestStatus status, String search) {
        String q = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        return giftSetRequestRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(g -> status == null || g.getStatus() == status)
                .filter(g -> q.isEmpty()
                        || g.getRequestCode().toLowerCase(Locale.ROOT).contains(q)
                        || g.getRequesterName().toLowerCase(Locale.ROOT).contains(q)
                        || g.getRequesterPhone().toLowerCase(Locale.ROOT).contains(q)
                        || (g.getOrganizationName() != null && g.getOrganizationName().toLowerCase(Locale.ROOT).contains(q))
                        || (g.getAmbassadorCode() != null && g.getAmbassadorCode().toLowerCase(Locale.ROOT).contains(q)))
                .map(GiftSetRequestResponse::from)
                .toList();
    }

    public List<GiftSetRequestResponse> getMyRequests(String authenticatedUsername) {
        AppUser user = appUserRepository.findByUsernameIgnoreCase(authenticatedUsername)
                .orElseThrow(() -> new AccessDeniedException("Không xác định được tài khoản người dùng"));
        Map<Long, GiftSetRequest> merged = new LinkedHashMap<>();
        for (GiftSetRequest req : giftSetRequestRepository.findByOwnerUsernameOrderByCreatedAtDesc(user.getUsername())) {
            merged.put(req.getId(), req);
        }
        if (user.getPhone() != null && !user.getPhone().isBlank()) {
            for (GiftSetRequest req : giftSetRequestRepository.findByRequesterPhoneOrderByCreatedAtDesc(user.getPhone())) {
                if (req.getOwnerUsername() == null) {
                    merged.putIfAbsent(req.getId(), req);
                }
            }
        }
        return merged.values().stream()
                .sorted(Comparator.comparing(GiftSetRequest::getCreatedAt).reversed())
                .map(GiftSetRequestResponse::from)
                .toList();
    }

    public List<GiftSetRequestResponse> lookupRequests(String phone, String requestCode) {
        String normalizedPhone = OrderService.normalizePhone(phone);
        String codeFilter = requestCode == null ? "" : requestCode.trim().toUpperCase(Locale.ROOT);
        return giftSetRequestRepository.findByRequesterPhoneOrderByCreatedAtDesc(normalizedPhone).stream()
                .filter(g -> codeFilter.isEmpty() || g.getRequestCode().toUpperCase(Locale.ROOT).contains(codeFilter))
                .map(GiftSetRequestResponse::from)
                .toList();
    }

    @Transactional
    public GiftSetRequestResponse createRequest(CreateGiftSetRequest req, String authenticatedUsername) {
        String normalizedPhone = OrderService.normalizePhone(req.requesterPhone());

        AppUser currentUser = null;
        if (authenticatedUsername != null && !authenticatedUsername.isBlank()) {
            currentUser = appUserRepository.findByUsernameIgnoreCase(authenticatedUsername).orElse(null);
        }

        // [FIX SQA-BUG-06B] Service-level validation for quantity >= 5 and budgetPerSet >= 150,000 VND
        if (req.quantity() == null || req.quantity() < 5) {
            throw new BusinessException("Dịch vụ thiết kế riêng áp dụng cho số lượng tối thiểu từ 5 set quà");
        }
        if (req.budgetPerSet() == null || req.budgetPerSet().compareTo(MIN_BUDGET_PER_SET) < 0) {
            throw new BusinessException("Ngân sách tối thiểu mỗi set quà Sen là 150.000đ");
        }

        BigDecimal estimatedTotal = req.budgetPerSet().multiply(BigDecimal.valueOf(req.quantity()));

        String resolvedAmbassadorCode = null;
        BigDecimal estimatedCommission = BigDecimal.ZERO;

        if (req.ambassadorCode() != null && !req.ambassadorCode().isBlank()) {
            String code = req.ambassadorCode().trim().toUpperCase(Locale.ROOT);
            Ambassador ambassador = ambassadorRepository.findByCodeIgnoreCase(code)
                    .filter(Ambassador::isActive)
                    .orElseThrow(() -> new BusinessException("Mã Đại sứ giới thiệu \"" + code + "\" không tồn tại"));
            String ambPhone = ambassador.getPhone() == null ? "" : ambassador.getPhone().trim().replaceAll("\\s+", "");
            boolean samePhone = normalizedPhone.equals(ambPhone);
            boolean sameAccount = currentUser != null
                    && currentUser.getAmbassadorCode() != null
                    && currentUser.getAmbassadorCode().equalsIgnoreCase(ambassador.getCode());
            if (samePhone || sameAccount) {
                throw new BusinessException("Đại sứ không được tự gửi yêu cầu gắn mã giới thiệu của chính mình");
            }
            resolvedAmbassadorCode = ambassador.getCode();
            estimatedCommission = estimatedTotal
                    .multiply(SERVICE_COMMISSION_RATE)
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
        }

        GiftSetRequest entity = new GiftSetRequest();
        entity.setRequestCode(generateNextRequestCode());
        entity.setRequesterName(req.requesterName().trim());
        entity.setRequesterPhone(normalizedPhone);
        entity.setOrganizationName(req.organizationName() == null ? "" : req.organizationName().trim());
        entity.setOccasion(req.occasion().trim());
        entity.setQuantity(req.quantity());
        entity.setBudgetPerSet(req.budgetPerSet());
        entity.setEstimatedTotal(estimatedTotal);
        entity.setCustomEngraving(req.customEngraving() == null ? "" : req.customEngraving().trim());
        entity.setAmbassadorCode(resolvedAmbassadorCode);
        entity.setEstimatedCommission(estimatedCommission);
        entity.setStatus(GiftRequestStatus.NEW);
        entity.setNotes(req.notes() == null ? "" : req.notes().trim());
        if (currentUser != null) {
            entity.setOwnerUsername(currentUser.getUsername());
        }

        GiftSetRequest saved = giftSetRequestRepository.save(entity);
        log.info("[AUDIT-GIFT-REQ] Created request {} qty={} total={}",
                saved.getRequestCode(), saved.getQuantity(), saved.getEstimatedTotal());
        return GiftSetRequestResponse.from(saved);
    }

    @Transactional
    public GiftSetRequestResponse cancelRequestByCustomer(Long id, String authenticatedUsername) {
        GiftSetRequest entity = giftSetRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu set quà ID: " + id));
        AppUser caller = appUserRepository.findByUsernameIgnoreCase(authenticatedUsername)
                .orElseThrow(() -> new AccessDeniedException("Phiên đăng nhập không hợp lệ"));

        if (caller.getRole() != UserRole.ADMIN) {
            boolean ownsByUsername = entity.getOwnerUsername() != null
                    && entity.getOwnerUsername().equalsIgnoreCase(caller.getUsername());
            boolean ownsByPhone = entity.getOwnerUsername() == null
                    && caller.getPhone() != null
                    && caller.getPhone().equals(entity.getRequesterPhone());
            if (!ownsByUsername && !ownsByPhone) {
                throw new AccessDeniedException("Bạn không có quyền hủy yêu cầu báo giá của người khác");
            }
        }
        if (entity.getStatus() != GiftRequestStatus.NEW) {
            throw new BusinessException("Chỉ có thể hủy yêu cầu khi đang ở trạng thái Mới tiếp nhận");
        }
        entity.setStatus(GiftRequestStatus.CANCELLED);
        GiftSetRequest saved = giftSetRequestRepository.save(entity);
        log.info("[AUDIT-GIFT-CANCEL] User '{}' cancelled {}", caller.getUsername(), saved.getRequestCode());
        return GiftSetRequestResponse.from(saved);
    }

    @Transactional
    public GiftSetRequestResponse updateStatus(Long id, UpdateGiftRequestStatusRequest req) {
        GiftSetRequest entity = giftSetRequestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu set quà ID: " + id));
        GiftRequestStatus current = entity.getStatus();
        GiftRequestStatus targetStatus = req.status();
        if (current == targetStatus) {
            throw new BusinessException("Yêu cầu set quà đã ở trạng thái " + targetStatus.getLabel());
        }
        boolean validTransition = switch (current) {
            case NEW -> targetStatus == GiftRequestStatus.QUOTED
                    || targetStatus == GiftRequestStatus.COMPLETED
                    || targetStatus == GiftRequestStatus.CANCELLED;
            case QUOTED -> targetStatus == GiftRequestStatus.COMPLETED
                    || targetStatus == GiftRequestStatus.CANCELLED;
            case COMPLETED, CANCELLED -> false;
        };
        if (!validTransition) {
            throw new BusinessException("Không thể chuyển trạng thái yêu cầu set quà từ \""
                    + current.getLabel() + "\" sang \"" + targetStatus.getLabel() + "\"");
        }

        if (req.budgetPerSet() != null) {
            if (req.budgetPerSet().compareTo(MIN_BUDGET_PER_SET) < 0) {
                throw new BusinessException("Ngân sách tối thiểu mỗi set quà Sen là 150.000đ");
            }
            entity.setBudgetPerSet(req.budgetPerSet());
            entity.setEstimatedTotal(req.budgetPerSet().multiply(BigDecimal.valueOf(entity.getQuantity())));
        }

        if (req.ambassadorCode() != null) {
            if (req.ambassadorCode().isBlank()) {
                entity.setAmbassadorCode(null);
            } else {
                String code = req.ambassadorCode().trim().toUpperCase(Locale.ROOT);
                Ambassador amb = ambassadorRepository.findByCodeIgnoreCase(code)
                        .orElseThrow(() -> new BusinessException("Mã Đại sứ \"" + code + "\" không tồn tại"));
                entity.setAmbassadorCode(amb.getCode());
            }
        }

        if (targetStatus == GiftRequestStatus.CANCELLED || entity.getAmbassadorCode() == null) {
            entity.setEstimatedCommission(BigDecimal.ZERO);
        } else {
            entity.setEstimatedCommission(
                    entity.getEstimatedTotal()
                            .multiply(SERVICE_COMMISSION_RATE)
                            .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP)
            );
        }

        if (req.notes() != null) {
            entity.setNotes(req.notes().trim());
        }

        entity.setStatus(targetStatus);
        GiftSetRequest saved = giftSetRequestRepository.save(entity);
        log.info("[AUDIT-GIFT-STATUS] Updated {} from {} to {}", saved.getRequestCode(), current, targetStatus);
        return GiftSetRequestResponse.from(saved);
    }

    public GiftSetRequestResponse updateStatus(Long id, GiftRequestStatus status) {
        return updateStatus(id, new UpdateGiftRequestStatusRequest(status, null, null, null));
    }

    private String generateNextRequestCode() {
        long nextNumber = 2001 + giftSetRequestRepository.count();
        while (giftSetRequestRepository.existsByRequestCode("GIFT-" + nextNumber)) {
            nextNumber++;
        }
        return "GIFT-" + nextNumber;
    }
}
