package com.lotusshop.controller;

import com.lotusshop.dto.CreateGiftSetRequest;
import com.lotusshop.dto.GiftSetRequestResponse;
import com.lotusshop.dto.UpdateGiftRequestStatusRequest;
import com.lotusshop.service.GiftSetRequestService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/gift-requests")
public class GiftSetRequestController {

    private final GiftSetRequestService giftSetRequestService;

    public GiftSetRequestController(GiftSetRequestService giftSetRequestService) {
        this.giftSetRequestService = giftSetRequestService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<GiftSetRequestResponse>> getAllRequests() {
        return ResponseEntity.ok(giftSetRequestService.getAllRequests());
    }

    @GetMapping("/my")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<GiftSetRequestResponse>> getMyRequests(Authentication authentication) {
        return ResponseEntity.ok(giftSetRequestService.getMyRequests(authentication.getName()));
    }

    @GetMapping("/lookup")
    public ResponseEntity<List<GiftSetRequestResponse>> lookupRequests(
            @RequestParam(required = false, defaultValue = "") String phone,
            @RequestParam(required = false, defaultValue = "") String requestCode
    ) {
        return ResponseEntity.ok(giftSetRequestService.lookupRequests(phone, requestCode));
    }

    @PostMapping
    public ResponseEntity<GiftSetRequestResponse> createRequest(
            @Valid @RequestBody CreateGiftSetRequest request,
            Authentication authentication
    ) {
        String username = authentication != null ? authentication.getName() : null;
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(giftSetRequestService.createRequest(request, username));
    }

    @PostMapping("/{id}/customer-cancel")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<GiftSetRequestResponse> cancelRequestByCustomer(
            @PathVariable Long id,
            Authentication authentication
    ) {
        return ResponseEntity.ok(giftSetRequestService.cancelRequestByCustomer(id, authentication.getName()));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<GiftSetRequestResponse> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateGiftRequestStatusRequest request
    ) {
        return ResponseEntity.ok(giftSetRequestService.updateStatus(id, request));
    }
}
