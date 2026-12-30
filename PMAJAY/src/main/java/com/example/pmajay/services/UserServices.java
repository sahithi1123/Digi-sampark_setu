 package com.example.pmajay.services;

 import com.example.pmajay.dto.ProfileDTO;
 import com.example.pmajay.model.*;
 import com.example.pmajay.repository.AgencyRepository;
 import com.example.pmajay.repository.CitizenRepository;
 import com.example.pmajay.repository.StateRepository;
 import org.springframework.beans.factory.annotation.Autowired;
 import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
 import org.springframework.stereotype.Service;

 import com.example.pmajay.repository.UserRepository;

 import jakarta.servlet.http.HttpSession;

 import java.util.Optional;

 @Service
 public class UserServices {
      @Autowired
      UserRepository ur;

      @Autowired
      StateRepository sr;

      @Autowired
      AgencyRepository ar;

      @Autowired
      CitizenRepository cr;
    
      @Autowired
      private BCryptPasswordEncoder passwordEncoder;

      @Autowired
      private HttpSession session;

     public ProfileDTO profile(Long id){
         User user = ur.findById(id)
                 .orElseThrow(() -> new RuntimeException("User not found"));
         Role role = user.getRole();
         ProfileDTO dto=new ProfileDTO();
         dto.setId(user.getId());
         dto.setEmail(user.getEmail());
         dto.setRole(user.getRole().name());
         if(role.equals(Role.CENTRAL)){
                // no additional details
         }
         else if(role.equals(Role.STATE)){
             State state = sr.findByUser_Id(id)
                     .orElseThrow(() ->
                             new RuntimeException("State not found"));
             dto.setState(state.getName());
         }
         else if(role.equals(Role.AGENCY)){
             Agency agency = ar.findByUser_Id(id)
                     .orElseThrow(() ->
                             new RuntimeException("Agency not found"));
             dto.setAgencyName(agency.getAgencyName());
             dto.setAgencyType(agency.getAgencyType());
             dto.setContactPerson(agency.getContactPerson());
             dto.setDesignation(agency.getDesignation());
             dto.setPhone(agency.getPhone());
             dto.setAddress(agency.getAddress());
             dto.setState(agency.getState().getName());
         }
         else if(role.equals(Role.CITIZEN)){
             Citizen citizen = cr.findByUser_Id(id)
                     .orElseThrow(() ->
                             new RuntimeException("Citizen not found"));

             dto.setName(citizen.getName());
             dto.setPhone(citizen.getPhone());
             dto.setAddress(citizen.getAddress());
             dto.setState(citizen.getCstate());
         }
         return dto;
     }
 }
