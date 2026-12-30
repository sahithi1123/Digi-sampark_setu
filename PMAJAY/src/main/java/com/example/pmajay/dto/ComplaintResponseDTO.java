package com.example.pmajay.dto;

import com.example.pmajay.model.ComplaintCategory;
import com.example.pmajay.model.ComplaintStatus;

import java.time.LocalDateTime;

import lombok.Data;

@Data
public class ComplaintResponseDTO {

    private Long id;

    private String subject;
    private String description;
    private String location;

    private ComplaintCategory category;
    private ComplaintStatus status;


    // Citizen details

    private Long citizenId;
    private String citizenName;


    // State details

    private Long stateId;
    private String stateName;


    // Scheme details

    private Long schemeId;
    private String schemeName;


    // Project details

    private Long allocationId;
    private String projectName;


    // Agency details

    private Long agencyId;
    private String agencyName;


    // Supporting evidence

    private String evidenceName;
    private String evidenceUrl;


    // Resolution information

    private String resolutionDetails;
    private String remarks;


    // Timeline

    private LocalDateTime createdAt;
    private LocalDateTime assignedAt;
    private LocalDateTime startedAt;
    private LocalDateTime resolutionSubmittedAt;
    private LocalDateTime resolvedAt;
    private LocalDateTime rejectedAt;

}