package com.lotusshop.service;

import com.lotusshop.dto.AdminVoucherRequest;
import com.lotusshop.dto.VoucherResponse;
import com.lotusshop.dto.VoucherValidateResponse;
import com.lotusshop.exception.BusinessException;
import com.lotusshop.exception.ResourceNotFoundException;
import com.lotusshop.model.DiscountType;
import com.lotusshop.model.Voucher;
import com.lotusshop.repository.VoucherRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.util.List;
import java.util.Locale;

@Service
public class VoucherService {

    private static final Logger log = LoggerFactory.getLogger(VoucherService.class);
    private final VoucherRepository voucherRepository;

    public VoucherService(VoucherRepository voucherRepository) {
        this.voucherRepository = voucherRepository;
    }

    public List<VoucherResponse> getActiveVouchers() {
        return voucherRepository.findByActiveTrueOrderByCodeAsc().stream()
                .map(VoucherResponse::from)
                .toList();
    }

    public List<VoucherResponse> getAdminVouchers(Boolean activeFilter, String search) {
        String q = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        return voucherRepository.findAllByOrderByIdDesc().stream()
                .filter(v -> activeFilter == null || v.isActive() == activeFilter)
                .filter(v -> q.isEmpty()
                        || v.getCode().toLowerCase(Locale.ROOT).contains(q)
                        || v.getDescription().toLowerCase(Locale.ROOT).contains(q))
                .map(VoucherResponse::from)
                .toList();
    }

    @Transactional
    public VoucherResponse createVoucher(AdminVoucherRequest req, String adminUsername) {
        String normalizedCode = req.code().trim().toUpperCase(Locale.ROOT);
        if (voucherRepository.findByCodeIgnoreCase(normalizedCode).isPresent()) {
            throw new BusinessException("Mã voucher \"" + normalizedCode + "\" đã tồn tại");
        }
        validateVoucherPayload(req);
        BigDecimal maxDiscount = req.discountType() == DiscountType.FIXED
                ? req.discountValue()
                : req.maxDiscount();

        Voucher entity = new Voucher(
                normalizedCode,
                req.discountType(),
                req.discountValue(),
                maxDiscount,
                req.minOrderAmount(),
                req.description().trim(),
                req.active() == null || req.active()
        );
        Voucher saved = voucherRepository.save(entity);
        log.info("[AUDIT-ADMIN-VOUCHER] Admin '{}' created voucher '{}'", adminUsername, saved.getCode());
        return VoucherResponse.from(saved);
    }

    @Transactional
    public VoucherResponse updateVoucher(Long id, AdminVoucherRequest req, String adminUsername) {
        Voucher entity = voucherRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy voucher ID: " + id));
        String normalizedCode = req.code().trim().toUpperCase(Locale.ROOT);
        voucherRepository.findByCodeIgnoreCase(normalizedCode)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new BusinessException("Mã voucher \"" + normalizedCode + "\" đã tồn tại");
                });
        validateVoucherPayload(req);

        entity.setCode(normalizedCode);
        entity.setDiscountType(req.discountType());
        entity.setDiscountValue(req.discountValue());
        entity.setMaxDiscount(req.discountType() == DiscountType.FIXED ? req.discountValue() : req.maxDiscount());
        entity.setMinOrderAmount(req.minOrderAmount());
        entity.setDescription(req.description().trim());
        if (req.active() != null) {
            entity.setActive(req.active());
        }
        Voucher saved = voucherRepository.save(entity);
        log.info("[AUDIT-ADMIN-VOUCHER] Admin '{}' updated voucher '{}'", adminUsername, saved.getCode());
        return VoucherResponse.from(saved);
    }

    @Transactional
    public VoucherResponse updateVoucherStatus(Long id, boolean active, String adminUsername) {
        Voucher entity = voucherRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy voucher ID: " + id));
        entity.setActive(active);
        Voucher saved = voucherRepository.save(entity);
        log.info("[AUDIT-ADMIN-VOUCHER] Admin '{}' set voucher '{}' active={}", adminUsername, saved.getCode(), active);
        return VoucherResponse.from(saved);
    }

    @Transactional
    public void deleteVoucher(Long id, String adminUsername) {
        Voucher entity = voucherRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy voucher ID: " + id));
        voucherRepository.delete(entity);
        log.info("[AUDIT-ADMIN-VOUCHER] Admin '{}' deleted voucher '{}'", adminUsername, entity.getCode());
    }

    private void validateVoucherPayload(AdminVoucherRequest req) {
        if (req.discountType() == DiscountType.PERCENT
                && req.discountValue().compareTo(new BigDecimal("100")) > 0) {
            throw new BusinessException("Voucher giảm theo % không được vượt quá 100%");
        }
    }

    public VoucherValidateResponse validateVoucher(String rawCode, BigDecimal subtotal) {
        if (rawCode == null || rawCode.isBlank()) {
            throw new BusinessException("Vui lòng nhập mã giảm giá");
        }
        BigDecimal safeSubtotal = subtotal == null ? BigDecimal.ZERO : subtotal;
        String code = rawCode.trim().toUpperCase(Locale.ROOT);

        Voucher voucher = voucherRepository.findByCodeIgnoreCase(code)
                .filter(Voucher::isActive)
                .orElseThrow(() -> new BusinessException("Mã giảm giá \"" + code + "\" không hợp lệ hoặc đã hết hạn"));

        if (safeSubtotal.compareTo(voucher.getMinOrderAmount()) < 0) {
            throw new BusinessException("Mã " + voucher.getCode() + " chỉ áp dụng cho đơn hàng từ "
                    + formatVnd(voucher.getMinOrderAmount()));
        }

        BigDecimal discountAmount = calculateDiscount(voucher, safeSubtotal);
        BigDecimal finalTotal = safeSubtotal.subtract(discountAmount).max(BigDecimal.ZERO);

        return new VoucherValidateResponse(
                true,
                voucher.getCode(),
                discountAmount,
                finalTotal,
                voucher.getDescription(),
                "Áp dụng mã " + voucher.getCode() + " thành công"
        );
    }

    public BigDecimal calculateDiscount(Voucher voucher, BigDecimal subtotal) {
        if (subtotal.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }

        if (voucher.getDiscountType() == DiscountType.PERCENT) {
            BigDecimal rawDiscount = subtotal
                    .multiply(voucher.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);

            // [FIX SQA-BUG-02] Enforce maxDiscount ceiling (50,000 VND for UEH10) accurately
            BigDecimal cappedDiscount = voucher.getMaxDiscount() != null
                    ? rawDiscount.min(voucher.getMaxDiscount())
                    : rawDiscount;
            return cappedDiscount.min(subtotal);
        }

        return voucher.getDiscountValue().min(subtotal);
    }

    private String formatVnd(BigDecimal amount) {
        NumberFormat nf = NumberFormat.getInstance(Locale.forLanguageTag("vi-VN"));
        return nf.format(amount) + "đ";
    }
}
