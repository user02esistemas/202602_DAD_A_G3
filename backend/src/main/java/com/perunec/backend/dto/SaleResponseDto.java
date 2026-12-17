package com.perunec.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class SaleResponseDto {

    private Long id;
    private BigDecimal totalAmount;
    private String paymentMethod;
    private LocalDateTime saleDate;
    private List<SaleItemResponseDto> items;
    private String clientDocumentType;
    private String clientDocument;
    private String clientName;
    private String clientEmail;
    private String documentType;
    private String receiptCode;
    private BigDecimal shippingCost = BigDecimal.ZERO;

    public SaleResponseDto(
            Long id,
            BigDecimal totalAmount,
            String paymentMethod,
            LocalDateTime saleDate,
            List<SaleItemResponseDto> items,
            String clientDocumentType,
            String clientDocument,
            String clientName,
            String clientEmail,
            String documentType,
            String receiptCode
    ) {
        this.id = id;
        this.totalAmount = totalAmount;
        this.paymentMethod = paymentMethod;
        this.saleDate = saleDate;
        this.items = items;
        this.clientDocumentType = clientDocumentType;
        this.clientDocument = clientDocument;
        this.clientName = clientName;
        this.clientEmail = clientEmail;
        this.documentType = documentType;
        this.receiptCode = receiptCode;
    }

    public Long getId() {
        return id;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public LocalDateTime getSaleDate() {
        return saleDate;
    }

    public List<SaleItemResponseDto> getItems() {
        return items;
    }

    public String getClientDocumentType() {
        return clientDocumentType;
    }

    public String getClientDocument() {
        return clientDocument;
    }

    public String getClientName() {
        return clientName;
    }

    public String getClientEmail() {
        return clientEmail;
    }

    public String getDocumentType() {
        return documentType;
    }

    public String getReceiptCode() {
        return receiptCode;
    }

    public BigDecimal getShippingCost() {
        return shippingCost;
    }

    public void setShippingCost(BigDecimal shippingCost) {
        this.shippingCost = shippingCost != null ? shippingCost : BigDecimal.ZERO;
    }
}
