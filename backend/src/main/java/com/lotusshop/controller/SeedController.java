package com.lotusshop.controller;

import com.lotusshop.config.DataSeeder;
import com.lotusshop.dto.SeedResetResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/seed")
@ConditionalOnProperty(name = "app.seed.reset-enabled", havingValue = "true")
public class SeedController {

    private static final Logger log = LoggerFactory.getLogger(SeedController.class);

    private final DataSeeder dataSeeder;

    public SeedController(DataSeeder dataSeeder) {
        this.dataSeeder = dataSeeder;
    }

    @PostMapping("/reset")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SeedResetResponse> resetSeedData(Authentication authentication) {
        String actor = authentication != null ? authentication.getName() : "system";
        log.warn("[AUDIT-SEED-RESET] Database seed reset triggered by ADMIN '{}'", actor);
        return ResponseEntity.ok(dataSeeder.resetSeedData());
    }
}
