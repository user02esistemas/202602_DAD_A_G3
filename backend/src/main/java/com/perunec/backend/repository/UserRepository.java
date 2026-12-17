package com.perunec.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.perunec.backend.entity.User;

public interface UserRepository
        extends JpaRepository<User, Long> {

    Optional<User> findByGoogleSubject(String googleSubject);

    Optional<User> findByEmail(
            String email
    );

    Optional<User> findByDni(
            String dni
    );

    boolean existsByEmail(
            String email
    );

    boolean existsByDni(
            String dni
    );

    java.util.List<User> findByRoleNameAndActiveTrue(
            String roleName
    );

}

