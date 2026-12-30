package com.batchbite.backend.controller;

import com.batchbite.backend.entity.Ingredient;
import com.batchbite.backend.exception.NotFoundException;
import com.batchbite.backend.repository.IngredientRepository;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/ingredients")
public class IngredientController {

    private final IngredientRepository repo;

    public IngredientController(IngredientRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public List<Ingredient> list(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "false") boolean includeInactive
    ) {
        return includeInactive
                ? repo.findByNameContainingIgnoreCase(q)
                : repo.findByNameContainingIgnoreCaseAndActiveTrue(q);
    }

    @PostMapping
    public Ingredient create(@Valid @RequestBody Ingredient in) {
        in.setId(null);
        in.setStockBalance(BigDecimal.ZERO);
        return repo.save(in);
    }

    @PutMapping("/{id}")
    public Ingredient update(@PathVariable Long id, @Valid @RequestBody Ingredient in) {
        Ingredient ingredient = repo.findById(id)
                .orElseThrow(() -> new NotFoundException("Bahan baku tidak ditemukan"));
        ingredient.setName(in.getName());
        ingredient.setUnit(in.getUnit());
        ingredient.setMinStock(in.getMinStock());
        ingredient.setActive(in.isActive());
        return repo.save(ingredient);
    }
}