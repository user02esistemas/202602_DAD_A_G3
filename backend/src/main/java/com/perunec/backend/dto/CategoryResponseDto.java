package com.perunec.backend.dto;

import java.time.LocalDateTime;

public class CategoryResponseDto {

    private Long id;

    private String name;

    private Boolean active;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
    private java.util.List<Long> brandIds;
    private String imageUrl;

    public CategoryResponseDto(
            Long id,
            String name,
            Boolean active,
            LocalDateTime createdAt,
            LocalDateTime updatedAt,
            java.util.List<Long> brandIds,
            String imageUrl
    ) {
        this.id = id;
        this.name = name;
        this.active = active;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.brandIds = brandIds;
        this.imageUrl = imageUrl;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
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

    public java.util.List<Long> getBrandIds() {
        return brandIds;
    }

    public void setBrandIds(java.util.List<Long> brandIds) {
        this.brandIds = brandIds;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }
}
