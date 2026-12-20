
package com.batchbite.backend.controller;

import com.batchbite.backend.entity.Customer;
import com.batchbite.backend.repository.CustomerRepository;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerRepository repo;

    public CustomerController(CustomerRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public List<Customer> list(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(name = "includeInactive", defaultValue = "false") boolean includeInactive
    ) {
        return includeInactive
                ? repo.findByNameContainingIgnoreCase(q)
                : repo.findByNameContainingIgnoreCaseAndActiveTrue(q);
    }

    @PostMapping
    public Customer create(@Valid @RequestBody Customer in) {
        in.setId(null);
        return repo.save(in);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Customer> update(
            @PathVariable Long id,
            @Valid @RequestBody Customer in
    ) {
        return repo.findById(id).map(customer -> {
            customer.setName(in.getName());
            customer.setContact(in.getContact());
            customer.setActive(in.isActive());

            return ResponseEntity.ok(repo.save(customer));
        }).orElse(ResponseEntity.notFound().build());
    }
}
