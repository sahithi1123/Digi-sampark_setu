package com.example.pmajay.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class LoanRequestDTO {

    private String loanType;
    private String purpose;
    private BigDecimal amount;

}