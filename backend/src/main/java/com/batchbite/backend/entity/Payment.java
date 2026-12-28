package com.batchbite.backend.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payments")
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private SalesOrder order;

    @Column(nullable = false, updatable = false)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false)
    private PaymentMethod method;

    private String note;

    @Column(nullable = false, updatable = false)
    private LocalDateTime paidAt = LocalDateTime.now();

    // false = pembayaran dibatalkan (tetap tercatat, tidak dihitung)
    private boolean active = true;
    private LocalDateTime voidedAt;
    private String voidReason;

    protected Payment() {
    }

    public Payment(SalesOrder order, BigDecimal amount, PaymentMethod method, String note) {
        this.order = order;
        this.amount = amount;
        this.method = method;
        this.note = note;
    }

    public Payment(SalesOrder order, BigDecimal amount, PaymentMethod method, String note, LocalDateTime paidAt) {
        this(order, amount, method, note);
        this.paidAt = paidAt;
    }

    public void cancel(String reason) {
        this.active = false;
        this.voidedAt = LocalDateTime.now();
        this.voidReason = reason;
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

    public PaymentMethod getMethod() {
        return method;
    }

    public String getNote() {
        return note;
    }

    public LocalDateTime getPaidAt() {
        return paidAt;
    }

    public boolean isActive() {
        return active;
    }

    public LocalDateTime getVoidedAt() {
        return voidedAt;
    }

    public String getVoidReason() {
        return voidReason;
    }
}
