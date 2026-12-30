package com.batchbite.backend.controller;

import com.batchbite.backend.exception.NotFoundException;
import com.batchbite.backend.entity.Product;
import com.batchbite.backend.repository.ProductRepository;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductRepository repo;

    public ProductController(ProductRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public List<Product> list(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(defaultValue = "false") boolean includeInactive) {

        return includeInactive
                ? repo.findByNameContainingIgnoreCase(q)
                : repo.findByNameContainingIgnoreCaseAndActiveTrue(q);
    }

    @PostMapping
    public Product create(@Valid @RequestBody Product in) {
        in.setId(null);
        return repo.save(in);
    }

    @PutMapping("/{id}")
    public Product update(@PathVariable Long id, @Valid @RequestBody Product in) {
        Product p = repo.findById(id)
                .orElseThrow(() -> new NotFoundException("Produk tidak ditemukan"));
        p.setName(in.getName());
        p.setPrice(in.getPrice());
        p.setUnit(in.getUnit());
        p.setActive(in.isActive());
        return repo.save(p);
    }
}
