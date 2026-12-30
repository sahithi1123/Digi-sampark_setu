package com.example.pmajay.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.example.pmajay.model.LoanStatus;

import lombok.Data;

@Data
public class LoanResponseDTO {

    private Long id;

    private String loanType;
    private String purpose;

    private BigDecimal amount;
    private BigDecimal approvedAmount;

    private LoanStatus status;

    private String remarks;

    private Long stateId;
    private String stateName;

    private Long centralId;
    private String centralEmail;

    private LocalDateTime createdAt;
    private LocalDateTime reviewedAt;
    private LocalDateTime releasedAt;

}