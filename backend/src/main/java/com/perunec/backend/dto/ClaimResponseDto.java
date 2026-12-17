package com.perunec.backend.dto;

import java.time.LocalDateTime;

public class ClaimResponseDto {

    private Long id;
    private Long saleId;
    private String receiptCode;
    private String clientName;
    private String clientDocument;
    private String productSku;
    private String reason;
    private String status;
    private String resolution;
    private LocalDateTime createdAt;
    private Long productUnitId;
    private String serialNumber;
    private String unitStatus;
    private Long supplierOrderId;
    private String supplierName;
    private LocalDateTime supplierOrderDate;

    public ClaimResponseDto(
            Long id,
            Long saleId,
            String receiptCode,
            String clientName,
            String clientDocument,
            String productSku,
            String reason,
            String status,
            String resolution,
            LocalDateTime createdAt
    ) {
        this(id, saleId, receiptCode, clientName, clientDocument, productSku, reason, status, resolution, createdAt,
                null, null, null, null, null, null);
    }

    public ClaimResponseDto(
            Long id,
            Long saleId,
            String receiptCode,
            String clientName,
            String clientDocument,
            String productSku,
            String reason,
            String status,
            String resolution,
            LocalDateTime createdAt,
            Long productUnitId,
            String serialNumber,
            String unitStatus,
            Long supplierOrderId,
            String supplierName,
            LocalDateTime supplierOrderDate
    ) {
        this.id = id;
        this.saleId = saleId;
        this.receiptCode = receiptCode;
        this.clientName = clientName;
        this.clientDocument = clientDocument;
        this.productSku = productSku;
        this.reason = reason;
        this.status = status;
        this.resolution = resolution;
        this.createdAt = createdAt;
        this.productUnitId = productUnitId;
        this.serialNumber = serialNumber;
        this.unitStatus = unitStatus;
        this.supplierOrderId = supplierOrderId;
        this.supplierName = supplierName;
        this.supplierOrderDate = supplierOrderDate;
    }

    public Long getId() {
        return id;
    }

    public Long getSaleId() {
        return saleId;
    }

    public String getReceiptCode() {
        return receiptCode;
    }

    public String getClientName() {
        return clientName;
    }

    public String getClientDocument() {
        return clientDocument;
    }

    public String getProductSku() {
        return productSku;
    }

    public String getReason() {
        return reason;
    }

    public String getStatus() {
        return status;
    }

    public String getResolution() {
        return resolution;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public Long getProductUnitId() {
        return productUnitId;
    }

    public String getSerialNumber() {
        return serialNumber;
    }

    public String getUnitStatus() {
        return unitStatus;
    }

    public Long getSupplierOrderId() {
        return supplierOrderId;
    }

    public String getSupplierName() {
        return supplierName;
    }

    public LocalDateTime getSupplierOrderDate() {
        return supplierOrderDate;
    }
}
