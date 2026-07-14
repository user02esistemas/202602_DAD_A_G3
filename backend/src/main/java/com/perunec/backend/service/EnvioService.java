package com.perunec.backend.service;

import com.perunec.backend.dto.EnvioCreateRequestDto;
import com.perunec.backend.dto.EnvioResponseDto;
import com.perunec.backend.entity.Envio;
import com.perunec.backend.entity.Sale;
import com.perunec.backend.entity.User;
import com.perunec.backend.repository.EnvioRepository;
import com.perunec.backend.repository.SaleRepository;
import com.perunec.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
@Transactional
public class EnvioService {

    private final EnvioRepository envioRepository;
    private final SaleRepository saleRepository;
    private final UserRepository userRepository;
    private final OrderService orderService;
    private final FileStorageService fileStorageService;
    private final EmailService emailService;

    public EnvioService(
            EnvioRepository envioRepository,
            SaleRepository saleRepository,
            UserRepository userRepository,
            OrderService orderService,
            FileStorageService fileStorageService,
            EmailService emailService
    ) {
        this.envioRepository = envioRepository;
        this.saleRepository = saleRepository;
        this.userRepository = userRepository;
        this.orderService = orderService;
        this.fileStorageService = fileStorageService;
        this.emailService = emailService;
    }

    public EnvioResponseDto create(EnvioCreateRequestDto dto) {
        Sale sale = saleRepository.findById(dto.getSaleId())
                .orElseThrow(() -> new RuntimeException("Pedido no encontrado"));

        if (envioRepository.findBySaleId(dto.getSaleId()).isPresent()) {
            throw new RuntimeException("Ya existe una orden de despacho para este pedido");
        }

        User repartidor = userRepository.findById(dto.getRepartidorId())
                .orElseThrow(() -> new RuntimeException("Repartidor no encontrado"));

        if (repartidor.getRole() == null || !repartidor.getRole().getName().equalsIgnoreCase("REPARTIDOR")) {
            throw new RuntimeException("El usuario seleccionado no tiene el rol de repartidor");
        }

        Envio envio = new Envio();
        envio.setSale(sale);
        envio.setRepartidor(repartidor);
        envio.setDestino(dto.getDestino());
        envio.setEstado("pendiente");
        envio.setVerificationStatus("pendiente");

        Envio saved = envioRepository.save(envio);

        // Actualizamos también el estado de la venta/pedido para sincronizar
        orderService.updateStatus(sale.getId(), "PENDIENTE");

        return toResponseDto(saved);
    }

    public List<EnvioResponseDto> getAll() {
        return envioRepository.findAllByOrderByIdDesc().stream()
                .map(this::toResponseDto)
                .toList();
    }

    public List<EnvioResponseDto> getByRepartidor(String email) {
        return envioRepository.findByRepartidorEmail(email).stream()
                .map(this::toResponseDto)
                .toList();
    }

    public EnvioResponseDto updateEstado(Long id, String estado) {
        Envio envio = envioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Orden de despacho no encontrada"));

        String estadoClean = estado.trim().toLowerCase();
        if (!estadoClean.equals("pendiente") && !estadoClean.equals("en_camino") &&
            !estadoClean.equals("entregado") && !estadoClean.equals("cancelado")) {
            throw new RuntimeException("Estado de despacho inválido. Debe ser: pendiente, en_camino, entregado o cancelado");
        }

        envio.setEstado(estadoClean);
        Envio saved = envioRepository.save(envio);

        // Mapeamos el estado del envío al estado de la venta de Spring
        String mappedSaleStatus = "PENDIENTE";
        if (estadoClean.equals("en_camino")) {
            mappedSaleStatus = "EN_CAMINO";
        } else if (estadoClean.equals("entregado")) {
            mappedSaleStatus = "ENTREGADO";
        } else if (estadoClean.equals("cancelado")) {
            mappedSaleStatus = "CANCELADO";
        }

        orderService.updateStatus(envio.getSale().getId(), mappedSaleStatus);

        return toResponseDto(saved);
    }

    public EnvioResponseDto entregar(Long id, String receivedBy, MultipartFile foto) {
        Envio envio = envioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Orden de despacho no encontrada"));

        envio.setEstado("entregado");
        envio.setReceivedBy(receivedBy);
        envio.setVerificationStatus("pendiente"); // reset status to pending verification by almacenero
        
        if (foto != null && !foto.isEmpty()) {
            String filename = fileStorageService.saveFile(foto);
            envio.setEvidencePhoto(filename);
        }

        Envio saved = envioRepository.save(envio);

        // Actualizamos también el estado de la venta/pedido a ENTREGADO
        orderService.updateStatus(envio.getSale().getId(), "ENTREGADO");

        return toResponseDto(saved);
    }

    public EnvioResponseDto verificarEntregaExito(Long id) {
        Envio envio = envioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Orden de despacho no encontrada"));

        envio.setVerificationStatus("aprobado");
        envio.setVerificationNotes("Entrega verificada conforme.");
        
        Envio saved = envioRepository.save(envio);
        return toResponseDto(saved);
    }

    public EnvioResponseDto registrarInfraccion(Long id, String motivo) {
        Envio envio = envioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Orden de despacho no encontrada"));

        envio.setVerificationStatus("infraccion");
        envio.setVerificationNotes(motivo);
        Envio saved = envioRepository.save(envio);

        // Send infraction email to the store administrator
        List<User> admins = userRepository.findByRoleNameAndActiveTrue("ADMINISTRADOR");
        String adminEmail = admins.isEmpty() ? "sandovalpuyend@gmail.com" : admins.get(0).getEmail();
        
        String driverName = envio.getRepartidor() != null 
                ? envio.getRepartidor().getFirstName() + " " + envio.getRepartidor().getLastName()
                : "No asignado";

        emailService.sendDriverInfractionEmail(adminEmail, envio.getSale().getId(), driverName, motivo);

        return toResponseDto(saved);
    }

    public EnvioResponseDto updateRepartidor(Long id, Long repartidorId) {
        Envio envio = envioRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Orden de despacho no encontrada"));

        if (!envio.getEstado().equalsIgnoreCase("pendiente")) {
            throw new RuntimeException("Solo se puede cambiar de repartidor si el envío está pendiente");
        }

        User newRepartidor = userRepository.findById(repartidorId)
                .orElseThrow(() -> new RuntimeException("Repartidor no encontrado"));

        if (newRepartidor.getRole() == null || !newRepartidor.getRole().getName().equalsIgnoreCase("REPARTIDOR")) {
            throw new RuntimeException("El usuario seleccionado no tiene el rol de repartidor");
        }

        envio.setRepartidor(newRepartidor);
        Envio saved = envioRepository.save(envio);

        return toResponseDto(saved);
    }

    private EnvioResponseDto toResponseDto(Envio envio) {
        String repartidorName = envio.getRepartidor() != null
                ? envio.getRepartidor().getFirstName() + " " + envio.getRepartidor().getLastName()
                : "No asignado";

        String repartidorPhone = envio.getRepartidor() != null
                ? envio.getRepartidor().getPhone()
                : null;

        return new EnvioResponseDto(
                envio.getId(),
                envio.getSale().getId(),
                envio.getSale().getReceiptCode(),
                envio.getRepartidor() != null ? envio.getRepartidor().getId() : null,
                repartidorName,
                repartidorPhone,
                envio.getDestino(),
                envio.getEstado(),
                envio.getReceivedBy(),
                envio.getEvidencePhoto(),
                envio.getVerificationStatus(),
                envio.getVerificationNotes(),
                envio.getCreatedAt(),
                envio.getUpdatedAt()
        );
    }
}
