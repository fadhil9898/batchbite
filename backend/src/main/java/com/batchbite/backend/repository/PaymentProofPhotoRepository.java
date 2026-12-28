package com.batchbite.backend.repository;

import com.batchbite.backend.entity.PaymentProofPhoto;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentProofPhotoRepository extends JpaRepository<PaymentProofPhoto, Long> {
}
