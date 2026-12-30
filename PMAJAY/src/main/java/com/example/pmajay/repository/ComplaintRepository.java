package com.example.pmajay.repository;

import com.example.pmajay.model.Complaint;
import com.example.pmajay.model.ComplaintStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ComplaintRepository
        extends JpaRepository<Complaint, Long> {


    // Existing agency deletion validation

    boolean existsByAgency_Id(Long agencyId);


    // Scheme and project reference validation

    boolean existsByScheme_Id(Long schemeId);

    boolean existsByAllocation_Id(Long allocationId);


    // Citizen complaints

    List<Complaint> findByCitizen_IdOrderByCreatedAtDesc(
            Long citizenId
    );

    List<Complaint> findByCitizen_IdAndStatusOrderByCreatedAtDesc(
            Long citizenId,
            ComplaintStatus status
    );


    // State complaints

    List<Complaint> findByState_IdOrderByCreatedAtDesc(
            Long stateId
    );

    List<Complaint> findByState_IdAndStatusOrderByCreatedAtDesc(
            Long stateId,
            ComplaintStatus status
    );


    // Agency complaints

    List<Complaint> findByAgency_IdOrderByCreatedAtDesc(
            Long agencyId
    );

    List<Complaint> findByAgency_IdAndStatusOrderByCreatedAtDesc(
            Long agencyId,
            ComplaintStatus status
    );


    // Central complaints

    List<Complaint> findAllByOrderByCreatedAtDesc();

    List<Complaint> findByStatusOrderByCreatedAtDesc(
            ComplaintStatus status
    );


    // Lock complaint during status updates

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Complaint c WHERE c.id = :id")
    Optional<Complaint> findByIdForUpdate(
            @Param("id") Long id
    );

}