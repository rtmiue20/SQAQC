package com.lotusshop.dto;

import java.math.BigDecimal;
import java.util.List;

public record B2AAnalyticsResponse(
        int totalAmbassadors,
        int activeAmbassadors,
        int totalProducts,
        int totalStock,
        int totalOrders,
        int b2aOrders,
        int b2aOrderSharePercent,
        BigDecimal completedB2aRevenue,
        BigDecimal totalEarnedCommission,
        BigDecimal totalPendingCommission,
        int totalGiftRequests,
        BigDecimal totalGiftBudget,
        BigDecimal totalGiftCommission,
        BigDecimal totalPendingGiftCommission,
        BigDecimal minCommissionRate,
        BigDecimal maxCommissionRate,
        BigDecimal partnerDiscountRate,
        BigDecimal partnerDiscountCap,
        BigDecimal serviceCommissionRate,
        StatusBreakdown statusBreakdown,
        List<CategoryDemandItem> categoryDemands,
        List<AmbassadorPerformanceItem> ambassadorPerformances,
        List<DailySeriesPoint> dailySeries,
        List<TopProductItem> topProducts
) {
    public record StatusBreakdown(
            int completedOrders,
            int shippingOrders,
            int pendingOrders,
            int cancelledOrders,
            int completedGifts,
            int quotedGifts,
            int newGifts,
            int cancelledGifts
    ) {
    }

    public record CategoryDemandItem(
            String category,
            int productCount,
            int totalStock,
            int unitsSold,
            BigDecimal revenue,
            int sharePercent
    ) {
    }

    public record AmbassadorPerformanceItem(
            String code,
            String name,
            String segment,
            String avatarUrl,
            BigDecimal commissionRate,
            BigDecimal partnerDiscountRate,
            int curatedProductCount,
            int totalOrders,
            int completedOrders,
            int pendingOrders,
            int cancelledOrders,
            BigDecimal completedRevenue,
            BigDecimal earnedCommission,
            BigDecimal pendingCommission,
            int giftRequestCount,
            BigDecimal giftCommission,
            String tier
    ) {
    }

    public record DailySeriesPoint(
            String dateKey,
            String dateLabel,
            BigDecimal revenue,
            BigDecimal b2aRevenue,
            int orderCount,
            int b2aOrderCount
    ) {
    }

    public record TopProductItem(
            Long id,
            String name,
            String category,
            BigDecimal price,
            int stock,
            int unitsSold
    ) {
    }
}
