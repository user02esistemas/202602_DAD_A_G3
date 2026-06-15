package com.perunec.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public class CartResponseDto {

    private List<CartResponseItemDto> items;
    private BigDecimal subtotal;
    private Integer totalItems;

    public CartResponseDto(List<CartResponseItemDto> items, BigDecimal subtotal, Integer totalItems) {
        this.items = items;
        this.subtotal = subtotal;
        this.totalItems = totalItems;
    }

    public List<CartResponseItemDto> getItems() {
        return items;
    }

    public BigDecimal getSubtotal() {
        return subtotal;
    }

    public Integer getTotalItems() {
        return totalItems;
    }
}
