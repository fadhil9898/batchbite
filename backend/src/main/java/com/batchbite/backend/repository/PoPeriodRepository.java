package com.batchbite.backend.repository;

import com.batchbite.backend.entity.PoPeriod;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PoPeriodRepository extends JpaRepository<PoPeriod, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from PoPeriod p where p.id = :id")
    Optional<PoPeriod> findByIdForUpdate(@Param("id") Long id);
}
