package com.example.pmajay.repository;

import com.example.pmajay.model.State;
import com.example.pmajay.model.Agency;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AgencyRepository
        extends JpaRepository<Agency, Long> {

    Agency findByEmail(String email);

    Agency findByIdAndEmail(Long id, String email);

    List<Agency> findByState(State s);

    Optional<Agency> findByUser_Id(Long userId);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByAgencyNameIgnoreCaseAndState_Id(
            String agencyName,
            Long stateId
    );

    boolean existsByAgencyNameIgnoreCaseAndState_IdAndIdNot(
            String agencyName,
            Long stateId,
            Long agencyId
    );

    boolean existsByEmailIgnoreCaseAndIdNot(
            String email,
            Long agencyId
    );

}