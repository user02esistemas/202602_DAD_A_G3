package com.perunec.backend.service;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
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
    private static final String LEGACY_GOOGLE_PASSWORD = "GooglePassword123";

    @Value("${google.oauth.client-id:1009219968501-b6dba7pcs9blg6lj5cnhk32tol2fn7el.apps.googleusercontent.com}")
    private String googleClientId;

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

        if (!validPassword || !Boolean.TRUE.equals(user.getActive())
                || LEGACY_GOOGLE_PASSWORD.equals(dto.getPassword())) {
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
        if (LEGACY_GOOGLE_PASSWORD.equals(dto.getPassword())) {
            throw new IllegalArgumentException("Elige otra contraseña.");
        }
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
        URI url = URI.create("https://oauth2.googleapis.com/tokeninfo?id_token="
                + URLEncoder.encode(dto.getIdToken(), StandardCharsets.UTF_8));
        org.springframework.web.client.RestTemplate restTemplate = new org.springframework.web.client.RestTemplate();
        try {
            java.util.Map<?, ?> payload = restTemplate.getForObject(url, java.util.Map.class);
            if (payload == null || !googleClientId.equals(payload.get("aud"))
                    || !("accounts.google.com".equals(payload.get("iss")) || "https://accounts.google.com".equals(payload.get("iss")))
                    || Long.parseLong(String.valueOf(payload.get("exp"))) <= java.time.Instant.now().getEpochSecond()
                    || !"true".equalsIgnoreCase(String.valueOf(payload.get("email_verified")))
                    || !(payload.get("sub") instanceof String subject) || subject.isBlank()
                    || !(payload.get("email") instanceof String verifiedEmail) || verifiedEmail.isBlank()) {
                throw new RuntimeException("Token de Google invalido");
            }
            String email = verifiedEmail.toLowerCase(java.util.Locale.ROOT);
            String firstName = (String) payload.get("given_name");
            String lastName = (String) payload.get("family_name");
            if (lastName == null) lastName = "Usuario Google";
            if (firstName == null) firstName = "Google";

            User user = userRepository.findByGoogleSubject(subject).orElse(null);
            if (user == null) {
                user = userRepository.findByEmail(email).orElse(null);
            }
            if (user != null) {
                if (!Boolean.TRUE.equals(user.getActive()) || !"CLIENTE".equals(user.getRole().getName())) {
                    throw new IllegalArgumentException("Cuenta de Google no autorizada para la tienda.");
                }
                if (!subject.equals(user.getGoogleSubject())) {
                    boolean googleOwnsEmail = email.endsWith("@gmail.com")
                            || (payload.get("hd") instanceof String domain && !domain.isBlank());
                    if (user.getGoogleSubject() != null || !googleOwnsEmail) {
                        throw new IllegalArgumentException("Usa el correo y la contraseña de tu cuenta.");
                    }
                    user.setGoogleSubject(subject);
                    userRepository.save(user);
                }
            } else {
                Role clientRole = roleRepository
                        .findByName("CLIENTE")
                        .orElseThrow(() -> new RuntimeException("El rol CLIENTE no existe"));

                user = new User();
                user.setFirstName(firstName);
                user.setLastName(lastName);
                user.setEmail(email);
                user.setGoogleSubject(subject);
                user.setPhone(null);
                user.setActive(true);
                user.setRole(clientRole);
                user.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
                user.setDni(null);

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

        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalArgumentException("No se pudo validar la cuenta de Google.");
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
