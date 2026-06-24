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

    public AuthResponseDto loginWithGoogle(com.perunec.backend.dto.GoogleLoginRequestDto dto) {
        String url = "https://oauth2.googleapis.com/tokeninfo?id_token=" + dto.getIdToken();
        org.springframework.web.client.RestTemplate restTemplate = new org.springframework.web.client.RestTemplate();
        try {
            java.util.Map<?, ?> payload = restTemplate.getForObject(url, java.util.Map.class);
            if (payload == null || payload.containsKey("error")) {
                throw new RuntimeException("Token de Google invalido");
            }
            String email = (String) payload.get("email");
            String firstName = (String) payload.get("given_name");
            String lastName = (String) payload.get("family_name");
            if (lastName == null) lastName = "Usuario Google";
            if (firstName == null) firstName = "Google";

            java.util.Optional<User> optionalUser = userRepository.findByEmail(email.toLowerCase());
            User user;
            if (optionalUser.isPresent()) {
                user = optionalUser.get();
            } else {
                Role clientRole = roleRepository
                        .findByName("CLIENTE")
                        .orElseThrow(() -> new RuntimeException("El rol CLIENTE no existe"));

                user = new User();
                user.setFirstName(firstName);
                user.setLastName(lastName);
                user.setEmail(email.toLowerCase());
                user.setPhone("999999999");
                user.setActive(true);
                user.setRole(clientRole);
                user.setPasswordHash(passwordEncoder.encode("GooglePassword123"));

                String sub = (String) payload.get("sub");
                String dni = sub.replaceAll("\\D", "");
                if (dni.length() > 8) {
                    dni = dni.substring(0, 8);
                } else {
                    dni = String.format("%08d", new java.util.Random().nextInt(100000000));
                }
                while (userRepository.existsByDni(dni)) {
                    dni = String.format("%08d", new java.util.Random().nextInt(100000000));
                }
                user.setDni(dni);

                user = userRepository.save(user);
            }

            String token = jwtService.generateToken(user.getEmail());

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

        } catch (Exception e) {
            throw new RuntimeException("Error al autenticar con Google: " + e.getMessage());
        }
    }

    private java.util.Optional<User> findByEmailOrDni(String identifier) {
        String value = identifier == null ? "" : identifier.trim();
        if (value.matches("\\d{8}")) {
            return userRepository.findByDni(value);
        }
        return userRepository.findByEmail(value.toLowerCase());
    }
}
