package com.perunec.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.perunec.backend.entity.Role;

public interface RoleRepository
        extends JpaRepository<Role, Long> {

    Optional<Role> findByName(
            String name
    );

}