package com.example.pmajay.repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.example.pmajay.model.SchemeAllocation;

@Repository
public interface SchemeAllocationRepository
        extends JpaRepository<SchemeAllocation, Long> {


    boolean existsByScheme_Id(Long schemeId);


    boolean existsByAgency_Id(Long agencyId);


    boolean existsByScheme_IdAndAgency_Id(
            Long schemeId,
            Long agencyId
    );


    List<SchemeAllocation> findAllByScheme_Id(
            Long schemeId
    );


    List<SchemeAllocation> findAllByState_Id(
            Long stateId
    );


    List<SchemeAllocation> findAllByAgency_Id(
            Long agencyId
    );


    List<SchemeAllocation> findAllByScheme_IdAndState_Id(
            Long schemeId,
            Long stateId
    );

    @Query("""
    SELECT COALESCE(SUM(a.fundReleased), 0)
    FROM SchemeAllocation a
    WHERE a.scheme.id = :schemeId
    AND a.status <> 
        com.example.pmajay.model.AllocationStatus.CANCELLED
    """)
    BigDecimal getTotalAllocatedAmount(
            @Param("schemeId") Long schemeId
    );

    @Query("""
    SELECT COALESCE(SUM(a.fundUtilized), 0)
    FROM SchemeAllocation a
    WHERE a.scheme.id = :schemeId
    """)
    BigDecimal getTotalUtilizedAmount(
            @Param("schemeId") Long schemeId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM SchemeAllocation a WHERE a.id = :id")
    Optional<SchemeAllocation> findByIdForUpdate(
            @Param("id") Long id
    );

    List<SchemeAllocation> findAllByScheme_Central_Id(
            Long centralId
    );


    List<SchemeAllocation> findByScheme_Id(Long schemeId);

}