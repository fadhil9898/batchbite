package com.batchbite.backend.controller;

import com.batchbite.backend.dto.ProductionResponse;
import com.batchbite.backend.service.ProductionService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/production")
public class ProductionController {

    private final ProductionService service;

    public ProductionController(ProductionService service) {
        this.service = service;
    }

    @GetMapping
    public ProductionResponse recap(@RequestParam(required = false) Long periodId) {
        return service.recap(periodId);
    }
}