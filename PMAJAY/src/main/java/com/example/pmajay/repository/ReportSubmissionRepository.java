package com.example.pmajay.repository;

import java.util.List;
import java.util.Optional;

import com.example.pmajay.model.ReportSubmission;
import com.example.pmajay.model.ReportStatus;
import com.example.pmajay.model.ReportType;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ReportSubmissionRepository
        extends JpaRepository<ReportSubmission, Long> {

    boolean existsByAgency_Id(Long agencyId);

    // Agency reports

    List<ReportSubmission>
    findAllByAgency_IdOrderByIdDesc(
            Long agencyId
    );


    // State reports

    List<ReportSubmission>
    findAllByState_IdOrderByIdDesc(
            Long stateId
    );


    // State reports filtered by status

    List<ReportSubmission>
    findAllByState_IdAndStatusOrderByIdDesc(
            Long stateId,
            ReportStatus status
    );


    // Central approved reports

    List<ReportSubmission>
    findAllByAllocation_Scheme_Central_IdAndStatusOrderByIdDesc(
            Long centralId,
            ReportStatus status
    );


    // Reports belonging to a particular allocation

    List<ReportSubmission>
    findAllByAllocation_IdOrderByIdDesc(
            Long allocationId
    );


    // Prevent multiple pending reports

    boolean existsByAllocation_IdAndStatus(
            Long allocationId,
            ReportStatus status
    );


    // Prevent duplicate approved completion reports

    boolean existsByAllocation_IdAndReportTypeAndStatus(
            Long allocationId,
            ReportType reportType,
            ReportStatus status
    );


    // Check whether allocation has reports

    boolean existsByAllocation_Id(Long allocationId);


    // Lock report during verification

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT r FROM ReportSubmission r
        WHERE r.id = :id
        """)
    Optional<ReportSubmission> findByIdForUpdate(
            @Param("id") Long id
    );

}