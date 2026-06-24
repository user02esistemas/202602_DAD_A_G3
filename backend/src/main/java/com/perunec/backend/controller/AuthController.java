package com.perunec.backend.controller;

import org.springframework.web.bind.annotation.*;

import com.perunec.backend.dto.ClientRegisterRequestDto;
import com.perunec.backend.dto.LoginRequestDto;
import com.perunec.backend.dto.auth.AuthResponseDto;
import com.perunec.backend.service.AuthService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService service;

    public AuthController(
            AuthService service
    ) {
        this.service = service;
    }

    @PostMapping("/login")
    public AuthResponseDto login(
            @Valid
            @RequestBody
            LoginRequestDto dto
    ) {

        return service.login(dto);

    }

    @PostMapping("/register-client")
    public AuthResponseDto registerClient(
            @Valid
            @RequestBody
            ClientRegisterRequestDto dto
    ) {
        return service.registerClient(dto);
    }

    @PostMapping("/google")
    public AuthResponseDto googleLogin(
            @Valid
            @RequestBody
            com.perunec.backend.dto.GoogleLoginRequestDto dto
    ) {
        return service.loginWithGoogle(dto);
    }
}
