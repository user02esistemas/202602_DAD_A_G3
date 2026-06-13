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

    public SaleResponseDto(
            Long id,
            BigDecimal totalAmount,
            String paymentMethod,
            LocalDateTime saleDate,
            List<SaleItemResponseDto> items
    ) {
        this.id = id;
        this.totalAmount = totalAmount;
        this.paymentMethod = paymentMethod;
        this.saleDate = saleDate;
        this.items = items;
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
}
