package com.example.pmajay.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.example.pmajay.model.ReportType;
import com.example.pmajay.model.ReportStatus;
import com.example.pmajay.model.AllocationStatus;

import lombok.Data;

@Data
public class ReportResponseDTO {

    private Long id;

    private Long allocationId;

    private Long schemeId;

    private Long agencyId;

    private Long stateId;


    // Report details

    private String title;

    private String details;

    private ReportType reportType;

    private LocalDate submissionDate;


    // Project information

    private String schemeName;

    private String projectName;

    private String agencyName;

    private String stateName;

    private String location;

    private LocalDate startDate;

    private LocalDate expectedEndDate;

    private AllocationStatus projectStatus;


    // Financial details

    private BigDecimal allocatedAmount;

    private BigDecimal utilizedAmount;

    private BigDecimal remainingAmount;

    private BigDecimal financialProgressPercentage;


    // Physical progress

    private Integer physicalProgressPercentage;

    private String workCompleted;

    private String challenges;


    // Verification details

    private ReportStatus status;

    private LocalDateTime reviewedDate;

    private String reviewedBy;

    private String remarks;


    // PDF download

    private String pdfUrl;

}