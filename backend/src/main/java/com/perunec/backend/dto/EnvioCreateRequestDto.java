package com.perunec.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class EnvioCreateRequestDto {

    @NotNull(message = "El ID de la venta es obligatorio")
    private Long saleId;

    @NotNull(message = "El ID del repartidor es obligatorio")
    private Long repartidorId;

    @NotBlank(message = "La dirección de destino es obligatoria")
    private String destino;

    public EnvioCreateRequestDto() {
    }

    public Long getSaleId() {
        return saleId;
    }

    public void setSaleId(Long saleId) {
        this.saleId = saleId;
    }

    public Long getRepartidorId() {
        return repartidorId;
    }

    public void setRepartidorId(Long repartidorId) {
        this.repartidorId = repartidorId;
    }

    public String getDestino() {
        return destino;
    }

    public void setDestino(String destino) {
        this.destino = destino;
    }
}
