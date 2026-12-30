package com.example.pmajay.dto;

import lombok.Data;

@Data
public class ProjectProgressRequestDTO {

    private Long allocationId;

    private Integer progressPercentage;

    private String workCompleted;

    private String challenges;

}