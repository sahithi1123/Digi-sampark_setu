package com.example.pmajay.repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;

import com.example.pmajay.model.FundUtilization;
import com.example.pmajay.model.UtilizationStatus;

@Repository
public interface FundUtilizationRepository
        extends JpaRepository<FundUtilization, Long> {


    // Retrieve expenditure records of an allocation

    List<FundUtilization>
    findAllByAllocation_Id(Long allocationId);


    // Retrieve expenditure records of an Agency

    List<FundUtilization>
    findAllByAllocation_Agency_Id(Long agencyId);


    // Retrieve expenditure records of a State

    List<FundUtilization>
    findAllByAllocation_State_Id(Long stateId);


    // Retrieve State expenditures by status

    List<FundUtilization>
    findAllByAllocation_State_IdAndStatus(
            Long stateId,
            UtilizationStatus status
    );


    // Check whether an allocation has expenditure records

    boolean existsByAllocation_Id(Long allocationId);


    // Calculate total expenditure based on status

    @Query("""
        SELECT COALESCE(SUM(f.amount), 0)
        FROM FundUtilization f
        WHERE f.allocation.id = :allocationId
        AND f.status = :status
        """)
    BigDecimal getTotalAmountByStatus(
            @Param("allocationId") Long allocationId,
            @Param("status") UtilizationStatus status
    );


    // Lock expenditure during verification

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT f FROM FundUtilization f
        WHERE f.id = :id
        """)
    Optional<FundUtilization> findByIdForUpdate(
            @Param("id") Long id
    );

    boolean existsByAllocation_IdAndStatus(
            Long allocationId,
            UtilizationStatus status
    );

}