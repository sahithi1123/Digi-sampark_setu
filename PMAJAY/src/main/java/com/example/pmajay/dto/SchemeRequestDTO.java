package com.example.pmajay.dto;

import lombok.Data;

@Data
public class SchemeRequestDTO {

    private String name;
    private String description;
    private Double budget;
    private Double releasedAmount;

}