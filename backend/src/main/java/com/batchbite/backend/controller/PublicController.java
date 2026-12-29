package com.batchbite.backend.controller;

import com.batchbite.backend.dto.PublicPeriodResponse;
import com.batchbite.backend.dto.PublicProductResponse;
import com.batchbite.backend.entity.PeriodStatus;
import com.batchbite.backend.entity.PoPeriod;
import com.batchbite.backend.entity.Product;
import com.batchbite.backend.repository.PoPeriodRepository;
import com.batchbite.backend.repository.ProductRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Comparator;
import java.util.List;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final ProductRepository products;
    private final PoPeriodRepository periods;

    public PublicController(ProductRepository products, PoPeriodRepository periods) {
        this.products = products;
        this.periods = periods;
    }

    @GetMapping("/products")
    public List<PublicProductResponse> products() {
        return products.findAll().stream()
                .filter(Product::isActive)
                .sorted(Comparator.comparing(Product::getName, String.CASE_INSENSITIVE_ORDER))
                .map(p -> new PublicProductResponse(p.getId(), p.getName(), p.getPrice(), p.getUnit()))
                .toList();
    }

    @GetMapping("/periods")
    public List<PublicPeriodResponse> openPeriods() {
        return periods.findAll().stream()
                .filter(p -> p.getStatus() == PeriodStatus.OPEN)
                .sorted(Comparator.comparing(PoPeriod::getId).reversed())
                .map(p -> new PublicPeriodResponse(p.getId(), p.getName(), p.getOpenDate(), p.getCloseDate()))
                .toList();
    }
}