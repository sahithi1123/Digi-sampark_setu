package com.example.pmajay.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.example.pmajay.dto.*;
import com.example.pmajay.model.UtilizationStatus;
import com.example.pmajay.services.FundUtilizationServices;

@RestController
@RequestMapping("/api/utilization")
public class FundUtilizationController {

    @Autowired
    private FundUtilizationServices utilizationServices;


    // Submit expenditure

    @PostMapping(
            value = "/submit",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<FundUtilizationResponseDTO>
    submitExpenditure(

            @ModelAttribute FundUtilizationRequestDTO dto,

            @RequestParam("document") MultipartFile document

    ) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(
                        utilizationServices.submitExpenditure(
                                dto,
                                document
                        )
                );
    }


    // Agency expenditure records

    @GetMapping("/agency")
    public ResponseEntity<List<FundUtilizationResponseDTO>>
    getAgencyExpenditures() {

        return ResponseEntity.ok(
                utilizationServices.getAgencyExpenditures()
        );
    }


    // State expenditure records

    @GetMapping("/state")
    public ResponseEntity<List<FundUtilizationResponseDTO>>
    getStateExpenditures(

            @RequestParam(
                    value = "status",
                    required = false
            ) UtilizationStatus status

    ) {

        return ResponseEntity.ok(
                utilizationServices.getStateExpenditures(status)
        );
    }


    // Expenditures of a particular allocation

    @GetMapping("/allocation/{allocationId}")
    public ResponseEntity<List<FundUtilizationResponseDTO>>
    getAllocationExpenditures(

            @PathVariable("allocationId") Long allocationId

    ) {

        return ResponseEntity.ok(
                utilizationServices.getAllocationExpenditures(
                        allocationId
                )
        );
    }


    // Allocation financial summary

    @GetMapping("/summary/{allocationId}")
    public ResponseEntity<AllocationFundSummaryDTO>
    getFundSummary(

            @PathVariable("allocationId") Long allocationId

    ) {

        return ResponseEntity.ok(
                utilizationServices.getFundSummary(allocationId)
        );
    }


    // Approve or reject expenditure

    @PutMapping("/review/{utilizationId}")
    public ResponseEntity<FundUtilizationResponseDTO>
    reviewExpenditure(

            @PathVariable("utilizationId") Long utilizationId,

            @RequestBody UtilizationReviewDTO dto

    ) {

        return ResponseEntity.ok(
                utilizationServices.reviewExpenditure(
                        utilizationId,
                        dto
                )
        );
    }


    // Download supporting document

    @GetMapping("/document/{utilizationId}")
    public ResponseEntity<Resource> getDocument(

            @PathVariable("utilizationId") Long utilizationId

    ) {

        Resource resource =
                utilizationServices.getDocument(utilizationId);

        String fileName = resource.getFilename();

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" + fileName + "\""
                )
                .header(
                        "X-Content-Type-Options",
                        "nosniff"
                )
                .header(
                        HttpHeaders.CACHE_CONTROL,
                        "no-store"
                )
                .body(resource);
    }

}