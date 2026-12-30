package com.example.pmajay.controller;

import java.util.List;

import com.example.pmajay.dto.*;
import com.example.pmajay.model.ReportStatus;

import com.example.pmajay.services.ReportSubmissionServices;
import com.example.pmajay.services.ReportPdfService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/report")
public class ReportSubmissionController {

    @Autowired
    private ReportSubmissionServices rs;

    @Autowired
    private ReportPdfService pdfService;


    // Generate and submit report - Agency

    @PostMapping("/submit")
    public ResponseEntity<ReportResponseDTO> submitReport(

            @RequestBody ReportRequestDTO dto

    ) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(rs.submitReport(dto));
    }


    // Retrieve Agency reports

    @GetMapping("/agency")
    public List<ReportResponseDTO> agencyReports() {

        return rs.getAgencyReports();
    }


    // Retrieve State reports

    @GetMapping("/state")
    public List<ReportResponseDTO> stateReports(

            @RequestParam(
                    value = "status",
                    required = false
            ) ReportStatus status

    ) {

        return rs.getStateReports(status);
    }


    // Retrieve Central approved reports

    @GetMapping("/central")
    public List<ReportResponseDTO> centralReports() {

        return rs.getCentralReports();
    }


    // Approve or reject report

    @PutMapping("/review/{id}")
    public ResponseEntity<ReportResponseDTO> reviewReport(

            @PathVariable("id") Long id,

            @RequestBody ReportReviewDTO dto

    ) {

        return ResponseEntity.ok(
                rs.reviewReport(id, dto)
        );
    }


    // View individual report

    @GetMapping("/{id}")
    public ReportResponseDTO getReport(

            @PathVariable("id") Long id

    ) {

        return rs.getReport(id);
    }


    // Download PDF

    @GetMapping("/pdf/{id}")
    public ResponseEntity<byte[]> downloadPdf(

            @PathVariable("id") Long id

    ) {

        // Authorization happens before PDF generation

        ReportResponseDTO report = rs.getReport(id);

        byte[] pdf = pdfService.generatePdf(report);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"Project_Report_"
                                + id + ".pdf\""
                )
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .header("X-Content-Type-Options", "nosniff")
                .contentLength(pdf.length)
                .body(pdf);
    }

}