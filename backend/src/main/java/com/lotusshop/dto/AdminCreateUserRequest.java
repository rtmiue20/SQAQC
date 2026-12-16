package com.lotusshop.dto;

import com.lotusshop.model.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AdminCreateUserRequest(
        @NotBlank(message = "Vui lòng nhập tên đăng nhập")
        @Size(min = 3, max = 50, message = "Tên đăng nhập từ 3-50 ký tự")
        String username,

        @NotBlank(message = "Vui lòng nhập mật khẩu")
        @Size(min = 6, max = 100, message = "Mật khẩu tối thiểu 6 ký tự")
        String password,

        @NotBlank(message = "Vui lòng nhập họ và tên")
        @Size(max = 255)
        String fullName,

        @NotBlank(message = "Vui lòng nhập số điện thoại")
        @Pattern(regexp = "^[0-9]{9,12}$", message = "Số điện thoại phải gồm 9 đến 12 chữ số")
        String phone,

        @Email(message = "Email không hợp lệ")
        @Size(max = 150)
        String email,

        @NotNull(message = "Vui lòng chọn vai trò")
        UserRole role,

        String ambassadorCode
) {
}
