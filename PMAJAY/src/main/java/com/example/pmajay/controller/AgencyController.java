package com.example.pmajay.controller;

import com.example.pmajay.dto.AgencyRequestDTO;
import com.example.pmajay.dto.AgencyUpdateDTO;
import com.example.pmajay.services.AgencyServices;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/agency")
public class AgencyController {

    @Autowired
    AgencyServices as;

    @PostMapping("/register")
    public ResponseEntity<?> registerAgency(
            @RequestBody AgencyRequestDTO dto) {

        String response = as.registerAgency(dto);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);

    }

    @PutMapping("/update/{agencyId}")
    public ResponseEntity<?> updateAgency(
            @PathVariable("agencyId") Long agencyId,
            @RequestBody AgencyUpdateDTO dto) {

        String response = as.updateAgency(agencyId, dto);

        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/delete/{agencyId}")
    public ResponseEntity<?> deleteAgency(
            @PathVariable("agencyId") Long agencyId) {

        String response = as.deleteAgency(agencyId);

        return ResponseEntity.ok(response);
    }

}