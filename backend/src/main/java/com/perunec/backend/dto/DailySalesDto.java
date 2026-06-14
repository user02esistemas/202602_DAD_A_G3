package com.perunec.backend.dto;

import java.math.BigDecimal;

public class DailySalesDto {
    private String date;
    private BigDecimal amount;
    private long count;

    public DailySalesDto(String date, BigDecimal amount, long count) {
        this.date = date;
        this.amount = amount;
        this.count = count;
    }

    public String getDate() {
        return date;
    }

    public void setDate(String date) {
        this.date = date;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public long getCount() {
        return count;
    }

    public void setCount(long count) {
        this.count = count;
    }
}
