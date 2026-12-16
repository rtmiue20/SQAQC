package com.lotusshop.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record CreateGiftSetRequest(
        @NotBlank(message = "Vui lòng nhập họ tên người liên hệ")
        String requesterName,

        @NotBlank(message = "Vui lòng nhập số điện thoại liên hệ")
        String requesterPhone,

        String organizationName,

        @NotBlank(message = "Vui lòng nhập dịp tặng quà / sự kiện")
        String occasion,

        // [FIX SQA-BUG-06B] Enforce minimum 5 custom gift sets per corporate/club B2A2C order
        @NotNull(message = "Vui lòng nhập số lượng hộp quà")
        @Min(value = 5, message = "Dịch vụ thiết kế riêng áp dụng cho số lượng tối thiểu từ 5 set quà")
        Integer quantity,

        // [FIX SQA-BUG-06B] Enforce minimum 150,000 VND budget per custom Lotus gift set
        @NotNull(message = "Vui lòng nhập ngân sách dự kiến mỗi hộp")
        @DecimalMin(value = "150000", message = "Ngân sách tối thiểu mỗi set quà Sen là 150.000đ")
        BigDecimal budgetPerSet,

        String customEngraving,

        String ambassadorCode,

        String notes
) {
}
