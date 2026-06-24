package com.perunec.backend.dto;

import java.time.LocalDateTime;

public class SupplierResponseDto {

    private Long id;

    private String businessName;

    private String taxId;

    private String contactName;

    private String phone;

    private String email;

    private String address;

    private Boolean active;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    private java.util.List<Long> categoryIds;

    public SupplierResponseDto(
            Long id,
            String businessName,
            String taxId,
            String contactName,
            String phone,
            String email,
            String address,
            Boolean active,
            LocalDateTime createdAt,
            LocalDateTime updatedAt,
            java.util.List<Long> categoryIds
    ) {
        this.id = id;
        this.businessName = businessName;
        this.taxId = taxId;
        this.contactName = contactName;
        this.phone = phone;
        this.email = email;
        this.address = address;
        this.active = active;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.categoryIds = categoryIds;
    }

    public Long getId() {
        return id;
    }

    public String getBusinessName() {
        return businessName;
    }

    public String getTaxId() {
        return taxId;
    }

    public String getContactName() {
        return contactName;
    }

    public String getPhone() {
        return phone;
    }

    public String getEmail() {
        return email;
    }

    public String getAddress() {
        return address;
    }

    public Boolean getActive() {
        return active;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public java.util.List<Long> getCategoryIds() {
        return categoryIds;
    }
}
