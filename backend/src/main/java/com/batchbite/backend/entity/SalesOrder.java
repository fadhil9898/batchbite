package com.batchbite.backend.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders")
public class SalesOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "po_period_id", nullable = false)
    private PoPeriod period;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrderStatus status = OrderStatus.BARU;

    @Column(nullable = false)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    private String note;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime updatedAt = LocalDateTime.now();

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<OrderItem> items = new ArrayList<>();

    @OneToMany(mappedBy = "order")
    @OrderBy("id")
    private List<Payment> payments = new ArrayList<>();

    @OneToMany(mappedBy = "order")
    @OrderBy("id")
    private List<PaymentProof> proofs = new ArrayList<>();

    // Diberikan ke pelanggan supaya bisa mengirim bukti bayar baru tanpa login
    @Column(unique = true, length = 40)
    private String repaymentCode;

    public List<PaymentProof> getProofs() {
        return proofs;
    }

    public boolean hasPendingProof() {
        return proofs.stream().anyMatch(PaymentProof::isPending);
    }

    public String getRepaymentCode() {
        return repaymentCode;
    }

    public void setRepaymentCode(String repaymentCode) {
        this.repaymentCode = repaymentCode;
    }

    public List<Payment> getPayments() {
        return payments;
    }

    public BigDecimal getPaidAmount() {
        return payments.stream()
                .filter(Payment::isActive)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public BigDecimal getRemainingAmount() {
        return totalAmount.subtract(getPaidAmount());
    }

    public PaymentStatus getPaymentStatus() {
        BigDecimal paid = getPaidAmount();
        if (paid.signum() == 0 && totalAmount.signum() > 0)
            return PaymentStatus.BELUM_BAYAR;
        if (paid.compareTo(totalAmount) >= 0)
            return PaymentStatus.LUNAS;
        return PaymentStatus.SEBAGIAN;
    }

    public Long getId() {
        return id;
    }

    public Customer getCustomer() {
        return customer;
    }

    public PoPeriod getPeriod() {
        return period;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public String getNote() {
        return note;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public List<OrderItem> getItems() {
        return items;
    }

    public void setCustomer(Customer customer) {
        this.customer = customer;
    }

    public void setPeriod(PoPeriod period) {
        this.period = period;
    }

    public void setStatus(OrderStatus status) {
        this.status = status;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
