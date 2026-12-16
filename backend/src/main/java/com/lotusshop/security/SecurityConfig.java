package com.lotusshop.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final RestSecurityErrorHandler restSecurityErrorHandler;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            RestSecurityErrorHandler restSecurityErrorHandler
    ) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.restSecurityErrorHandler = restSecurityErrorHandler;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(eh -> eh
                        .authenticationEntryPoint(restSecurityErrorHandler)
                        .accessDeniedHandler(restSecurityErrorHandler)
                )
                .authorizeHttpRequests(auth -> auth
                        // Auth endpoints
                        .requestMatchers(HttpMethod.POST, "/api/auth/login", "/api/auth/register").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/auth/me").authenticated()
                        .requestMatchers(HttpMethod.PUT, "/api/auth/profile").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/auth/change-password").authenticated()

                        // Public storefront read endpoints
                        .requestMatchers(HttpMethod.GET, "/api/products", "/api/products/*").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/vouchers").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/vouchers/validate").permitAll()

                        // Ambassador public profile & aggregated analytics vs protected commission dashboard/profile update
                        .requestMatchers(HttpMethod.GET, "/api/ambassadors/analytics").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/ambassadors/*/dashboard").hasAnyRole("AMBASSADOR", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, "/api/ambassadors/*/profile").hasAnyRole("AMBASSADOR", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/ambassadors", "/api/ambassadors/*").permitAll()

                        // Custom Lotus Gift Set Service: create & fail-closed lookup are public; my-requests & cancel require login; list/status require ADMIN
                        .requestMatchers(HttpMethod.POST, "/api/gift-requests").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/gift-requests/lookup").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/gift-requests/my").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/gift-requests/*/customer-cancel").authenticated()
                        .requestMatchers("/api/gift-requests/**").hasRole("ADMIN")

                        // Order endpoints: checkout & exact phone lookup are public; my-orders & cancel require login; list/status require ADMIN
                        .requestMatchers(HttpMethod.POST, "/api/orders").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/orders/lookup").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/orders/my").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/orders/*/customer-cancel").authenticated()
                        .requestMatchers(HttpMethod.GET, "/api/orders").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, "/api/orders/*/status").hasRole("ADMIN")

                        // Admin product CRUD, dashboard, user/ambassador management & seed reset
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/products/**").hasRole("ADMIN")
                        .requestMatchers("/api/dashboard/**").hasRole("ADMIN")
                        .requestMatchers("/api/seed/**").hasRole("ADMIN")

                        // Deny-by-default for any unlisted route (AC-B01)
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
