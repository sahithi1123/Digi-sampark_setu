package com.example.pmajay.dto;

import lombok.Data;
import com.fasterxml.jackson.annotation.JsonInclude;

@Data
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ProfileDTO {

    private Long id;
    private String email;
    private String role;

    private String name;
    private String phone;
    private String address;
    private String state;

    private String agencyName;
    private String agencyType;
    private String contactPerson;
    private String designation;
}
