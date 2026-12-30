package com.example.pmajay.services;

import com.example.pmajay.dto.AgencyResponseDTO;
import com.example.pmajay.dto.RegionDTO;
import com.example.pmajay.model.*;
import com.example.pmajay.repository.AgencyRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import com.example.pmajay.repository.StateRepository;
import com.example.pmajay.repository.UserRepository;

import jakarta.servlet.http.HttpSession;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;

@Service
public class StateServices {
    @Autowired
    StateRepository sr;
  
    @Autowired
    UserRepository ur;

    @Autowired
    private BCryptPasswordEncoder passwordEncoder;

    @Autowired
    HttpSession session;

    @Autowired
    AgencyRepository ar;

    public String registerState(State state) {
        String email=state.getEmail();
        State existState = sr.findByEmail(state.getEmail());
        User existUser=ur.findByEmail(state.getEmail());
        if (existUser != null || existState !=null) {
            return "Email already exists";
        }
        if (!email.matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.(gov\\.in|nic\\.in)$")) {
            return "Only official government emails are allowed.";
        }
        if (state.getRegionType() == null) {
            return "Please select State or Union Territory";
        }

        if (state.getName() == null || state.getName().isBlank()) {
            return "Please select a region";
        }
        String hashedPassword = passwordEncoder.encode(state.getPassword());
        state.setPassword(hashedPassword);
        User u=new User();
        u.setEmail(state.getEmail());
        u.setPassword(hashedPassword);
        u.setRole(Role.STATE);
        ur.save(u);
        state.setUser(u);
        sr.save(state);
        return "Registered Successfully";
    }

    public List<AgencyResponseDTO> agencies() {

        Long userId =
                (Long) session.getAttribute("loggedInId");

        if (userId == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please login first"
            );

        }

        User user = ur.findById(userId).orElse(null);

        if (user == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found"
            );

        }

        if (user.getRole() != Role.STATE) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only State users can access agencies"
            );

        }

        State state = sr.findByUser_Id(userId).orElse(null);

        if (state == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "State account not found"
            );

        }

        List<Agency> agencies = ar.findByState(state);

        List<AgencyResponseDTO> result = new ArrayList<>();

        for (Agency agency : agencies) {

            AgencyResponseDTO dto = new AgencyResponseDTO();

            dto.setId(agency.getId());
            dto.setAgencyName(agency.getAgencyName());
            dto.setAgencyType(agency.getAgencyType());
            dto.setContactPerson(agency.getContactPerson());
            dto.setDesignation(agency.getDesignation());
            dto.setEmail(agency.getEmail());
            dto.setPhone(agency.getPhone());
            dto.setAddress(agency.getAddress());

            dto.setStateId(state.getId());
            dto.setStateName(state.getName());

            result.add(dto);

        }

        return result;

    }

    public List<RegionDTO> getRegions(RegionType type) {

        Long userId = (Long) session.getAttribute("loggedInId");

        if (userId == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please login first"
            );
        }

        User user = ur.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User not found"
                ));

        if (user.getRole() != Role.CENTRAL) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Central users can access this feature"
            );
        }

        List<State> regions = sr.findByRegionType(type);

        List<RegionDTO> result = new ArrayList<>();

        for (State state : regions) {

            RegionDTO dto = new RegionDTO();

            dto.setId(state.getId());
            dto.setName(state.getName());
            dto.setRegionType(state.getRegionType());

            result.add(dto);
        }

        return result;
    }
}
