package com.perunec.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public class DashboardResponseDto {
    private BigDecimal todaySalesAmount;
    private long todaySalesCount;
    private long totalProducts;
    private long totalUsers;
    private List<CriticalStockDto> criticalStock;
    private List<DailySalesDto> dailySales;

    public DashboardResponseDto() {
    }

    public DashboardResponseDto(BigDecimal todaySalesAmount, long todaySalesCount, long totalProducts, long totalUsers, List<CriticalStockDto> criticalStock, List<DailySalesDto> dailySales) {
        this.todaySalesAmount = todaySalesAmount;
        this.todaySalesCount = todaySalesCount;
        this.totalProducts = totalProducts;
        this.totalUsers = totalUsers;
        this.criticalStock = criticalStock;
        this.dailySales = dailySales;
    }

    public BigDecimal getTodaySalesAmount() {
        return todaySalesAmount;
    }

    public void setTodaySalesAmount(BigDecimal todaySalesAmount) {
        this.todaySalesAmount = todaySalesAmount;
    }

    public long getTodaySalesCount() {
        return todaySalesCount;
    }

    public void setTodaySalesCount(long todaySalesCount) {
        this.todaySalesCount = todaySalesCount;
    }

    public long getTotalProducts() {
        return totalProducts;
    }

    public void setTotalProducts(long totalProducts) {
        this.totalProducts = totalProducts;
    }

    public long getTotalUsers() {
        return totalUsers;
    }

    public void setTotalUsers(long totalUsers) {
        this.totalUsers = totalUsers;
    }

    public List<CriticalStockDto> getCriticalStock() {
        return criticalStock;
    }

    public void setCriticalStock(List<CriticalStockDto> criticalStock) {
        this.criticalStock = criticalStock;
    }

    public List<DailySalesDto> getDailySales() {
        return dailySales;
    }

    public void setDailySales(List<DailySalesDto> dailySales) {
        this.dailySales = dailySales;
    }
}
