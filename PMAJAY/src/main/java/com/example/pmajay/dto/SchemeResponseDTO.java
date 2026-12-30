package com.example.pmajay.dto;

import com.example.pmajay.model.RegionType;
import lombok.Data;

@Data
public class SchemeResponseDTO {

    private Long id;

    private String name;
    private String description;

    private Double budget;
    private Double releasedAmount;
    private Double utilizedAmount;

    private String status;

    private Long stateId;
    private String stateName;
    private RegionType regionType;

}