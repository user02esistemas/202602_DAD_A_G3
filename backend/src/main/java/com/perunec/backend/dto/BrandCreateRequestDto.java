package com.perunec.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class BrandCreateRequestDto {

    @NotBlank(
            message = "El nombre de la marca es obligatorio"
    )
    @Size(
            max = 100,
            message = "El nombre de la marca no debe superar los 100 caracteres"
    )
    private String name;

    public BrandCreateRequestDto() {
    }

    public String getName() {
        return name;
    }

    public void setName(
            String name
    ) {
        this.name = name;
    }
}
