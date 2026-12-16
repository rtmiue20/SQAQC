package com.lotusshop.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "gift_set_requests")
public class GiftSetRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "request_code", nullable = false, unique = true, length = 50)
    private String requestCode;

    @Column(name = "requester_name", nullable = false, length = 255)
    private String requesterName;

    @Column(name = "requester_phone", nullable = false, length = 30)
    private String requesterPhone;

    @Column(name = "organization_name", length = 255)
    private String organizationName;

    @Column(nullable = false, length = 255)
    private String occasion;

    @Column(nullable = false)
    private Integer quantity;

    @Column(name = "budget_per_set", nullable = false, precision = 15, scale = 2)
    private BigDecimal budgetPerSet;

    @Column(name = "estimated_total", nullable = false, precision = 15, scale = 2)
    private BigDecimal estimatedTotal;

    @Column(name = "custom_engraving", length = 500)
    private String customEngraving;

    @Column(name = "ambassador_code", length = 50)
    private String ambassadorCode;

    @Column(name = "estimated_commission", nullable = false, precision = 15, scale = 2)
    private BigDecimal estimatedCommission = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private GiftRequestStatus status = GiftRequestStatus.NEW;

    @Column(length = 1000)
    private String notes;

    @Column(name = "owner_username", length = 80)
    private String ownerUsername;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public GiftSetRequest() {
    }

    @PrePersist
    public void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        if (this.updatedAt == null) {
            this.updatedAt = now;
        }
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getRequestCode() {
        return requestCode;
    }

    public void setRequestCode(String requestCode) {
        this.requestCode = requestCode;
    }

    public String getRequesterName() {
        return requesterName;
    }

    public void setRequesterName(String requesterName) {
        this.requesterName = requesterName;
    }

    public String getRequesterPhone() {
        return requesterPhone;
    }

    public void setRequesterPhone(String requesterPhone) {
        this.requesterPhone = requesterPhone;
    }

    public String getOrganizationName() {
        return organizationName;
    }

    public void setOrganizationName(String organizationName) {
        this.organizationName = organizationName;
    }

    public String getOccasion() {
        return occasion;
    }

    public void setOccasion(String occasion) {
        this.occasion = occasion;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public void setQuantity(Integer quantity) {
        this.quantity = quantity;
    }

    public BigDecimal getBudgetPerSet() {
        return budgetPerSet;
    }

    public void setBudgetPerSet(BigDecimal budgetPerSet) {
        this.budgetPerSet = budgetPerSet;
    }

    public BigDecimal getEstimatedTotal() {
        return estimatedTotal;
    }

    public void setEstimatedTotal(BigDecimal estimatedTotal) {
        this.estimatedTotal = estimatedTotal;
    }

    public String getCustomEngraving() {
        return customEngraving;
    }

    public void setCustomEngraving(String customEngraving) {
        this.customEngraving = customEngraving;
    }

    public String getAmbassadorCode() {
        return ambassadorCode;
    }

    public void setAmbassadorCode(String ambassadorCode) {
        this.ambassadorCode = ambassadorCode;
    }

    public BigDecimal getEstimatedCommission() {
        return estimatedCommission;
    }

    public void setEstimatedCommission(BigDecimal estimatedCommission) {
        this.estimatedCommission = estimatedCommission;
    }

    public GiftRequestStatus getStatus() {
        return status;
    }

    public void setStatus(GiftRequestStatus status) {
        this.status = status;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public String getOwnerUsername() {
        return ownerUsername;
    }

    public void setOwnerUsername(String ownerUsername) {
        this.ownerUsername = ownerUsername;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
