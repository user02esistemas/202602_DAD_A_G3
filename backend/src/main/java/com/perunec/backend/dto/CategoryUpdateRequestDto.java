package com.perunec.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class CategoryUpdateRequestDto {

    @NotBlank(
            message = "El nombre de la categoria es obligatorio"
    )
    @Size(
            max = 100,
            message = "El nombre de la categoria no debe superar los 100 caracteres"
    )
    private String name;

    public CategoryUpdateRequestDto() {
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
