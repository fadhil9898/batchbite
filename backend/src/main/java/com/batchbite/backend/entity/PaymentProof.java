
package com.batchbite.backend.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payment_proofs")
public class PaymentProof {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private SalesOrder order;

    @Column(nullable = false, updatable = false)
    private BigDecimal amount;

    // Nama file foto di folder upload.
    // Nullable karena alur lain menggunakan PaymentProofPhoto.
    @Column(updatable = false)
    private String imageFile;

    @Column(updatable = false)
    private String imageType;

    @Column(updatable = false)
    private String note;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProofStatus status = ProofStatus.MENUNGGU;

    private String rejectReason;

    private LocalDateTime reviewedAt;

    private String reviewedBy;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    protected PaymentProof() {
    }

    // Constructor untuk PaymentProofService (GitHub).
    public PaymentProof(SalesOrder order, BigDecimal amount) {
        this.order = order;
        this.amount = amount;
    }

    // Constructor untuk ProofService (lokal).
    public PaymentProof(
            SalesOrder order,
            BigDecimal amount,
            String imageFile,
            String imageType,
            String note
    ) {
        this.order = order;
        this.amount = amount;
        this.imageFile = imageFile;
        this.imageType = imageType;
        this.note = note;
    }

    public void accept(String reviewer) {
        this.status = ProofStatus.DITERIMA;
        this.reviewedBy = reviewer;
        this.reviewedAt = LocalDateTime.now();
        this.rejectReason = null;
    }

    public void reject(String reviewer, String reason) {
        this.status = ProofStatus.DITOLAK;
        this.rejectReason = reason;
        this.reviewedBy = reviewer;
        this.reviewedAt = LocalDateTime.now();
    }

    public boolean isPending() {
        return this.status == ProofStatus.MENUNGGU;
    }

    public Long getId() {
        return id;
    }

    public SalesOrder getOrder() {
        return order;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public String getImageFile() {
        return imageFile;
    }

    public String getImageType() {
        return imageType;
    }

    public String getNote() {
        return note;
    }

    public ProofStatus getStatus() {
        return status;
    }

    public String getRejectReason() {
        return rejectReason;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }

    public String getReviewedBy() {
        return reviewedBy;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
