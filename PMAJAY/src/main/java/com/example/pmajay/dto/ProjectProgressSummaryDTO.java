package com.example.pmajay.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.example.pmajay.model.AllocationStatus;

import lombok.Data;

@Data
public class ProjectProgressSummaryDTO {

    private Long allocationId;

    private String schemeName;

    private String projectName;

    private String agencyName;

    private String stateName;

    private String location;


    // Financial progress

    private BigDecimal allocatedAmount;

    private BigDecimal utilizedAmount;

    private BigDecimal remainingAmount;

    private BigDecimal financialProgressPercentage;


    // Physical progress

    private Integer physicalProgressPercentage;


    // Project details

    private LocalDate startDate;

    private LocalDate expectedEndDate;

    private AllocationStatus status;

}