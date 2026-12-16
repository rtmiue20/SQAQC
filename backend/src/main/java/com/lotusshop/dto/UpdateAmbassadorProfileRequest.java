package com.lotusshop.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record UpdateAmbassadorProfileRequest(
        @NotBlank(message = "Tên Đại sứ không được để trống")
        @Size(max = 255, message = "Tên Đại sứ tối đa 255 ký tự")
        String name,

        @NotBlank(message = "Phân khúc / vai trò Đại sứ không được để trống")
        @Size(max = 120, message = "Phân khúc tối đa 120 ký tự")
        String segment,

        @NotBlank(message = "Số điện thoại không được để trống")
        @Pattern(regexp = "^[0-9]{9,12}$", message = "Số điện thoại phải gồm 9 đến 12 chữ số")
        String phone,

        @NotBlank(message = "Email liên hệ không được để trống")
        @Email(message = "Email liên hệ không hợp lệ")
        @Size(max = 150, message = "Email tối đa 150 ký tự")
        String email,

        @NotBlank(message = "Giới thiệu Đại sứ không được để trống")
        @Size(max = 1000, message = "Giới thiệu tối đa 1000 ký tự")
        String bio,

        @Size(max = 1000, message = "Đường dẫn ảnh đại diện tối đa 1000 ký tự")
        String avatarUrl,

        List<Long> curatedProductIds
) {
}
