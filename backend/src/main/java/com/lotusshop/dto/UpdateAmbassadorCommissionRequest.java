package com.lotusshop.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record UpdateAmbassadorCommissionRequest(
        @NotNull(message = "Vui lòng nhập tỷ lệ hoa hồng")
        @DecimalMin(value = "0.0", message = "Tỷ lệ hoa hồng không được âm")
        @DecimalMax(value = "50.0", message = "Tỷ lệ hoa hồng tối đa 50%")
        BigDecimal commissionRate,

        @NotNull(message = "Vui lòng nhập tỷ lệ ưu đãi khách hàng")
        @DecimalMin(value = "0.0", message = "Tỷ lệ ưu đãi không được âm")
        @DecimalMax(value = "30.0", message = "Tỷ lệ ưu đãi tối đa 30%")
        BigDecimal partnerDiscountRate
) {
}
