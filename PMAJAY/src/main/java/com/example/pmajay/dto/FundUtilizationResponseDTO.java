package com.example.pmajay.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.example.pmajay.model.ExpenseCategory;
import com.example.pmajay.model.UtilizationStatus;

import lombok.Data;

@Data
public class FundUtilizationResponseDTO {

    private Long id;

    private Long allocationId;

    private Long schemeId;

    private String schemeName;

    private String projectName;

    private Long agencyId;

    private String agencyName;

    private Long stateId;

    private String stateName;


    // Expense details

    private String expenseTitle;

    private ExpenseCategory category;

    private BigDecimal amount;

    private LocalDate expenseDate;

    private String invoiceNumber;

    private String description;


    // Document details

    private String documentName;

    private String documentUrl;


    // Verification details

    private UtilizationStatus status;

    private LocalDateTime submittedDate;

    private LocalDateTime reviewedDate;

    private String reviewedBy;

    private String remarks;

}