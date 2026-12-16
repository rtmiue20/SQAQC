package com.lotusshop.security;

import com.lotusshop.model.AppUser;
import com.lotusshop.repository.AppUserRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthenticationFilter.class);

    private final JwtService jwtService;
    private final AppUserRepository appUserRepository;
    private final RestSecurityErrorHandler securityErrorHandler;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            AppUserRepository appUserRepository,
            RestSecurityErrorHandler securityErrorHandler
    ) {
        this.jwtService = jwtService;
        this.appUserRepository = appUserRepository;
        this.securityErrorHandler = securityErrorHandler;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith("Bearer ")) {
            String rawToken = header.substring(7).trim();
            try {
                Claims claims = jwtService.parseClaims(rawToken);
                String username = claims.getSubject();
                String role = claims.get("role", String.class);
                if (username != null && role != null) {
                    AppUser dbUser = appUserRepository.findByUsernameIgnoreCase(username).orElse(null);
                    if (dbUser == null || !dbUser.isActive()) {
                        log.warn("[AUDIT-JWT] Rejected token for inactive or unknown user '{}' on {} {}",
                                username, request.getMethod(), request.getRequestURI());
                        SecurityContextHolder.clearContext();
                        securityErrorHandler.commence(
                                request,
                                response,
                                new BadCredentialsException("Tài khoản đã bị khóa hoặc không còn tồn tại")
                        );
                        return;
                    }
                    String effectiveRole = dbUser.getRole().name();
                    var auth = new UsernamePasswordAuthenticationToken(
                            dbUser.getUsername(),
                            null,
                            List.of(new SimpleGrantedAuthority("ROLE_" + effectiveRole))
                    );
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
            } catch (JwtException | IllegalArgumentException ex) {
                log.warn("[AUDIT-JWT] Rejected invalid/expired token ({}) on {} {}",
                        ex.getClass().getSimpleName(), request.getMethod(), request.getRequestURI());
                SecurityContextHolder.clearContext();
                securityErrorHandler.commence(
                        request,
                        response,
                        new BadCredentialsException("Token xác thực không hợp lệ hoặc đã hết hạn")
                );
                return;
            }
        }
        filterChain.doFilter(request, response);
    }
}
