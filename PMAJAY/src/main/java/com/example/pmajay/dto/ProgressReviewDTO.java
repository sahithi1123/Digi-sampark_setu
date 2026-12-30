package com.example.pmajay.dto;

import com.example.pmajay.model.ProgressStatus;

import lombok.Data;

@Data
public class ProgressReviewDTO {

    private ProgressStatus status;

    private String remarks;

}