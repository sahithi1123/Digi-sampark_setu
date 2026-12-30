package com.example.pmajay.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.example.pmajay.model.AllocationStatus;

import lombok.Data;

@Data
public class AllocationResponseDTO {

    private Long id;

    private Long schemeId;

    private String schemeName;

    private Long stateId;

    private String stateName;

    private Long agencyId;

    private String agencyName;

    private String projectName;

    private String workDescription;

    private String location;

    private BigDecimal allocatedAmount;

    private BigDecimal utilizedAmount;

    private BigDecimal remainingAmount;

    private LocalDate allocationDate;

    private LocalDate startDate;

    private LocalDate expectedEndDate;

    private AllocationStatus status;

}