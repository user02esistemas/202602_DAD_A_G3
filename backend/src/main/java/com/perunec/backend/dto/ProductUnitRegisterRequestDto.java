package com.perunec.backend.dto;

import java.util.List;

import jakarta.validation.constraints.NotEmpty;

public class ProductUnitRegisterRequestDto {

    @NotEmpty(message = "Ingresa al menos un número de serie")
    private List<String> serialNumbers;

    private String notes;

    private boolean increaseStock = false;

    public List<String> getSerialNumbers() {
        return serialNumbers;
    }

    public void setSerialNumbers(List<String> serialNumbers) {
        this.serialNumbers = serialNumbers;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public boolean isIncreaseStock() {
        return increaseStock;
    }

    public void setIncreaseStock(boolean increaseStock) {
        this.increaseStock = increaseStock;
    }
}
