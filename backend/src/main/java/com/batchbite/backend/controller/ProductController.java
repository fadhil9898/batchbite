    package com.batchbite.backend.controller;
    
    import com.batchbite.backend.entity.Product;
    import com.batchbite.backend.repository.ProductRepository;
    import jakarta.validation.Valid;
    import org.springframework.http.ResponseEntity;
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
        public ResponseEntity<Product> update(
                @PathVariable Long id,
                @Valid @RequestBody Product in) {
    
         return repo.findById(id).map(p -> {
                p.setName(in.getName());
                p.setPrice(in.getPrice());
                p.setUnit(in.getUnit());
                p.setActive(in.isActive());
    
                return ResponseEntity.ok(repo.save(p));
         }).orElse(ResponseEntity.notFound().build());
        }
    }
