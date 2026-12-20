package com.batchbite.backend.repository;

import com.batchbite.backend.entity.Customer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CustomerRepository extends JpaRepository<Customer, Long> {

    List <Customer> findByNameContainingIgnoreCase(String q);

    List<Customer> findByNameContainingIgnoreCaseAndActiveTrue(String q);
}
