package com.batchbite.backend.repository;

import com.batchbite.backend.entity.PaymentProof;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentProofRepository extends JpaRepository<PaymentProof, Long> {
}
