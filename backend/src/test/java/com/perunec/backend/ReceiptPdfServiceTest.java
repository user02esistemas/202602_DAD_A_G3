package com.perunec.backend;

import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.annotation.Transactional;

import com.perunec.backend.dto.OrderResponseDto;
import com.perunec.backend.dto.SaleItemResponseDto;
import com.perunec.backend.dto.SaleResponseDto;
import com.perunec.backend.entity.Role;
import com.perunec.backend.entity.Sale;
import com.perunec.backend.entity.User;
import com.perunec.backend.repository.RoleRepository;
import com.perunec.backend.repository.SaleRepository;
import com.perunec.backend.repository.UserRepository;
import com.perunec.backend.service.OrderService;
import com.perunec.backend.service.ReceiptPdfService;
import com.perunec.backend.service.SaleService;

@SpringBootTest
@Transactional
class ReceiptPdfServiceTest {

    @Autowired
    private ReceiptPdfService receiptPdfService;

    @Autowired
    private OrderService orderService;

    @Autowired
    private SaleService saleService;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SaleRepository saleRepository;

    @Test
    void generatesValidPdfReceiptWithSerialAndVerificationCode() {
        SaleItemResponseDto item = new SaleItemResponseDto(
                1L,
                "Laptop Gamer 24 GB RAM",
                1,
                new BigDecimal("2400.00"),
                new BigDecimal("2400.00"),
                "0973744347284",
                "MSI",
                null,
                null,
                true,
                List.of("SN-LAPTOP-TEST-01")
        );
        OrderResponseDto order = new OrderResponseDto(
                18L,
                "PN-A40B2F95",
                new BigDecimal("2410.00"),
                "tarjeta",
                "EN_CAMINO",
                "Chiclayo",
                "Pedro Ruiz #1400",
                new BigDecimal("10.00"),
                LocalDateTime.of(2026, 12, 14, 23, 24),
                LocalDateTime.of(2026, 12, 18, 23, 24),
                List.of(item),
                List.of(),
                "Johao Cliente",
                "74357101",
                "cliente@perunec.pe",
                "999888777"
        );
        order.setDocumentType("BOLETA");
        order.setDemoCardLastFour("6156");

        byte[] pdf = receiptPdfService.renderOrderReceiptPdf(order);
        String ascii = new String(pdf, StandardCharsets.ISO_8859_1);

        assertTrue(ascii.startsWith("%PDF-1.4\n"));
        assertTrue(ascii.contains("B001-00000018"));
        assertTrue(ascii.contains("PN-A40B2F95"));
        assertTrue(ascii.contains("SN-LAPTOP-TEST-01"));
        assertTrue(ascii.contains("xref\n"));
        assertTrue(ascii.trim().endsWith("%%EOF"));

        SaleItemResponseDto pendingItem = new SaleItemResponseDto(
                2L, "Mouse Gamer", 1, new BigDecimal("160.00"), new BigDecimal("160.00"),
                "1863107939630", "Logitech", null, null, true, List.of()
        );
        OrderResponseDto pendingOrder = new OrderResponseDto(
                19L, "PN-TESTREC", new BigDecimal("170.00"), "yape", "RECIBIDO",
                "Chiclayo", "Pedro Ruiz #1400", new BigDecimal("10.00"),
                LocalDateTime.of(2026, 12, 16, 14, 0),
                LocalDateTime.of(2026, 12, 20, 14, 0),
                List.of(pendingItem), List.of(), "Johao Cliente", "74357101", "cliente@perunec.pe", "999888777"
        );
        String pendingPdf = new String(receiptPdfService.renderOrderReceiptPdf(pendingOrder), StandardCharsets.ISO_8859_1);
        assertTrue(pendingPdf.contains("Pendiente de asignacion en almacen"));
    }

    @Test
    void enforcesOwnershipAndResolvesOnlineReceiptLookup() {
        String tag = String.valueOf(System.nanoTime());
        Role role = roleRepository.findAll().get(0);

        User owner = new User();
        owner.setFirstName("Johao");
        owner.setLastName("Cliente");
        owner.setEmail("owner-" + tag + "@perunec.pe");
        owner.setPasswordHash("hash");
        owner.setActive(true);
        owner.setRole(role);
        owner = userRepository.save(owner);

        Sale sale = new Sale();
        sale.setUser(owner);
        sale.setTotalAmount(new BigDecimal("2410.00"));
        sale.setPaymentMethod("yape");
        sale.setSaleDate(LocalDateTime.now());
        sale.setStatus("RECIBIDO");
        sale.setShippingCity("Chiclayo");
        sale.setShippingAddress("Pedro Ruiz #1400");
        sale.setReceiptCode("PN-TST-" + tag.substring(Math.max(0, tag.length() - 6)));
        sale = saleRepository.save(sale);

        OrderResponseDto owned = orderService.findOwnedOrder(sale.getId(), owner.getEmail());
        assertEquals(sale.getReceiptCode(), owned.getReceiptCode());
        byte[] pdf = receiptPdfService.renderOrderReceiptPdf(owned);
        assertTrue(new String(pdf, StandardCharsets.ISO_8859_1).startsWith("%PDF-1.4\n"));

        Long saleId = sale.getId();
        assertThrows(AccessDeniedException.class,
                () -> orderService.findOwnedOrder(saleId, "intruso@correo.com"));

        SaleResponseDto byCode = saleService.findByReceiptCode(sale.getReceiptCode().toLowerCase());
        assertEquals("Johao Cliente", byCode.getClientName());
    }
}
