package com.perunec.backend.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.perunec.backend.dto.LoginRequestDto;
import com.perunec.backend.dto.auth.AuthResponseDto;
import com.perunec.backend.entity.User;
import com.perunec.backend.repository.UserRepository;

@Service
public class AuthService {

    private final UserRepository userRepository;

    private final PasswordEncoder passwordEncoder;

    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public AuthResponseDto login(
            LoginRequestDto dto
    ) {

        User user =
                userRepository
                        .findByEmail(
                                dto.getEmail()
                        )
                        .orElseThrow(
                                () -> new RuntimeException(
                                        "Credenciales incorrectas"
                                )
                        );

        boolean validPassword =
                passwordEncoder.matches(
                        dto.getPassword(),
                        user.getPasswordHash()
                );

        if (!validPassword) {
            throw new RuntimeException(
                    "Credenciales incorrectas"
            );
        }

        String token =
                jwtService.generateToken(
                        user.getEmail()
                );

        return new AuthResponseDto(
                token,
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getEmail(),
                user.getRole().getName()
        );
    }
}