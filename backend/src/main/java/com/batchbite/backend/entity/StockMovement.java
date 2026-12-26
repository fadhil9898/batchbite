package com.batchbite.backend.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "stock_movements")
public class StockMovement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ingredient_id", nullable = false)
    private Ingredient ingredient;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false)
    private StockMovementType movementType;

    @Column(nullable = false, updatable = false)
    private BigDecimal quantity;

    // saldo bahan baku tepat setelah mutasi ini
    @Column(nullable = false, updatable = false)
    private BigDecimal balanceAfter;

    @Column(updatable = false)
    private String note;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    protected StockMovement() {
    }

    public StockMovement(Ingredient ingredient, StockMovementType movementType,
                         BigDecimal quantity, BigDecimal balanceAfter, String note) {
        this.ingredient = ingredient;
        this.movementType = movementType;
        this.quantity = quantity;
        this.balanceAfter = balanceAfter;
        this.note = note;
    }

    public Ingredient getIngredient() {
        return ingredient;
    }

    public Long getId() {
        return id;
    }

    public StockMovementType getMovementType() {
        return movementType;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    public BigDecimal getBalanceAfter() {
        return balanceAfter;
    }

    public String getNote() {
        return note;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
