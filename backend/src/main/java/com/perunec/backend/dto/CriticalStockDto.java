package com.perunec.backend.dto;

public class CriticalStockDto {
    private Long id;
    private String name;
    private Integer stock;
    private Integer minimumStock;

    public CriticalStockDto(Long id, String name, Integer stock, Integer minimumStock) {
        this.id = id;
        this.name = name;
        this.stock = stock;
        this.minimumStock = minimumStock;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Integer getStock() {
        return stock;
    }

    public void setStock(Integer stock) {
        this.stock = stock;
    }

    public Integer getMinimumStock() {
        return minimumStock;
    }

    public void setMinimumStock(Integer minimumStock) {
        this.minimumStock = minimumStock;
    }
}
