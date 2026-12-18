package com.perunec.backend.controller;

import java.util.List;

import org.springframework.web.bind.annotation.*;
import org.springframework.security.access.prepost.PreAuthorize;

import com.perunec.backend.entity.Role;
import com.perunec.backend.repository.RoleRepository;

@RestController
@RequestMapping("/api/roles")
@PreAuthorize("hasRole('ADMINISTRADOR')")
public class RoleController {

    private final RoleRepository repository;

    public RoleController(
            RoleRepository repository
    ) {
        this.repository =
                repository;
    }

    @GetMapping
    public List<Role> list() {
        return repository.findAll();
    }

    @PostMapping
    public Role create(
            @RequestBody
            Role role
    ) {
        return repository.save(
                role
        );
    }

}
