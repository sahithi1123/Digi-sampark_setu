package com.example.pmajay.repository;

import java.util.List;
import java.util.Optional;

// import org.springframework.data.domain.Page;
// import org.springframework.data.domain.Pageable;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.example.pmajay.model.Scheme;
import com.example.pmajay.model.State;

@Repository
public interface SchemeRepository extends JpaRepository<Scheme,Long> {

      List<Scheme> findAllByState(State stateEntity);

      List<Scheme> findAllByState_Id(Long stateId);

      boolean existsByNameIgnoreCaseAndState_Id(
              String name, Long stateId
      );

      boolean existsByNameIgnoreCaseAndState_IdAndIdNot(
              String name, Long stateId, Long schemeId
      );

      @Lock(LockModeType.PESSIMISTIC_WRITE)
      @Query("SELECT s FROM Scheme s WHERE s.id = :id")
      Optional<Scheme> findByIdForUpdate(
              @Param("id") Long id
      );

}
