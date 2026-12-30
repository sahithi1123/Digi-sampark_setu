package com.example.pmajay.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import lombok.Data;

@Data
public class AllocationUpdateDTO {

    private String projectName;

    private String workDescription;

    private String location;

    private BigDecimal allocatedAmount;

    private LocalDate startDate;

    private LocalDate expectedEndDate;

}