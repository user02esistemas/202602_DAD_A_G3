package com.perunec.backend.controller;

import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

import com.perunec.backend.dto.UserCreateRequestDto;
import com.perunec.backend.dto.UserResponseDto;
import com.perunec.backend.dto.UserUpdateRequestDto;
import com.perunec.backend.service.UserService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService service;

    public UserController(
            UserService service
    ) {
        this.service = service;
    }

    @GetMapping
    public Page<UserResponseDto> getAll(
            @RequestParam(defaultValue = "0")
            int page
    ) {

        return service.findAll(page);

    }

    @PostMapping
    public UserResponseDto create(
            @Valid
            @RequestBody
            UserCreateRequestDto dto
    ) {

        return service.create(dto);

    }

    @PutMapping("/{id}")
    public UserResponseDto update(
            @PathVariable
            Long id,
            @Valid
            @RequestBody
            UserUpdateRequestDto dto
    ) {

        return service.update(id, dto);

    }

    @PatchMapping("/{id}/inactive")
    public UserResponseDto deactivate(
            @PathVariable
            Long id
    ) {

        return service.deactivate(id);

    }

    @PatchMapping("/{id}/active")
    public UserResponseDto activate(
            @PathVariable
            Long id
    ) {

        return service.activate(id);

    }

}