package com.batchbite.backend.dto;

import com.batchbite.backend.entity.StockMovement;
import com.batchbite.backend.entity.StockMovementType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record StockMovementResponse(
        Long id, Long ingredientId, String ingredientName, String unit,
        StockMovementType type, BigDecimal quantity, BigDecimal balanceAfter,
        String note, LocalDateTime createdAt) {

    public static StockMovementResponse from(StockMovement m) {
        return new StockMovementResponse(
                m.getId(),
                m.getIngredient().getId(),
                m.getIngredient().getName(),
                m.getIngredient().getUnit(),
                m.getMovementType(),
                m.getQuantity(),
                m.getBalanceAfter(),
                m.getNote(),
                m.getCreatedAt());
    }
}