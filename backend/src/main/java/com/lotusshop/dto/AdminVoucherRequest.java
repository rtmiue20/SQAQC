package com.lotusshop.dto;

import com.lotusshop.model.DiscountType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record AdminVoucherRequest(
        @NotBlank(message = "Mã voucher không được để trống")
        @Pattern(regexp = "^[A-Za-z0-9_-]{3,40}$", message = "Mã voucher gồm 3-40 ký tự chữ, số, '-' hoặc '_'")
        String code,

        @NotNull(message = "Vui lòng chọn loại giảm giá")
        DiscountType discountType,

        @NotNull(message = "Giá trị giảm không được để trống")
        @DecimalMin(value = "1", message = "Giá trị giảm phải lớn hơn 0")
        BigDecimal discountValue,

        @NotNull(message = "Trần giảm tối đa không được để trống")
        @DecimalMin(value = "1", message = "Trần giảm tối đa phải lớn hơn 0")
        BigDecimal maxDiscount,

        @NotNull(message = "Đơn tối thiểu không được để trống")
        @DecimalMin(value = "0", message = "Đơn tối thiểu không được âm")
        BigDecimal minOrderAmount,

        @NotBlank(message = "Mô tả voucher không được để trống")
        @Size(max = 500, message = "Mô tả voucher tối đa 500 ký tự")
        String description,

        Boolean active
) {
}
