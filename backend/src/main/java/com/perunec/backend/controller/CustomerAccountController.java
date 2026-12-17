package com.perunec.backend.controller;

import com.perunec.backend.dto.ClaimResponseDto;
import com.perunec.backend.service.CustomerAccountService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/mi-cuenta")
public class CustomerAccountController {
    private final CustomerAccountService accounts;

    public CustomerAccountController(CustomerAccountService accounts) {
        this.accounts = accounts;
    }

    @GetMapping
    public CustomerAccountService.Profile profile(Authentication auth) {
        return accounts.profile(auth.getName());
    }

    @PutMapping
    public CustomerAccountService.Profile update(Authentication auth,
            @Valid @RequestBody CustomerAccountService.Update changes) {
        return accounts.update(auth.getName(), changes);
    }

    @PutMapping("/tarjeta-demo")
    public CustomerAccountService.Profile saveDemoCard(Authentication auth,
            @Valid @RequestBody CustomerAccountService.Card request) {
        return accounts.saveDemoCard(auth.getName(), request);
    }

    @DeleteMapping("/tarjeta-demo")
    public CustomerAccountService.Profile removeDemoCard(Authentication auth) {
        return accounts.removeDemoCard(auth.getName());
    }

    @GetMapping("/devoluciones")
    public List<ClaimResponseDto> claims(Authentication auth) {
        return accounts.claims(auth.getName());
    }

    @PostMapping("/pedidos/{id}/devolucion")
    @ResponseStatus(HttpStatus.CREATED)
    public ClaimResponseDto requestReturn(Authentication auth, @PathVariable Long id,
            @Valid @RequestBody ReturnRequest request) {
        return accounts.requestReturn(auth.getName(), id, request.reason());
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> accountError(ResponseStatusException error) {
        String message = error.getReason() == null ? "Acceso no disponible." : error.getReason();
        return ResponseEntity.status(error.getStatusCode()).body(Map.of("message", message));
    }

    public record ReturnRequest(@NotBlank @Size(max = 500) String reason) {}
}
