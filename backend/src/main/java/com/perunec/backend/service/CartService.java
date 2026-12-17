package com.perunec.backend.service;

import com.perunec.backend.dto.CartItemRequestDto;
import com.perunec.backend.dto.CartResponseDto;
import com.perunec.backend.dto.CartResponseItemDto;
import com.perunec.backend.entity.Cart;
import com.perunec.backend.entity.CartItem;
import com.perunec.backend.entity.Product;
import com.perunec.backend.entity.ProductImage;
import com.perunec.backend.entity.User;
import com.perunec.backend.repository.CartRepository;
import com.perunec.backend.repository.ProductImageRepository;
import com.perunec.backend.repository.ProductRepository;
import com.perunec.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class CartService {

    private final CartRepository cartRepository;
    private final ProductRepository productRepository;
    private final ProductImageRepository productImageRepository;
    private final UserRepository userRepository;

    public CartService(
            CartRepository cartRepository,
            ProductRepository productRepository,
            ProductImageRepository productImageRepository,
            UserRepository userRepository
    ) {
        this.cartRepository = cartRepository;
        this.productRepository = productRepository;
        this.productImageRepository = productImageRepository;
        this.userRepository = userRepository;
    }

    public CartResponseDto getCart(String email) {
        return toResponse(getOrCreateCart(email));
    }

    public CartResponseDto merge(String email, List<CartItemRequestDto> items) {
        Cart cart = getOrCreateCart(email);
        if (items != null) {
            for (CartItemRequestDto item : items) {
                setQuantity(cart, item.getProductId(), item.getQuantity(), true);
            }
        }
        return toResponse(cartRepository.save(cart));
    }

    public CartResponseDto updateItem(String email, CartItemRequestDto dto) {
        Cart cart = getOrCreateCart(email);
        setQuantity(cart, dto.getProductId(), dto.getQuantity(), false);
        return toResponse(cartRepository.save(cart));
    }

    public void clear(String email) {
        Cart cart = getOrCreateCart(email);
        cart.getItems().clear();
        cartRepository.save(cart);
    }

    private void setQuantity(Cart cart, Long productId, Integer quantity, boolean add) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new RuntimeException("Producto no encontrado"));

        CartItem item = cart.getItems()
                .stream()
                .filter(existing -> existing.getProduct().getId().equals(productId))
                .findFirst()
                .orElse(null);

        if (quantity <= 0) {
            if (item != null) {
                cart.getItems().remove(item);
            }
            return;
        }

        if (!Boolean.TRUE.equals(product.getActive())) {
            throw new RuntimeException("El producto no esta disponible");
        }

        int safeQuantity = Math.max(1, Math.min(quantity, product.getStock()));

        if (item == null) {
            item = new CartItem();
            item.setCart(cart);
            item.setProduct(product);
            item.setQuantity(safeQuantity);
            cart.getItems().add(item);
            return;
        }

        item.setQuantity(add ? Math.min(item.getQuantity() + safeQuantity, product.getStock()) : safeQuantity);
    }

    private Cart getOrCreateCart(String email) {
        return cartRepository.findByUserEmail(email)
                .orElseGet(() -> {
                    User user = userRepository.findByEmail(email)
                            .orElseThrow(() -> new RuntimeException("Usuario no encontrado"));
                    Cart cart = new Cart();
                    cart.setUser(user);
                    return cartRepository.save(cart);
                });
    }

    private CartResponseDto toResponse(Cart cart) {
        List<CartResponseItemDto> items = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        int totalItems = 0;

        for (CartItem item : cart.getItems()) {
            Product product = item.getProduct();
            BigDecimal unitPrice = product.getEffectiveSalePrice();
            BigDecimal amount = unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()));
            subtotal = subtotal.add(amount);
            totalItems += item.getQuantity();
            items.add(new CartResponseItemDto(
                    product.getId(),
                    product.getName(),
                    product.getBrand().getName(),
                    imageUrl(product.getId()),
                    unitPrice,
                    product.getStock(),
                    item.getQuantity(),
                    amount,
                    badges(product),
                    product.getFreeShipping() != null ? product.getFreeShipping() : false,
                    product.getShippingCost() != null ? product.getShippingCost() : BigDecimal.ZERO
            ));
        }

        return new CartResponseDto(items, subtotal, totalItems);
    }

    private String imageUrl(Long productId) {
        return productImageRepository.findByProductIdAndIsPrimaryTrue(productId)
                .map(ProductImage::getImageUrl)
                .orElse(null);
    }

    private List<String> badges(Product product) {
        List<String> badges = new ArrayList<>();
        if (product.getDiscountPercent() != null && product.getDiscountPercent() > 0) {
            badges.add("-" + product.getDiscountPercent() + "%");
        }
        if (Boolean.TRUE.equals(product.getFreeShipping())) {
            badges.add("Envio gratis");
        }
        if (product.getStock() <= product.getMinimumStock()) {
            badges.add("Stock limitado");
        }
        return badges;
    }
}
