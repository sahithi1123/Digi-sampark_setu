package com.example.pmajay.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.example.pmajay.model.ExpenseCategory;

import lombok.Data;

@Data
public class FundUtilizationRequestDTO {

    private Long allocationId;

    private String expenseTitle;

    private ExpenseCategory category;

    private BigDecimal amount;

    private LocalDate expenseDate;

    private String invoiceNumber;

    private String description;

}