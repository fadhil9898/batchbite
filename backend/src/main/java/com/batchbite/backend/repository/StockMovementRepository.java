package com.batchbite.backend.repository;

import com.batchbite.backend.entity.StockMovement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {

    List<StockMovement> findByIngredientIdOrderByIdDesc(Long ingredientId);
}