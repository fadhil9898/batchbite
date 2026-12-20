package com.batchbite.backend.repository;

import com.batchbite.backend.entity.Ingredient;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IngredientRepository extends JpaRepository<Ingredient, Long> {

    List<Ingredient> findByNameContainingIgnoreCase(String q);

    List<Ingredient> findByNameContainingIgnoreCaseAndActiveTrue(String q);
}
