package com.example.pmajay.dto;

import com.example.pmajay.model.RegionType;
import lombok.Data;

@Data
public class RegionDTO {

    private Long id;

    private String name;

    private RegionType regionType;

}
