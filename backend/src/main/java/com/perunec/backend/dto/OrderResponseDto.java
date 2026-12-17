package com.perunec.backend.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class OrderResponseDto {

    private Long id;
    private String receiptCode;
    private BigDecimal totalAmount;
    private String paymentMethod;
    private String status;
    private String shippingCity;
    private String shippingAddress;
    private Double shippingLatitude;
    private Double shippingLongitude;
    private String demoCardId;
    private String demoCardLastFour;
    private String documentType;

    public String getDemoCardLastFour() { return demoCardLastFour; }
    public void setDemoCardLastFour(String value) { demoCardLastFour = value; }
    public String getDocumentType() { return documentType; }
    public void setDocumentType(String value) { documentType = value; }

    public Double getShippingLatitude() { return shippingLatitude; }
    public void setShippingLatitude(Double value) { shippingLatitude = value; }
    public Double getShippingLongitude() { return shippingLongitude; }
    public void setShippingLongitude(Double value) { shippingLongitude = value; }
    public String getDemoCardId() { return demoCardId; }
    public void setDemoCardId(String value) { demoCardId = value; }


    private BigDecimal shippingCost;
    private LocalDateTime saleDate;
    private LocalDateTime estimatedDelivery;
    private List<SaleItemResponseDto> items;
    private List<ShipmentEventResponseDto> events;
    
    // Client details
    private String clientName;
    private String clientDocument;
    private String clientEmail;
    private String clientPhone;

    public OrderResponseDto(
            Long id,
            String receiptCode,
            BigDecimal totalAmount,
            String paymentMethod,
            String status,
            String shippingCity,
            String shippingAddress,
            BigDecimal shippingCost,
            LocalDateTime saleDate,
            LocalDateTime estimatedDelivery,
            List<SaleItemResponseDto> items,
            List<ShipmentEventResponseDto> events,
            String clientName,
            String clientDocument,
            String clientEmail,
            String clientPhone
    ) {
        this.id = id;
        this.receiptCode = receiptCode;
        this.totalAmount = totalAmount;
        this.paymentMethod = paymentMethod;
        this.status = status;
        this.shippingCity = shippingCity;
        this.shippingAddress = shippingAddress;
        this.shippingCost = shippingCost;
        this.saleDate = saleDate;
        this.estimatedDelivery = estimatedDelivery;
        this.items = items;
        this.events = events;
        this.clientName = clientName;
        this.clientDocument = clientDocument;
        this.clientEmail = clientEmail;
        this.clientPhone = clientPhone;
    }

    public Long getId() {
        return id;
    }

    public String getReceiptCode() {
        return receiptCode;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public String getStatus() {
        return status;
    }

    public String getShippingCity() {
        return shippingCity;
    }

    public String getShippingAddress() {
        return shippingAddress;
    }

    public BigDecimal getShippingCost() {
        return shippingCost;
    }

    public LocalDateTime getSaleDate() {
        return saleDate;
    }

    public LocalDateTime getEstimatedDelivery() {
        return estimatedDelivery;
    }

    public List<SaleItemResponseDto> getItems() {
        return items;
    }

    public List<ShipmentEventResponseDto> getEvents() {
        return events;
    }

    public String getClientName() {
        return clientName;
    }

    public String getClientDocument() {
        return clientDocument;
    }

    public String getClientEmail() {
        return clientEmail;
    }

    public String getClientPhone() {
        return clientPhone;
    }
}
