package com.perunec.backend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.perunec.backend.controller.ProductController;
import com.perunec.backend.dto.ProductResponseDto;
import com.perunec.backend.dto.PublicProductResponseDto;
import com.perunec.backend.service.ProductService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class PublicProductResponseDtoTest {

    @Mock
    private ProductService productService;

    @Test
    void publicCatalogPreservesClientFieldsAndOmitsCostPrice() throws Exception {
        ProductResponseDto internal = new ProductResponseDto(
                7L, "Laptop de prueba", "Descripción", "SKU-7", "FAB-7", "/img/7.png",
                new BigDecimal("1200.00"), new BigDecimal("800.00"), 4, 2,
                3L, "Computación", 5L, "Marca demo", 9L, "Proveedor privado",
                true, LocalDateTime.parse("2026-01-01T10:00:00"),
                LocalDateTime.parse("2026-01-02T10:00:00"), List.of("Oferta"),
                new BigDecimal("1300.00"), 8, true, new BigDecimal("0.00"), true,
                List.of(new ProductResponseDto.ProductImageDto(1L, "/img/7.png", true)));
        when(productService.findPublicCatalog(null))
                .thenReturn(List.of(PublicProductResponseDto.from(internal)));

        ProductController controller = new ProductController(productService);
        JsonNode json = new ObjectMapper().findAndRegisterModules()
                .valueToTree(controller.publicProducts(null).getFirst());

        assertEquals(7L, json.get("id").asLong());
        assertEquals(0, new BigDecimal("1200.00").compareTo(json.get("salePrice").decimalValue()));
        assertEquals(4, json.get("stock").asInt());
        assertEquals("Computación", json.get("categoryName").asText());
        assertEquals("Marca demo", json.get("brandName").asText());
        assertEquals("/img/7.png", json.get("images").get(0).get("imageUrl").asText());
        assertFalse(json.has("costPrice"));
        verify(productService).findPublicCatalog(null);
    }
}
