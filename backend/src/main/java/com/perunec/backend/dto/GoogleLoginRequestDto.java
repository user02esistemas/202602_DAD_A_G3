package com.perunec.backend.dto;

import jakarta.validation.constraints.NotBlank;

public class GoogleLoginRequestDto {

    @NotBlank
    private String idToken;

    public String getIdToken() {
        return idToken;
    }

    public void setIdToken(String idToken) {
        this.idToken = idToken;
    }
}
