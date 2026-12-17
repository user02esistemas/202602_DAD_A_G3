package com.perunec.backend.dto;

import java.time.LocalDateTime;

public record ProductUnitResponseDto(
        Long id,
        Long productId,
        String productName,
        String productSku,
        String serialNumber,
        String status,
        String notes,
        LocalDateTime createdAt,
        LocalDateTime soldAt,
        Long supplierOrderId,
        String supplierName,
        LocalDateTime supplierOrderDate,
        Long saleId,
        String receiptCode,
        String clientName,
        String clientDocument,
        LocalDateTime saleDate
) {}
