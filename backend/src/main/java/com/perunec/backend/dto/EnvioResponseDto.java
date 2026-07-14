package com.perunec.backend.dto;

import java.time.LocalDateTime;

public class EnvioResponseDto {

    private Long id;
    private Long saleId;
    private String receiptCode;
    private Long repartidorId;
    private String repartidorName;
    private String repartidorPhone;
    private String destino;
    private String estado;
    private String receivedBy;
    private String evidencePhoto;
    private String verificationStatus;
    private String verificationNotes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public EnvioResponseDto() {
    }

    public EnvioResponseDto(Long id, Long saleId, String receiptCode, Long repartidorId, String repartidorName, String repartidorPhone, String destino, String estado, String receivedBy, String evidencePhoto, String verificationStatus, String verificationNotes, LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.saleId = saleId;
        this.receiptCode = receiptCode;
        this.repartidorId = repartidorId;
        this.repartidorName = repartidorName;
        this.repartidorPhone = repartidorPhone;
        this.destino = destino;
        this.estado = estado;
        this.receivedBy = receivedBy;
        this.evidencePhoto = evidencePhoto;
        this.verificationStatus = verificationStatus;
        this.verificationNotes = verificationNotes;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getSaleId() {
        return saleId;
    }

    public void setSaleId(Long saleId) {
        this.saleId = saleId;
    }

    public String getReceiptCode() {
        return receiptCode;
    }

    public void setReceiptCode(String receiptCode) {
        this.receiptCode = receiptCode;
    }

    public Long getRepartidorId() {
        return repartidorId;
    }

    public void setRepartidorId(Long repartidorId) {
        this.repartidorId = repartidorId;
    }

    public String getRepartidorName() {
        return repartidorName;
    }

    public void setRepartidorName(String repartidorName) {
        this.repartidorName = repartidorName;
    }

    public String getRepartidorPhone() {
        return repartidorPhone;
    }

    public void setRepartidorPhone(String repartidorPhone) {
        this.repartidorPhone = repartidorPhone;
    }

    public String getDestino() {
        return destino;
    }

    public void setDestino(String destino) {
        this.destino = destino;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }

    public String getReceivedBy() {
        return receivedBy;
    }

    public void setReceivedBy(String receivedBy) {
        this.receivedBy = receivedBy;
    }

    public String getEvidencePhoto() {
        return evidencePhoto;
    }

    public void setEvidencePhoto(String evidencePhoto) {
        this.evidencePhoto = evidencePhoto;
    }

    public String getVerificationStatus() {
        return verificationStatus;
    }

    public void setVerificationStatus(String verificationStatus) {
        this.verificationStatus = verificationStatus;
    }

    public String getVerificationNotes() {
        return verificationNotes;
    }

    public void setVerificationNotes(String verificationNotes) {
        this.verificationNotes = verificationNotes;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
