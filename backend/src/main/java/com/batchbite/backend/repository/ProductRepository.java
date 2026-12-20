package com.batchbite.backend.repository;

import com.batchbite.backend.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long> {

    List<Product> findByNameContainingIgnoreCase(String q);

    List<Product> findByNameContainingIgnoreCaseAndActiveTrue(String q);
}
