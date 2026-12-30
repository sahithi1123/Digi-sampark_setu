package com.example.pmajay.dto;

import java.math.BigDecimal;

import com.example.pmajay.model.LoanStatus;

import lombok.Data;

@Data
public class LoanReviewDTO {

    private LoanStatus status;
    private BigDecimal approvedAmount;
    private String remarks;

}