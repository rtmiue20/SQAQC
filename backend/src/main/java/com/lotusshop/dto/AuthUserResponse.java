package com.lotusshop.dto;

import com.lotusshop.model.AppUser;
import com.lotusshop.model.UserRole;

public record AuthUserResponse(
        Long id,
        String username,
        String fullName,
        UserRole role,
        String phone,
        String email,
        String defaultAddress,
        String avatarUrl,
        String ambassadorCode
) {
    public static AuthUserResponse from(AppUser user) {
        return new AuthUserResponse(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getRole(),
                user.getPhone(),
                user.getEmail(),
                user.getDefaultAddress(),
                user.getAvatarUrl(),
                user.getAmbassadorCode()
        );
    }
}
