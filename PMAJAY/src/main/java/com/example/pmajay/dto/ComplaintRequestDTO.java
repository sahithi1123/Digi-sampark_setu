package com.example.pmajay.dto;

import com.example.pmajay.model.ComplaintCategory;
import lombok.Data;

@Data
public class ComplaintRequestDTO {

    private Long schemeId;
    private Long allocationId;

    private String subject;
    private String description;
    private String location;

    private ComplaintCategory category;

}