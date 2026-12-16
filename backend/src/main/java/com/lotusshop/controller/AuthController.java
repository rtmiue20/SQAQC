package com.lotusshop.controller;

import com.lotusshop.dto.AuthLoginRequest;
import com.lotusshop.dto.AuthRegisterRequest;
import com.lotusshop.dto.AuthTokenResponse;
import com.lotusshop.dto.AuthUserResponse;
import com.lotusshop.dto.ChangePasswordRequest;
import com.lotusshop.dto.UpdateUserProfileRequest;
import com.lotusshop.exception.BusinessException;
import com.lotusshop.model.Ambassador;
import com.lotusshop.model.AppUser;
import com.lotusshop.model.UserRole;
import com.lotusshop.repository.AmbassadorRepository;
import com.lotusshop.repository.AppUserRepository;
import com.lotusshop.security.JwtService;
import com.lotusshop.service.OrderService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    private final AppUserRepository appUserRepository;
    private final AmbassadorRepository ambassadorRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthController(
            AppUserRepository appUserRepository,
            AmbassadorRepository ambassadorRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.appUserRepository = appUserRepository;
        this.ambassadorRepository = ambassadorRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthTokenResponse> login(@Valid @RequestBody AuthLoginRequest request) {
        String normalizedInput = request.username().trim().toLowerCase(Locale.ROOT);
        AppUser user = resolveUserByUsernameOrEmail(normalizedInput)
                .filter(AppUser::isActive)
                .orElseThrow(() -> {
                    log.warn("[AUDIT-LOGIN-FAIL] Unknown or inactive identifier '{}'", normalizedInput);
                    return new BadCredentialsException("Email/tên đăng nhập hoặc mật khẩu không chính xác");
                });

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            log.warn("[AUDIT-LOGIN-FAIL] Invalid password for username '{}'", user.getUsername());
            throw new BadCredentialsException("Email/tên đăng nhập hoặc mật khẩu không chính xác");
        }

        String token = jwtService.generateToken(
                user.getUsername(),
                user.getRole().name(),
                user.getAmbassadorCode()
        );
        log.info("[AUDIT-LOGIN-OK] User '{}' signed in with role {}", user.getUsername(), user.getRole());
        return ResponseEntity.ok(new AuthTokenResponse(token, AuthUserResponse.from(user)));
    }

    @PostMapping("/register")
    public ResponseEntity<AuthTokenResponse> register(@Valid @RequestBody AuthRegisterRequest request) {
        String normalizedUsername = request.username().trim().toLowerCase(Locale.ROOT);
        if (normalizedUsername.contains("@") || normalizedUsername.contains(" ")) {
            throw new BusinessException("Tên đăng nhập không được chứa khoảng trắng hoặc ký tự '@'");
        }
        if (appUserRepository.existsByUsernameIgnoreCase(normalizedUsername)) {
            throw new BusinessException("Tên đăng nhập \"" + normalizedUsername + "\" đã được sử dụng");
        }
        String normalizedPhone = OrderService.normalizePhone(request.phone());
        String normalizedEmail = request.email() == null || request.email().isBlank()
                ? null
                : request.email().trim().toLowerCase(Locale.ROOT);
        if (normalizedEmail != null && (appUserRepository.existsByEmailIgnoreCase(normalizedEmail)
                || ambassadorRepository.findByEmailIgnoreCase(normalizedEmail).isPresent())) {
            throw new BusinessException("Email \"" + normalizedEmail + "\" đã được sử dụng");
        }

        AppUser userToSave = new AppUser(
                normalizedUsername,
                passwordEncoder.encode(request.password()),
                request.fullName().trim(),
                UserRole.CUSTOMER,
                normalizedPhone,
                null
        );
        userToSave.setEmail(normalizedEmail);
        AppUser created = appUserRepository.save(userToSave);

        String token = jwtService.generateToken(created.getUsername(), created.getRole().name(), null);
        log.info("[AUDIT-REGISTER] Created new CUSTOMER account '{}'", created.getUsername());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new AuthTokenResponse(token, AuthUserResponse.from(created)));
    }

    @GetMapping("/me")
    public ResponseEntity<AuthUserResponse> me(Authentication authentication) {
        AppUser user = appUserRepository.findByUsernameIgnoreCase(authentication.getName())
                .orElseThrow(() -> new BadCredentialsException("Không tìm thấy phiên đăng nhập"));
        return ResponseEntity.ok(AuthUserResponse.from(user));
    }

    @PutMapping("/profile")
    @Transactional
    public ResponseEntity<AuthUserResponse> updateProfile(
            @Valid @RequestBody UpdateUserProfileRequest request,
            Authentication authentication
    ) {
        AppUser user = appUserRepository.findByUsernameIgnoreCase(authentication.getName())
                .orElseThrow(() -> new BadCredentialsException("Không tìm thấy phiên đăng nhập"));

        String normalizedPhone = OrderService.normalizePhone(request.phone());
        String normalizedEmail = request.email() == null || request.email().isBlank()
                ? null
                : request.email().trim().toLowerCase(Locale.ROOT);

        if (normalizedEmail != null) {
            appUserRepository.findByEmailIgnoreCase(normalizedEmail)
                    .filter(existing -> !existing.getId().equals(user.getId()))
                    .ifPresent(existing -> {
                        throw new BusinessException("Email \"" + normalizedEmail + "\" đã được tài khoản khác sử dụng");
                    });
            ambassadorRepository.findByEmailIgnoreCase(normalizedEmail)
                    .filter(amb -> user.getAmbassadorCode() == null || !amb.getCode().equalsIgnoreCase(user.getAmbassadorCode()))
                    .ifPresent(amb -> {
                        throw new BusinessException("Email \"" + normalizedEmail + "\" đã được Đại sứ khác sử dụng");
                    });
        }

        user.setFullName(request.fullName().trim());
        user.setPhone(normalizedPhone);
        user.setEmail(normalizedEmail);
        user.setDefaultAddress(request.defaultAddress() == null || request.defaultAddress().isBlank()
                ? null
                : request.defaultAddress().trim());
        if (request.avatarUrl() != null) {
            user.setAvatarUrl(request.avatarUrl().isBlank() ? null : request.avatarUrl().trim());
        }

        AppUser saved = appUserRepository.save(user);

        if (saved.getRole() == UserRole.AMBASSADOR && saved.getAmbassadorCode() != null) {
            ambassadorRepository.findByCodeIgnoreCase(saved.getAmbassadorCode()).ifPresent(amb -> {
                amb.setName(saved.getFullName());
                amb.setPhone(saved.getPhone());
                if (normalizedEmail != null) {
                    amb.setEmail(normalizedEmail);
                }
                if (request.avatarUrl() != null) {
                    amb.setAvatarUrl(request.avatarUrl().isBlank() ? null : request.avatarUrl().trim());
                }
                ambassadorRepository.save(amb);
            });
        }

        log.info("[AUDIT-USER-PROFILE] User '{}' updated own profile", saved.getUsername());
        return ResponseEntity.ok(AuthUserResponse.from(saved));
    }

    @PostMapping("/change-password")
    @Transactional
    public ResponseEntity<Map<String, Object>> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            Authentication authentication
    ) {
        AppUser user = appUserRepository.findByUsernameIgnoreCase(authentication.getName())
                .orElseThrow(() -> new BadCredentialsException("Không tìm thấy phiên đăng nhập"));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessException("Mật khẩu hiện tại không chính xác");
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new BusinessException("Mật khẩu mới phải khác mật khẩu hiện tại");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        appUserRepository.save(user);
        log.info("[AUDIT-PWD-CHANGE] User '{}' changed password", user.getUsername());
        return ResponseEntity.ok(Map.of("updated", true, "message", "Đã đổi mật khẩu thành công"));
    }

    private java.util.Optional<AppUser> resolveUserByUsernameOrEmail(String identifier) {
        var direct = appUserRepository.findByUsernameIgnoreCase(identifier);
        if (direct.isPresent()) {
            return direct;
        }
        if (identifier.contains("@")) {
            var byUserEmail = appUserRepository.findByEmailIgnoreCase(identifier);
            if (byUserEmail.isPresent()) {
                return byUserEmail;
            }
            var byAmbassadorEmail = ambassadorRepository.findByEmailIgnoreCase(identifier)
                    .flatMap(amb -> appUserRepository.findByAmbassadorCodeIgnoreCase(amb.getCode()));
            if (byAmbassadorEmail.isPresent()) {
                return byAmbassadorEmail;
            }
            if (identifier.endsWith("@lotusshop.vn")) {
                String localPart = identifier.substring(0, identifier.indexOf('@'));
                return appUserRepository.findByUsernameIgnoreCase(localPart);
            }
        }
        return java.util.Optional.empty();
    }
}
