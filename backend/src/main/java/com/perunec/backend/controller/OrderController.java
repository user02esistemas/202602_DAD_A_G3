package com.perunec.backend.controller;

import com.perunec.backend.dto.CheckoutRequestDto;
import com.perunec.backend.dto.OrderResponseDto;
import com.perunec.backend.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/pedidos")
public class OrderController {

    private final OrderService service;

    public OrderController(OrderService service) {
        this.service = service;
    }

    @PostMapping("/checkout")
    public OrderResponseDto checkout(
            Authentication authentication,
            @Valid @RequestBody CheckoutRequestDto dto
    ) {
        return service.checkout(authentication.getName(), dto);
    }

    @GetMapping
    public List<OrderResponseDto> myOrders(Authentication authentication) {
        return service.myOrders(authentication.getName());
    }

    @GetMapping("/todos")
    public List<OrderResponseDto> getAllOrders() {
        return service.getAllOrders();
    }

    @PatchMapping("/{id}/estado")
    public OrderResponseDto updateStatus(
            @PathVariable Long id,
            @RequestParam String status
    ) {
        return service.updateStatus(id, status);
    }
}
