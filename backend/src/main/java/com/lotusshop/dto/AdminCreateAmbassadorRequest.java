package com.lotusshop.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record AdminCreateAmbassadorRequest(
        @NotBlank(message = "Mã Đại sứ không được để trống")
        @Pattern(regexp = "^[A-Za-z0-9_-]{4,40}$", message = "Mã Đại sứ gồm 4-40 ký tự chữ, số, '-' hoặc '_'")
        String code,

        @NotBlank(message = "Tên Đại sứ không được để trống")
        @Size(max = 255)
        String name,

        @NotBlank(message = "Phân khúc Đại sứ không được để trống")
        @Size(max = 120)
        String segment,

        @NotBlank(message = "Số điện thoại không được để trống")
        @Pattern(regexp = "^[0-9]{9,12}$", message = "Số điện thoại phải gồm 9 đến 12 chữ số")
        String phone,

        @NotBlank(message = "Email không được để trống")
        @Email(message = "Email không hợp lệ")
        @Size(max = 150)
        String email,

        @Size(max = 1000)
        String bio,

        @Size(max = 1000)
        String avatarUrl,

        @NotNull(message = "Tỷ lệ hoa hồng không được để trống")
        @DecimalMin(value = "1.00", message = "Hoa hồng tối thiểu 1%")
        @DecimalMax(value = "40.00", message = "Hoa hồng tối đa 40%")
        BigDecimal commissionRate,

        @NotNull(message = "Ưu đãi đối tác không được để trống")
        @DecimalMin(value = "0.00", message = "Ưu đãi đối tác không được âm")
        @DecimalMax(value = "30.00", message = "Ưu đãi đối tác tối đa 30%")
        BigDecimal partnerDiscountRate,

        List<Long> curatedProductIds,

        Boolean createAccount,

        @Size(max = 50)
        String username,

        @Size(max = 100)
        String password
) {
}
