package com.example.pmajay.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;

import com.example.pmajay.model.ProjectProgress;
import com.example.pmajay.model.ProgressStatus;

@Repository
public interface ProjectProgressRepository
        extends JpaRepository<ProjectProgress, Long> {

    // Progress updates for an allocation

    List<ProjectProgress>
    findAllByAllocation_IdOrderBySubmittedDateDesc(
            Long allocationId
    );


    // Agency progress updates

    List<ProjectProgress>
    findAllByAllocation_Agency_IdOrderBySubmittedDateDesc(
            Long agencyId
    );


    // State progress updates

    List<ProjectProgress>
    findAllByAllocation_State_IdOrderBySubmittedDateDesc(
            Long stateId
    );


    // State progress updates by status

    List<ProjectProgress>
    findAllByAllocation_State_IdAndStatusOrderBySubmittedDateDesc(
            Long stateId,
            ProgressStatus status
    );


    // Central progress updates

    List<ProjectProgress>
    findAllByAllocation_Scheme_Central_IdOrderBySubmittedDateDesc(
            Long centralId
    );


    // Check whether progress records exist

    boolean existsByAllocation_Id(Long allocationId);


    // Check pending progress updates

    boolean existsByAllocation_IdAndStatus(
            Long allocationId,
            ProgressStatus status
    );


    // Lock record during verification

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT p FROM ProjectProgress p
        WHERE p.id = :id
        """)
    Optional<ProjectProgress> findByIdForUpdate(
            @Param("id") Long id
    );


    Optional<ProjectProgress>
    findFirstByAllocation_IdAndStatusOrderByReviewedDateDescIdDesc(
            Long allocationId,
            ProgressStatus status
    );

}