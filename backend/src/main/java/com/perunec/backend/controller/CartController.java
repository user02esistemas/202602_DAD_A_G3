package com.perunec.backend.controller;

import com.perunec.backend.dto.CartItemRequestDto;
import com.perunec.backend.dto.CartResponseDto;
import com.perunec.backend.service.CartService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/carrito")
public class CartController {

    private final CartService service;

    public CartController(CartService service) {
        this.service = service;
    }

    @GetMapping
    public CartResponseDto getCart(Authentication authentication) {
        return service.getCart(authentication.getName());
    }

    @PostMapping("/fusionar")
    public CartResponseDto merge(
            Authentication authentication,
            @RequestBody List<@Valid CartItemRequestDto> items
    ) {
        return service.merge(authentication.getName(), items);
    }

    @PutMapping("/items")
    public CartResponseDto updateItem(
            Authentication authentication,
            @Valid @RequestBody CartItemRequestDto dto
    ) {
        return service.updateItem(authentication.getName(), dto);
    }

    @DeleteMapping
    public void clear(Authentication authentication) {
        service.clear(authentication.getName());
    }
}
