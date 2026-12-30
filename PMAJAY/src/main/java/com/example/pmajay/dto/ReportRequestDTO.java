package com.example.pmajay.dto;

import com.example.pmajay.model.ReportType;
import lombok.Data;

@Data
public class ReportRequestDTO {

    private Long allocationId;

    private ReportType reportType;

    private String details;

}