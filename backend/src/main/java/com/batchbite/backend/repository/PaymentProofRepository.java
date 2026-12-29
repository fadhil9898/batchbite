package com.batchbite.backend.repository;

import com.batchbite.backend.entity.PaymentProof;
import com.batchbite.backend.entity.ProofStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PaymentProofRepository extends JpaRepository<PaymentProof, Long> {

    List<PaymentProof> findByOrderIdOrderByIdDesc(Long orderId);

    boolean existsByOrderIdAndStatus(Long orderId, ProofStatus status);

    @Query("select p.order.id from PaymentProof p where p.id = :id")
    Optional<Long> findOrderIdById(@Param("id") Long id);
}