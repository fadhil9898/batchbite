package com.batchbite.backend.entity;

import jakarta.persistence.*;

// Dipisah dari PaymentProof supaya foto tidak ikut dibaca saat menampilkan daftar pesanan.
@Entity
@Table(name = "payment_proof_photos")
public class PaymentProofPhoto {

    public static final int MAX_BYTES = 5 * 1024 * 1024;

    @Id
    private Long proofId;

    @Column(nullable = false)
    private String contentType;

    @Lob
    @Column(nullable = false, length = MAX_BYTES)
    private byte[] content;

    protected PaymentProofPhoto() {
    }

    public PaymentProofPhoto(Long proofId, String contentType, byte[] content) {
        this.proofId = proofId;
        this.contentType = contentType;
        this.content = content;
    }

    public String getContentType() {
        return contentType;
    }

    public byte[] getContent() {
        return content;
    }
}
