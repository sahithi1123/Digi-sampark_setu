package com.example.pmajay.dto;

import lombok.Data;

@Data
public class AgencyResponseDTO {

    private Long id;
    private String agencyName;
    private String agencyType;
    private String contactPerson;
    private String designation;
    private String email;
    private String phone;
    private String address;

    private Long stateId;
    private String stateName;

}