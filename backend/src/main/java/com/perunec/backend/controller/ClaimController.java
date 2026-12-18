package com.perunec.backend.controller;

import java.util.List;
import java.util.Map;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;
import com.perunec.backend.dto.ClaimRequestDto;
import com.perunec.backend.dto.ClaimResponseDto;
import com.perunec.backend.service.ClaimService;

@RestController
@RequestMapping("/api/claims")
public class ClaimController {

    private final ClaimService service;

    public ClaimController(ClaimService service) {
        this.service = service;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ClaimResponseDto createClaim(@Valid @RequestBody ClaimRequestDto dto) {
        return service.createClaim(dto);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'CAJERO')")
    public List<ClaimResponseDto> getAllClaims() {
        return service.findAllClaims();
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public ClaimResponseDto updateStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        String status = body.get("status");
        String resolution = body.get("resolution");
        String unitAction = body.get("unitAction");
        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException("El estado es obligatorio");
        }
        return service.updateClaimStatus(id, status.trim().toUpperCase(), resolution, unitAction);
    }
}
