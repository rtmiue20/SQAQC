package com.lotusshop.dto;

import com.lotusshop.model.GiftRequestStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record UpdateGiftRequestStatusRequest(
        @NotNull(message = "Vui lòng chọn trạng thái xử lý")
        GiftRequestStatus status,

        @Size(max = 1000, message = "Ghi chú tối đa 1000 ký tự")
        String notes,

        @DecimalMin(value = "150000", message = "Ngân sách mỗi set tối thiểu 150.000đ")
        BigDecimal budgetPerSet,

        @Size(max = 50, message = "Mã Đại sứ tối đa 50 ký tự")
        String ambassadorCode
) {
}
