package com.perunec.backend.service;

import com.perunec.backend.dto.ClaimRequestDto;
import com.perunec.backend.dto.ClaimResponseDto;
import com.perunec.backend.entity.User;
import com.perunec.backend.repository.SaleRepository;
import com.perunec.backend.repository.UserRepository;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.YearMonth;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class CustomerAccountService {
    private final UserRepository users;
    private final SaleRepository sales;
    private final ClaimService claims;
    private final JwtService jwt;

    public CustomerAccountService(UserRepository users, SaleRepository sales, ClaimService claims, JwtService jwt) {
        this.users = users;
        this.sales = sales;
        this.claims = claims;
        this.jwt = jwt;
    }

    @Transactional(readOnly = true)
    public Profile profile(String email) {
        return toProfile(customer(email), null);
    }

    public Profile update(String email, Update changes) {
        User user = customer(email);
        String nextEmail = changes.email().trim().toLowerCase(Locale.ROOT);
        String dni = clean(changes.dni());
        if (users.findByEmail(nextEmail).filter(other -> !other.getId().equals(user.getId())).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El correo ya está registrado.");
        }
        if (dni != null && users.findByDni(dni).filter(other -> !other.getId().equals(user.getId())).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El DNI ya está registrado.");
        }
        boolean emailChanged = !user.getEmail().equals(nextEmail);
        user.setEmail(nextEmail);
        user.setFirstName(changes.firstName().trim());
        user.setLastName(changes.lastName().trim());
        user.setPhone(clean(changes.phone()));
        user.setDni(dni);
        user.setSavedShippingCity(clean(changes.shippingCity()));
        user.setSavedShippingAddress(clean(changes.shippingAddress()));
        return toProfile(users.saveAndFlush(user), emailChanged ? jwt.generateToken(nextEmail) : null);
    }

    public Profile saveDemoCard(String email, Card card) {
        if (YearMonth.of(card.expiryYear(), card.expiryMonth()).isBefore(YearMonth.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La tarjeta de prueba ha vencido.");
        }
        User user = customer(email);
        user.setSavedDemoCard("manual-demo");
        user.setDemoCardHolder(card.holder().trim());
        user.setDemoCardLastFour(card.lastFour());
        user.setDemoCardExpiryMonth(card.expiryMonth());
        user.setDemoCardExpiryYear(card.expiryYear());
        return toProfile(user, null);
    }

    public Profile removeDemoCard(String email) {
        User user = customer(email);
        user.setSavedDemoCard(null);
        user.setDemoCardHolder(null);
        user.setDemoCardLastFour(null);
        user.setDemoCardExpiryMonth(null);
        user.setDemoCardExpiryYear(null);
        return toProfile(user, null);
    }

    @Transactional(readOnly = true)
    public List<ClaimResponseDto> claims(String email) {
        return claims.findCustomerClaims(customer(email).getEmail());
    }

    public ClaimResponseDto requestReturn(String email, Long saleId, String reason) {
        User user = customer(email);
        var sale = sales.findByIdAndUserId(saleId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pedido no encontrado."));
        if (sale.getShippingAddress() == null || !"ENTREGADO".equalsIgnoreCase(sale.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Solo puedes solicitar devoluciones de pedidos entregados.");
        }
        ClaimRequestDto request = new ClaimRequestDto();
        request.setSaleId(sale.getId());
        request.setReason(reason);
        try {
            return claims.createClaim(request);
        } catch (IllegalStateException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, e.getMessage(), e);
        }
    }

    private User customer(String email) {
        return users.findByEmail(email)
                .filter(user -> Boolean.TRUE.equals(user.getActive()) && "CLIENTE".equals(user.getRole().getName()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN));
    }

    private static String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static Profile toProfile(User user, String token) {
        Card card = user.getDemoCardLastFour() == null ? null : new Card(user.getDemoCardHolder(),
                user.getDemoCardLastFour(), user.getDemoCardExpiryMonth(), user.getDemoCardExpiryYear());
        return new Profile(user.getId(), user.getFirstName(), user.getLastName(), user.getEmail(),
                user.getPhone(), user.getDni(), user.getSavedShippingCity(), user.getSavedShippingAddress(), card, token);
    }

    public record Profile(Long id, String firstName, String lastName, String email, String phone,
            String dni, String shippingCity, String shippingAddress, Card card, String token) {}

    public record Card(@NotBlank @Size(max = 80) String holder, @NotBlank @Pattern(regexp = "[0-9]{4}") String lastFour,
            @jakarta.validation.constraints.Min(1) @jakarta.validation.constraints.Max(12) int expiryMonth,
            @jakarta.validation.constraints.Min(2026) @jakarta.validation.constraints.Max(2099) int expiryYear) {}

    public record Update(@NotBlank @Size(max = 80) String firstName, @NotBlank @Size(max = 80) String lastName,
            @NotBlank @Email @Size(max = 120) String email, @Pattern(regexp = "[0-9]{0,9}") String phone,
            @Pattern(regexp = "([0-9]{8})?") String dni, @Size(max = 80) String shippingCity,
            @Size(max = 250) String shippingAddress) {}
}
