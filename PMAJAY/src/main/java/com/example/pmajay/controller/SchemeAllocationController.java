package com.example.pmajay.controller;

import java.util.List;

import com.example.pmajay.dto.AllocationUpdateDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.pmajay.dto.AllocationRequestDTO;
import com.example.pmajay.dto.AllocationResponseDTO;
import com.example.pmajay.dto.SchemeFundSummaryDTO;

import com.example.pmajay.services.SchemeAllocationServices;

@RestController
@RequestMapping("/api/allocation")
public class SchemeAllocationController {

    @Autowired
    private SchemeAllocationServices allocationServices;


    // Allocate scheme to agency

    @PostMapping("/assign")
    public ResponseEntity<AllocationResponseDTO> allocateScheme(
            @RequestBody AllocationRequestDTO dto) {

        AllocationResponseDTO response =
                allocationServices.allocateScheme(dto);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);

    }


    // Get scheme fund summary

    @GetMapping("/summary/{schemeId}")
    public ResponseEntity<SchemeFundSummaryDTO> getFundSummary(
            @PathVariable("schemeId") Long schemeId) {

        return ResponseEntity.ok(
                allocationServices.getFundSummary(schemeId)
        );

    }


    // Get State allocations

    @GetMapping("/state")
    public ResponseEntity<List<AllocationResponseDTO>>
    getStateAllocations() {

        return ResponseEntity.ok(
                allocationServices.getStateAllocations()
        );

    }


    // Get Agency allocations

    @GetMapping("/agency")
    public ResponseEntity<List<AllocationResponseDTO>>
    getAgencyAllocations() {

        return ResponseEntity.ok(
                allocationServices.getAgencyAllocations()
        );

    }

    @PutMapping("/update/{allocationId}")
    public ResponseEntity<AllocationResponseDTO> updateAllocation(
            @PathVariable("allocationId") Long allocationId,
            @RequestBody AllocationUpdateDTO dto) {

        return ResponseEntity.ok(
                allocationServices.updateAllocation(
                        allocationId,
                        dto
                )
        );

    }

    @PutMapping("/cancel/{allocationId}")
    public ResponseEntity<String> cancelAllocation(
            @PathVariable("allocationId") Long allocationId) {

        return ResponseEntity.ok(
                allocationServices.cancelAllocation(
                        allocationId
                )
        );

    }

}