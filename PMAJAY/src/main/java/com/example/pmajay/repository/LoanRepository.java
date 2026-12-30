package com.example.pmajay.repository;

import java.util.List;
import java.util.Optional;

import com.example.pmajay.model.Loan;
import com.example.pmajay.model.LoanStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface LoanRepository extends JpaRepository<Loan, Long> {

    List<Loan> findByState_IdOrderByCreatedAtDesc(Long stateId);

    List<Loan> findAllByOrderByCreatedAtDesc();

    List<Loan> findByStatusOrderByCreatedAtDesc(LoanStatus status);

    List<Loan> findByState_IdAndStatusOrderByCreatedAtDesc(
            Long stateId,
            LoanStatus status
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT l FROM Loan l WHERE l.id = :id")
    Optional<Loan> findByIdForUpdate(@Param("id") Long id);

}