package com.lotusshop.dto;

import jakarta.validation.constraints.NotNull;

public record UpdateActiveStatusRequest(
        @NotNull(message = "Vui lòng cung cấp trạng thái hoạt động")
        Boolean active
) {
}
