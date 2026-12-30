package com.example.pmajay.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class AllocationFundSummaryDTO {

    private Long allocationId;

    private String schemeName;

    private String projectName;

    private BigDecimal allocatedAmount;

    private BigDecimal approvedAmount;

    private BigDecimal pendingAmount;

    private BigDecimal rejectedAmount;

    private BigDecimal availableAmount;

}