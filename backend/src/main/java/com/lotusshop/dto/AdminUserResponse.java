package com.lotusshop.dto;

import com.lotusshop.model.AppUser;

import java.time.LocalDateTime;

public record AdminUserResponse(
        Long id,
        String username,
        String fullName,
        String role,
        String phone,
        String email,
        String defaultAddress,
        String avatarUrl,
        String ambassadorCode,
        boolean active,
        LocalDateTime createdAt
) {
    public static AdminUserResponse from(AppUser user) {
        return new AdminUserResponse(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getRole().name(),
                user.getPhone(),
                user.getEmail(),
                user.getDefaultAddress(),
                user.getAvatarUrl(),
                user.getAmbassadorCode(),
                user.isActive(),
                user.getCreatedAt()
        );
    }
}
