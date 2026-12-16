package com.lotusshop.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "ambassadors")
public class Ambassador {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(name = "segment", nullable = false, length = 120)
    private String segment;

    @Column(nullable = false, length = 30)
    private String phone;

    @Column(nullable = false, length = 150)
    private String email;

    @Column(length = 1000)
    private String bio;

    @Column(name = "avatar_url", length = 1000)
    private String avatarUrl;

    @Column(name = "commission_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal commissionRate;

    @Column(name = "partner_discount_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal partnerDiscountRate = new BigDecimal("5.00");

    @Column(name = "curated_product_indexes", length = 255)
    private String curatedProductIndexes;

    @Column(name = "curated_product_ids", length = 500)
    private String curatedProductIds;

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public Ambassador() {
    }

    public Ambassador(
            String code,
            String name,
            String segment,
            String phone,
            String email,
            String bio,
            String avatarUrl,
            BigDecimal commissionRate,
            BigDecimal partnerDiscountRate,
            String curatedProductIndexes,
            boolean active
    ) {
        this.code = code;
        this.name = name;
        this.segment = segment;
        this.phone = phone;
        this.email = email;
        this.bio = bio;
        this.avatarUrl = avatarUrl;
        this.commissionRate = commissionRate;
        this.partnerDiscountRate = partnerDiscountRate;
        this.curatedProductIndexes = curatedProductIndexes;
        this.active = active;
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

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getSegment() {
        return segment;
    }

    public void setSegment(String segment) {
        this.segment = segment;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    public BigDecimal getCommissionRate() {
        return commissionRate;
    }

    public void setCommissionRate(BigDecimal commissionRate) {
        this.commissionRate = commissionRate;
    }

    public BigDecimal getPartnerDiscountRate() {
        return partnerDiscountRate;
    }

    public void setPartnerDiscountRate(BigDecimal partnerDiscountRate) {
        this.partnerDiscountRate = partnerDiscountRate;
    }

    public String getCuratedProductIndexes() {
        return curatedProductIndexes;
    }

    public void setCuratedProductIndexes(String curatedProductIndexes) {
        this.curatedProductIndexes = curatedProductIndexes;
    }

    public String getCuratedProductIds() {
        return curatedProductIds;
    }

    public void setCuratedProductIds(String curatedProductIds) {
        this.curatedProductIds = curatedProductIds;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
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
