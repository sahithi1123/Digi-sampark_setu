package com.example.pmajay.dto;

import com.example.pmajay.model.ReportStatus;
import lombok.Data;

@Data
public class ReportReviewDTO {

    private ReportStatus status;

    private String remarks;

}