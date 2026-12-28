package com.batchbite.backend.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

// Bukti bayar yang dikirim pelanggan. Baru menjadi Payment setelah diterima.
@Entity
@Table(name = "payment_proofs")
public class PaymentProof {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private SalesOrder order;

    // Nominal yang diminta ke pelanggan saat mengirim bukti
    @Column(nullable = false, updatable = false)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProofStatus status = ProofStatus.MENUNGGU;

    private String rejectReason;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime reviewedAt;
    private String reviewedBy;

    protected PaymentProof() {
    }

    public PaymentProof(SalesOrder order, BigDecimal amount) {
        this.order = order;
        this.amount = amount;
    }

    public void accept(String username) {
        review(ProofStatus.DITERIMA, username);
    }

    public void reject(String username, String reason) {
        review(ProofStatus.DITOLAK, username);
        this.rejectReason = reason;
    }

    private void review(ProofStatus result, String username) {
        this.status = result;
        this.reviewedBy = username;
        this.reviewedAt = LocalDateTime.now();
    }

    public boolean isPending() {
        return status == ProofStatus.MENUNGGU;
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

    public ProofStatus getStatus() {
        return status;
    }

    public String getRejectReason() {
        return rejectReason;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }

    public String getReviewedBy() {
        return reviewedBy;
    }
}
