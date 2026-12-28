package com.batchbite.backend.controller;

import com.batchbite.backend.dto.StockAdjustmentRequest;
import com.batchbite.backend.dto.StockMovementRequest;
import com.batchbite.backend.dto.StockMovementResponse;
import com.batchbite.backend.entity.Ingredient;
import com.batchbite.backend.entity.StockMovementType;
import com.batchbite.backend.service.StockService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ingredients")
public class StockController {

    private final StockService service;

    public StockController(StockService service) {
        this.service = service;
    }

    @GetMapping("/low-stock")
    public List<Ingredient> lowStock() {
        return service.lowStock();
    }

    @GetMapping("/{id}/stock-movements")
    public List<StockMovementResponse> history(@PathVariable Long id,
                                               @RequestParam(required = false) StockMovementType type) {
        return service.history(id, type);
    }

    @PostMapping("/{id}/stock-movements")
    public StockMovementResponse record(@PathVariable Long id,
                                        @Valid @RequestBody StockMovementRequest in) {
        return service.record(id, in);
    }

    @PostMapping("/{id}/stock-adjustments")
    public StockMovementResponse adjust(@PathVariable Long id,
                                        @Valid @RequestBody StockAdjustmentRequest in) {
        return service.adjust(id, in);
    }
}