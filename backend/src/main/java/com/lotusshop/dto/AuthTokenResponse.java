package com.lotusshop.dto;

public record AuthTokenResponse(
        String token,
        AuthUserResponse user
) {
}
