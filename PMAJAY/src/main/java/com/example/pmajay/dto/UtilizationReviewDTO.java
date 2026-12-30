package com.example.pmajay.dto;

import com.example.pmajay.model.UtilizationStatus;

import lombok.Data;

@Data
public class UtilizationReviewDTO {

    private UtilizationStatus status;

    private String remarks;

}