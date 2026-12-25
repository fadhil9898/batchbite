package com.batchbite.backend.controller;

import com.batchbite.backend.dto.OrderRequest;
import com.batchbite.backend.dto.OrderResponse;
import com.batchbite.backend.dto.StatusRequest;
import com.batchbite.backend.entity.OrderStatus;
import com.batchbite.backend.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService service;

    public OrderController(OrderService service) {
        this.service = service;
    }

    @GetMapping
    public List<OrderResponse> list(
            @RequestParam(required = false) Long periodId,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(defaultValue = "") String q) {
        return service.list(periodId, status, q);
    }

    @GetMapping("/{id}")
    public OrderResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    public OrderResponse create(@Valid @RequestBody OrderRequest in) {
        return service.create(in);
    }

    @PutMapping("/{id}")
    public OrderResponse update(@PathVariable Long id, @Valid @RequestBody OrderRequest in) {
        return service.update(id, in);
    }

    @PutMapping("/{id}/status")
    public OrderResponse changeStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest in) {
        return service.changeStatus(id, in.status());
    }
}