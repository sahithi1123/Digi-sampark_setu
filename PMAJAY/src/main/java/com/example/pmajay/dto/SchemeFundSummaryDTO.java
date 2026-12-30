package com.example.pmajay.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class SchemeFundSummaryDTO {

    private Long schemeId;

    private String schemeName;

    private BigDecimal totalBudget;

    private BigDecimal releasedAmount;

    private BigDecimal allocatedAmount;

    private BigDecimal utilizedAmount;

    private BigDecimal availableAmount;

}