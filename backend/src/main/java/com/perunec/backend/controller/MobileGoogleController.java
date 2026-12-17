package com.perunec.backend.controller;

import com.perunec.backend.dto.GoogleLoginRequestDto;
import com.perunec.backend.dto.auth.AuthResponseDto;
import com.perunec.backend.repository.UserRepository;
import com.perunec.backend.service.AuthService;
import com.perunec.backend.service.JwtService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Supplier;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth/mobile")
public class MobileGoogleController {
    private static final String ID = "[A-Za-z0-9_-]{24}";
    private static final String VERIFIER = "[A-Za-z0-9_-]{43}";
    private static final Duration WINDOW = Duration.ofMinutes(3);
    private final SecureRandom random = new SecureRandom();
    private final Map<String, Pending> attempts = new HashMap<>();
    private final AuthService auth;
    private final UserRepository users;
    private final JwtService jwt;

    public MobileGoogleController(AuthService auth, UserRepository users, JwtService jwt) {
        this.auth = auth;
        this.users = users;
        this.jwt = jwt;
    }

    @PostMapping("/start")
    public synchronized ResponseEntity<Challenge> start() {
        attempts.values().removeIf(this::expired);
        if (attempts.size() >= 150) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS);
        String id = randomValue(18);
        String verifier = randomValue(32);
        attempts.put(id, new Pending(verifier, Instant.now().plus(WINDOW)));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Challenge(id, verifier));
    }

    @PostMapping("/google")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void google(@Valid @RequestBody GoogleApproval approval) {
        approve(approval.id(), () -> {
            var request = new GoogleLoginRequestDto();
            request.setIdToken(approval.idToken());
            return auth.loginWithGoogle(request);
        });
    }

    @PostMapping("/confirm")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirm(Authentication browser, @Valid @RequestBody Approval approval) {
        if (browser == null || !browser.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        approve(approval.id(), () -> {
            var user = users.findByEmail(browser.getName())
                    .filter(candidate -> Boolean.TRUE.equals(candidate.getActive())
                            && "CLIENTE".equals(candidate.getRole().getName()))
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN));
            return new AuthResponseDto(jwt.generateToken(user.getEmail()), user.getId(),
                    user.getFirstName(), user.getLastName(), user.getEmail(),
                    user.getRole().getName(), user.getPhone(), user.getDni());
        });
    }

    @PostMapping("/exchange")
    public synchronized ResponseEntity<AuthResponseDto> exchange(@Valid @RequestBody Exchange request) {
        Pending attempt = available(request.id());
        if (!MessageDigest.isEqual(Base64.getUrlDecoder().decode(attempt.verifier),
                Base64.getUrlDecoder().decode(request.verifier()))) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        if (attempt.approved == null) {
            return ResponseEntity.accepted().cacheControl(CacheControl.noStore()).build();
        }
        attempts.remove(request.id());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(attempt.approved);
    }

    private void approve(String id, Supplier<AuthResponseDto> resolve) {
        synchronized (this) {
            if (available(id).approved != null) throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        AuthResponseDto session = resolve.get();
        synchronized (this) {
            Pending attempt = available(id);
            if (attempt.approved != null) throw new ResponseStatusException(HttpStatus.CONFLICT);
            attempt.approved = session;
        }
    }

    private Pending available(String id) {
        Pending pending = attempts.get(id);
        if (pending == null || expired(pending)) {
            attempts.remove(id);
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "La solicitud de la app venció.");
        }
        return pending;
    }

    private boolean expired(Pending pending) {
        return !Instant.now().isBefore(pending.expires);
    }

    private String randomValue(int length) {
        byte[] bytes = new byte[length];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, String>> error(ResponseStatusException exception) {
        String message = exception.getReason() == null ? "La solicitud no está disponible." : exception.getReason();
        return ResponseEntity.status(exception.getStatusCode()).body(Map.of("message", message));
    }

    private static final class Pending {
        private final String verifier;
        private final Instant expires;
        private AuthResponseDto approved;
        private Pending(String verifier, Instant expires) {
            this.verifier = verifier;
            this.expires = expires;
        }
    }

    public record Challenge(String id, String verifier) {}
    public record Approval(@NotBlank @Pattern(regexp = ID) String id) {}
    public record GoogleApproval(@NotBlank @Pattern(regexp = ID) String id,
            @NotBlank @Size(max = 4096) String idToken) {}
    public record Exchange(@NotBlank @Pattern(regexp = ID) String id,
            @NotBlank @Pattern(regexp = VERIFIER) String verifier) {}
}
