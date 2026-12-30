package com.example.pmajay.dto;

import com.example.pmajay.model.ComplaintStatus;
import lombok.Data;

@Data
public class ComplaintReviewDTO {

    private ComplaintStatus status;
    private String remarks;

}