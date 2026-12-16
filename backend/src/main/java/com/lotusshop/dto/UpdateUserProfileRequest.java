package com.lotusshop.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateUserProfileRequest(
        @NotBlank(message = "Họ và tên không được để trống")
        @Size(max = 255, message = "Họ và tên tối đa 255 ký tự")
        String fullName,

        @NotBlank(message = "Số điện thoại không được để trống")
        @Pattern(regexp = "^[0-9]{9,12}$", message = "Số điện thoại phải gồm 9 đến 12 chữ số")
        String phone,

        @Email(message = "Email không hợp lệ")
        @Size(max = 150, message = "Email tối đa 150 ký tự")
        String email,

        @Size(max = 500, message = "Địa chỉ mặc định tối đa 500 ký tự")
        String defaultAddress,

        @Size(max = 1000, message = "Đường dẫn ảnh đại diện tối đa 1000 ký tự")
        String avatarUrl
) {
}
