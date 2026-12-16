package com.lotusshop.dto;

import com.lotusshop.model.Ambassador;
import com.lotusshop.model.Product;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

public record AmbassadorResponse(
        Long id,
        String code,
        String name,
        String segment,
        String phone,
        String email,
        String bio,
        String avatarUrl,
        BigDecimal commissionRate,
        BigDecimal partnerDiscountRate,
        BigDecimal partnerDiscountCap,
        List<Long> curatedProductIds,
        boolean active
) {
    public static final BigDecimal PARTNER_DISCOUNT_CAP = new BigDecimal("50000");

    public static AmbassadorResponse from(Ambassador ambassador, List<Product> allProducts) {
        List<Product> sorted = allProducts.stream()
                .sorted(Comparator.comparing(Product::getId))
                .toList();
        Set<Long> validProductIds = sorted.stream()
                .map(Product::getId)
                .collect(Collectors.toSet());

        List<Long> resolvedIds = new ArrayList<>();
        if (ambassador.getCuratedProductIds() != null) {
            Set<Long> dedup = new LinkedHashSet<>();
            for (String token : ambassador.getCuratedProductIds().split(",")) {
                String trimmed = token.trim();
                if (trimmed.isEmpty()) continue;
                try {
                    long pid = Long.parseLong(trimmed);
                    if (validProductIds.contains(pid)) {
                        dedup.add(pid);
                    }
                } catch (NumberFormatException ignored) {
                }
            }
            resolvedIds.addAll(dedup);
        } else if (ambassador.getCuratedProductIndexes() != null && !ambassador.getCuratedProductIndexes().isBlank()) {
            for (String token : ambassador.getCuratedProductIndexes().split(",")) {
                try {
                    int idx = Integer.parseInt(token.trim());
                    if (idx >= 0 && idx < sorted.size()) {
                        resolvedIds.add(sorted.get(idx).getId());
                    }
                } catch (NumberFormatException ignored) {
                }
            }
        }
        return new AmbassadorResponse(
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
                PARTNER_DISCOUNT_CAP,
                resolvedIds,
                ambassador.isActive()
        );
    }
}
