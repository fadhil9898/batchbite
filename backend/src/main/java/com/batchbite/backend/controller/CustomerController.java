package com.batchbite.backend.controller;

import com.batchbite.backend.entity.Customer;
import com.batchbite.backend.exception.NotFoundException;
import com.batchbite.backend.repository.CustomerRepository;
import com.batchbite.backend.service.CustomerService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerRepository repo;
    private final CustomerService customerService;

    public CustomerController(CustomerRepository repo, CustomerService customerService) {
        this.repo = repo;
        this.customerService = customerService;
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
        in.setName(in.getName().trim());
        in.setContact(in.getContact().trim());
        customerService.checkContact(in.getContact(), null);
        return repo.save(in);
    }

    @PutMapping("/{id}")
    public Customer update(@PathVariable Long id, @Valid @RequestBody Customer in) {
        Customer customer = repo.findById(id)
                .orElseThrow(() -> new NotFoundException("Pelanggan tidak ditemukan"));

        String contact = in.getContact().trim();
        // kontak lama tidak divalidasi ulang, supaya data lama tetap bisa dinonaktifkan
        if (!contact.equals(customer.getContact())) {
            customerService.checkContact(contact, id);
        }

        customer.setName(in.getName().trim());
        customer.setContact(contact);
        customer.setActive(in.isActive());
        return repo.save(customer);
    }
}