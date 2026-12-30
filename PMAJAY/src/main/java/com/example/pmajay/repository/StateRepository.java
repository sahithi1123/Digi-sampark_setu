package com.example.pmajay.repository;

import com.example.pmajay.model.RegionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.pmajay.model.State;

import java.util.List;
import java.util.Optional;

@Repository
public interface StateRepository extends JpaRepository<State,Long>{

    State findByEmail(String email);

    State findByName(String state);

    State findByNameIgnoreCase(String state);

    Optional<State> findByUser_Id(Long userId);

    List<State> findByRegionType(RegionType regionType);

}
