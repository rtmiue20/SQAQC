package com.lotusshop.dto;

import java.math.BigDecimal;
import java.util.List;

public record AmbassadorDashboardResponse(
        AmbassadorResponse ambassador,
        int totalReferredOrders,
        int completedOrdersCount,
        int pendingOrdersCount,
        int cancelledOrdersCount,
        BigDecimal referredGrossSubtotal,
        BigDecimal completedNetRevenue,
        BigDecimal earnedCommission,
        BigDecimal pendingCommission,
        BigDecimal giftServiceCommission,
        BigDecimal pendingGiftCommission,
        BigDecimal totalPayoutEligible,
        String tier,
        List<OrderResponse> referredOrders,
        List<GiftSetRequestResponse> referredGiftRequests
) {
}
