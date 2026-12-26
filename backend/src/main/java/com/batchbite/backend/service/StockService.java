package com.batchbite.backend.service;

import com.batchbite.backend.dto.StockMovementRequest;
import com.batchbite.backend.dto.StockMovementResponse;
import com.batchbite.backend.entity.Ingredient;
import com.batchbite.backend.entity.StockMovement;
import com.batchbite.backend.exception.BusinessException;
import com.batchbite.backend.exception.NotFoundException;
import com.batchbite.backend.repository.IngredientRepository;
import com.batchbite.backend.repository.StockMovementRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

@Service
@Transactional
public class StockService {

    private final IngredientRepository ingredients;
    private final StockMovementRepository movements;

    public StockService(IngredientRepository ingredients, StockMovementRepository movements){
        this.ingredients = ingredients;
        this.movements = movements;
    }

    public StockMovementResponse record(Long ingredientId, StockMovementRequest in) {
        Ingredient ingredient = ingredients.findByIdForUpdate(ingredientId)
                .orElseThrow(() -> new NotFoundException("Bahan baku tidak ditemukan"));
        if (!ingredient.isActive()) {
            throw new BusinessException("Bahan baku sudah nonaktif");
        }

        BigDecimal balance = balanceOf(ingredient);
        BigDecimal newBalance = switch (in.type()) {
            case MASUK -> balance.add(in.quantity());
            case KELUAR -> balance.subtract(in.quantity());
        };

        if (newBalance.signum() < 0) {
            throw new BusinessException("Stock tidak cukup. sisa "
                    + balance.stripTrailingZeros().toPlainString() + " " + ingredient.getUnit());
        }

        ingredient.setStockBalance(newBalance);

        String note = (in.note() == null || in.note().isBlank()) ? null : in.note().trim();
        StockMovement movement = movements.save(
                new StockMovement(ingredient, in.type(), in.quantity(), newBalance, note));
        return StockMovementResponse.from(movement);
    }

    @Transactional(readOnly = true)
    public List<Ingredient> lowStock() {
        return ingredients.findAll().stream()
                .filter(Ingredient::isActive)
                .filter(i -> balanceOf(i).compareTo(i.getMinStock()) <= 0)
                .sorted(Comparator.comparing(Ingredient::getName, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    private BigDecimal balanceOf(Ingredient i) {
        return i.getStockBalance() == null ? BigDecimal.ZERO : i.getStockBalance();
    }
}
