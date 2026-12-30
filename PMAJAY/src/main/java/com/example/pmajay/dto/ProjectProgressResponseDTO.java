package com.example.pmajay.dto;

import java.time.LocalDateTime;

import com.example.pmajay.model.ProgressStatus;

import lombok.Data;

@Data
public class ProjectProgressResponseDTO {

    private Long id;

    private Long allocationId;

    private Long schemeId;

    private String schemeName;

    private String projectName;

    private Long agencyId;

    private String agencyName;

    private Long stateId;

    private String stateName;


    // Progress details

    private Integer progressPercentage;

    private Integer approvedProgressPercentage;

    private String workCompleted;

    private String challenges;


    // Supporting photo

    private String photoName;

    private String photoUrl;


    // Verification details

    private ProgressStatus status;

    private LocalDateTime submittedDate;

    private LocalDateTime reviewedDate;

    private String reviewedBy;

    private String remarks;

}