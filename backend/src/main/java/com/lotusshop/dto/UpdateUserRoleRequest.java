package com.lotusshop.dto;

import com.lotusshop.model.UserRole;
import jakarta.validation.constraints.NotNull;

public record UpdateUserRoleRequest(
        @NotNull(message = "Vui lòng chọn vai trò hợp lệ")
        UserRole role,
        String ambassadorCode
) {
}
