package com.perunec.backend.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.perunec.backend.dto.ClientRegisterRequestDto;
import com.perunec.backend.dto.LoginRequestDto;
import com.perunec.backend.dto.auth.AuthResponseDto;
import com.perunec.backend.entity.Role;
import com.perunec.backend.entity.User;
import com.perunec.backend.repository.RoleRepository;
import com.perunec.backend.repository.UserRepository;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;

    private final PasswordEncoder passwordEncoder;

    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public AuthResponseDto login(
            LoginRequestDto dto
    ) {

        User user =
                findByEmailOrDni(dto.getEmail())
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
                user.getRole().getName(),
                user.getPhone(),
                user.getDni()
        );
    }

    public AuthResponseDto registerClient(
            ClientRegisterRequestDto dto
    ) {
        if (userRepository.existsByEmail(dto.getEmail())) {
            throw new RuntimeException("El correo ya esta registrado");
        }
        if (userRepository.existsByDni(dto.getDni())) {
            throw new RuntimeException("El DNI ya esta registrado");
        }

        Role clientRole = roleRepository
                .findByName("CLIENTE")
                .orElseThrow(() -> new RuntimeException("El rol CLIENTE no existe"));

        User user = new User();
        user.setFirstName(dto.getFirstName().trim());
        user.setLastName(dto.getLastName().trim());
        user.setPhone(dto.getPhone().trim());
        user.setDni(dto.getDni().trim());
        user.setEmail(dto.getEmail().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(dto.getPassword()));
        user.setActive(true);
        user.setRole(clientRole);

        User savedUser = userRepository.save(user);
        String token = jwtService.generateToken(savedUser.getEmail());

        return new AuthResponseDto(
                token,
                savedUser.getId(),
                savedUser.getFirstName(),
                savedUser.getLastName(),
                savedUser.getEmail(),
                savedUser.getRole().getName(),
                savedUser.getPhone(),
                savedUser.getDni()
        );
    }

    private java.util.Optional<User> findByEmailOrDni(String identifier) {
        String value = identifier == null ? "" : identifier.trim();
        if (value.matches("\\d{8}")) {
            return userRepository.findByDni(value);
        }
        return userRepository.findByEmail(value.toLowerCase());
    }
}
