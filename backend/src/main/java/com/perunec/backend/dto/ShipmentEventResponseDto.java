package com.perunec.backend.dto;

import java.time.LocalDateTime;

public class ShipmentEventResponseDto {

    private String status;
    private String message;
    private LocalDateTime createdAt;

    public ShipmentEventResponseDto(String status, String message, LocalDateTime createdAt) {
        this.status = status;
        this.message = message;
        this.createdAt = createdAt;
    }

    public String getStatus() {
        return status;
    }

    public String getMessage() {
        return message;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
