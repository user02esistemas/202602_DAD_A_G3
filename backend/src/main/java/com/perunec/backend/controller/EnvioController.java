package com.perunec.backend.controller;

import com.perunec.backend.dto.EnvioCreateRequestDto;
import com.perunec.backend.dto.EnvioResponseDto;
import com.perunec.backend.dto.UserResponseDto;
import com.perunec.backend.service.EnvioService;
import com.perunec.backend.service.UserService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/envios")
public class EnvioController {

    private final EnvioService service;
    private final UserService userService;

    public EnvioController(EnvioService service, UserService userService) {
        this.service = service;
        this.userService = userService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'ALMACENERO')")
    public EnvioResponseDto create(@Valid @RequestBody EnvioCreateRequestDto dto) {
        return service.create(dto);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'ALMACENERO')")
    public List<EnvioResponseDto> getAll() {
        return service.getAll();
    }

    @GetMapping("/repartidor")
    public List<EnvioResponseDto> getMyEnvios(Authentication authentication) {
        return service.getByRepartidor(authentication.getName());
    }

    @PatchMapping("/{id}/estado")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'REPARTIDOR')")
    public EnvioResponseDto updateEstado(
            @PathVariable Long id,
            @RequestParam String estado
    ) {
        return service.updateEstado(id, estado);
    }

    @PutMapping("/{id}/repartidor")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'ALMACENERO')")
    public EnvioResponseDto updateRepartidor(
            @PathVariable Long id,
            @RequestParam Long repartidorId
    ) {
        return service.updateRepartidor(id, repartidorId);
    }

    @PutMapping(value = "/{id}/entregar", consumes = {"multipart/form-data"})
    @PreAuthorize("hasRole('REPARTIDOR')")
    public EnvioResponseDto entregar(
            @PathVariable Long id,
            @RequestParam("receivedBy") String receivedBy,
            @RequestParam(value = "foto", required = false) org.springframework.web.multipart.MultipartFile foto
    ) {
        return service.entregar(id, receivedBy, foto);
    }

    @PutMapping("/{id}/verificar-exito")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'ALMACENERO')")
    public EnvioResponseDto verificarExito(@PathVariable Long id) {
        return service.verificarEntregaExito(id);
    }

    @PutMapping("/{id}/infraccion")
    @PreAuthorize("hasRole('REPARTIDOR')")
    public EnvioResponseDto registrarInfraccion(
            @PathVariable Long id,
            @RequestParam("motivo") String motivo
    ) {
        return service.registrarInfraccion(id, motivo);
    }

    @GetMapping("/repartidores")
    @PreAuthorize("hasAnyRole('ADMINISTRADOR', 'ALMACENERO')")
    public List<UserResponseDto> getRepartidores() {
        return userService.findByRoleName("REPARTIDOR");
    }
}
