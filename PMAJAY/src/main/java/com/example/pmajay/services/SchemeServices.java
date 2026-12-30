
package com.example.pmajay.services;

import com.example.pmajay.dto.SchemeRequestDTO;
import com.example.pmajay.dto.SchemeResponseDTO;

import com.example.pmajay.dto.SchemeUpdateDTO;
import com.example.pmajay.model.Central;
import com.example.pmajay.model.Citizen;
import com.example.pmajay.model.Scheme;
import com.example.pmajay.model.State;
import com.example.pmajay.model.User;
import com.example.pmajay.model.Role;

import com.example.pmajay.repository.CentralRepository;
import com.example.pmajay.repository.CitizenRepository;
import com.example.pmajay.repository.SchemeRepository;
import com.example.pmajay.repository.StateRepository;
import com.example.pmajay.repository.UserRepository;

import jakarta.servlet.http.HttpSession;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.example.pmajay.repository.SchemeAllocationRepository;

import java.util.List;
import java.util.ArrayList;

@Service
public class SchemeServices {

    @Autowired
    SchemeRepository sr;

    @Autowired
    CentralRepository cr;

    @Autowired
    StateRepository stater;

    @Autowired
    UserRepository ur;

    @Autowired
    CitizenRepository citizenRepository;

    @Autowired
    HttpSession session;

    @Autowired
    SchemeAllocationRepository allocationRepository;


    // ADD SCHEME

    public String addScheme(SchemeRequestDTO dto, Long stateId) {

        // 1. Check whether user is logged in

        Long userId = (Long) session.getAttribute("loggedInId");

        if (userId == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please login first"
            );
        }

        // 2. Retrieve logged-in user

        User user = ur.findById(userId).orElse(null);

        if (user == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found"
            );
        }

        // 3. Verify Central role

        if (user.getRole() != Role.CENTRAL) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Central users can add schemes"
            );
        }

        // 4. Retrieve Central entity

        Central central = cr.findByUser_Id(userId).orElse(null);

        if (central == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Central account not found"
            );
        }

        // 5. Retrieve selected State or UT

        State state = stater.findById(stateId).orElse(null);

        if (state == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "State or Union Territory not found"
            );
        }

        // 6. Validate scheme details

        if (dto.getName() == null || dto.getName().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Scheme name is required"
            );
        }

        if (dto.getDescription() == null ||
                dto.getDescription().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Scheme description is required"
            );
        }

        if (dto.getBudget() == null ||
                !Double.isFinite(dto.getBudget()) ||
                dto.getBudget() <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Budget must be greater than zero"
            );
        }

        if (dto.getReleasedAmount() == null ||
                !Double.isFinite(dto.getReleasedAmount()) ||
                dto.getReleasedAmount() < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid released amount"
            );
        }

        if (dto.getReleasedAmount() > dto.getBudget()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Released amount cannot exceed total budget"
            );
        }

        // 7. Create Scheme entity

        Scheme scheme = new Scheme();

        scheme.setName(dto.getName().trim());
        scheme.setDescription(dto.getDescription().trim());
        scheme.setBudget(dto.getBudget());
        scheme.setReleasedAmount(dto.getReleasedAmount());

        scheme.setUtilizedAmount(0.0);
        scheme.setStatus("Active");

        scheme.setCentral(central);
        scheme.setState(state);

        if (sr.existsByNameIgnoreCaseAndState_Id(
                dto.getName().trim(), stateId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A scheme with this name already exists in the selected region"
            );
        }

        // 8. Save scheme

        sr.save(scheme);

        return "Scheme added successfully for " + state.getName();
    }



    // GET SCHEMES BASED ON USER ROLE

    public List<SchemeResponseDTO> getSchemes(Long stateId) {

        // 1. Check login session

        Long userId = (Long) session.getAttribute("loggedInId");

        if (userId == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please login first"
            );
        }

        // 2. Retrieve logged-in user

        User user = ur.findById(userId).orElse(null);

        if (user == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found"
            );
        }

        List<Scheme> schemes;


        // 3. CENTRAL ROLE

        if (user.getRole() == Role.CENTRAL) {

            if (stateId == null) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Please select a State or Union Territory"
                );
            }

            if (!stater.existsById(stateId)) {

                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Region not found"
                );
            }

            schemes = sr.findAllByState_Id(stateId);

        }


        // 4. STATE / UT ROLE

        else if (user.getRole() == Role.STATE) {

            State state = stater.findByUser_Id(userId)
                    .orElse(null);

            if (state == null) {

                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "State account not found"
                );
            }

            schemes = sr.findAllByState_Id(state.getId());

        }


        // 5. CITIZEN ROLE

        else if (user.getRole() == Role.CITIZEN) {

            Citizen citizen = citizenRepository
                    .findByUser_Id(userId)
                    .orElse(null);

            if (citizen == null) {

                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Citizen account not found"
                );
            }

            // Retrieve region selected during registration

            String citizenState = citizen.getCstate();

            if (citizenState == null ||
                    citizenState.isBlank()) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Citizen region is not available"
                );
            }

            // Find corresponding State or UT

            State state = stater.findByNameIgnoreCase(
                    citizenState.trim()
            );

            // Region administration is not registered yet

            if (state == null) {

                return new ArrayList<>();
            }

            // Retrieve schemes belonging to Citizen's region

            schemes = sr.findAllByState_Id(state.getId());

        }


        // 6. AGENCY ROLE

        else if (user.getRole() == Role.AGENCY) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_IMPLEMENTED,
                    "Scheme allocation functionality is pending"
            );

        }


        // 7. INVALID ROLE

        else {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Access denied"
            );

        }


        // 8. Convert Scheme entities into DTOs

        List<SchemeResponseDTO> result = new ArrayList<>();

        for (Scheme scheme : schemes) {

            // Citizens can view only active schemes

            if (user.getRole() == Role.CITIZEN &&
                    !"Active".equalsIgnoreCase(scheme.getStatus())) {

                continue;
            }

            result.add(convertToDTO(scheme));

        }

        return result;
    }



    // CONVERT SCHEME ENTITY INTO DTO

    private SchemeResponseDTO convertToDTO(Scheme scheme) {

        SchemeResponseDTO dto = new SchemeResponseDTO();

        dto.setId(scheme.getId());
        dto.setName(scheme.getName());
        dto.setDescription(scheme.getDescription());

        dto.setBudget(scheme.getBudget());
        dto.setReleasedAmount(scheme.getReleasedAmount());
        dto.setUtilizedAmount(scheme.getUtilizedAmount());

        dto.setStatus(scheme.getStatus());

        dto.setStateId(scheme.getState().getId());
        dto.setStateName(scheme.getState().getName());
        dto.setRegionType(scheme.getState().getRegionType());

        return dto;
    }

    @Transactional
    public String updateScheme(Long schemeId, SchemeUpdateDTO dto) {

        // 1. Check login session

        Long userId = (Long) session.getAttribute("loggedInId");

        if (userId == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please login first"
            );
        }

        // 2. Retrieve logged-in user

        User user = ur.findById(userId).orElse(null);

        if (user == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found"
            );
        }

        // 3. Verify Central role

        if (user.getRole() != Role.CENTRAL) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Central users can update schemes"
            );
        }

        // 4. Retrieve existing scheme

        Scheme scheme = sr.findById(schemeId).orElse(null);

        if (scheme == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Scheme not found"
            );
        }

        // 5. Validate scheme name

        if (dto.getName() == null || dto.getName().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Scheme name is required"
            );
        }

        if (sr.existsByNameIgnoreCaseAndState_IdAndIdNot(
                dto.getName().trim(),
                scheme.getState().getId(),
                schemeId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A scheme with this name already exists in the selected region"
            );
        }

        // 6. Validate description

        if (dto.getDescription() == null ||
                dto.getDescription().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Scheme description is required"
            );
        }

        // 7. Validate budget

        if (dto.getBudget() == null ||
                !Double.isFinite(dto.getBudget()) ||
                dto.getBudget() <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Budget must be greater than zero"
            );
        }

        // 8. Validate released amount

        if (dto.getReleasedAmount() == null ||
                !Double.isFinite(dto.getReleasedAmount()) ||
                dto.getReleasedAmount() < 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid released amount"
            );
        }

        if (dto.getReleasedAmount() > dto.getBudget()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Released amount cannot exceed total budget"
            );
        }

        // Prevent reduction of already released funds

        if (dto.getReleasedAmount() < scheme.getReleasedAmount()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Previously released funds cannot be reduced"
            );
        }

        // Released amount must not be below utilized amount

        if (dto.getReleasedAmount() < scheme.getUtilizedAmount()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Released amount cannot be less than utilized amount"
            );
        }

        // 9. Validate status

        if (dto.getStatus() == null ||
                !List.of("Active", "Inactive", "Pending", "Completed")
                        .contains(dto.getStatus())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid scheme status"
            );
        }

        // 10. Update scheme details

        scheme.setName(dto.getName().trim());
        scheme.setDescription(dto.getDescription().trim());
        scheme.setBudget(dto.getBudget());
        scheme.setReleasedAmount(dto.getReleasedAmount());
        scheme.setStatus(dto.getStatus());

        // 11. Save updated scheme

        sr.save(scheme);

        return "Scheme updated successfully";
    }

    @Transactional
    public String deleteScheme(Long schemeId) {

        // 1. Check login session

        Long userId = (Long) session.getAttribute("loggedInId");

        if (userId == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please login first"
            );
        }

        // 2. Retrieve logged-in user

        User user = ur.findById(userId).orElse(null);

        if (user == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found"
            );
        }

        // 3. Verify Central role

        if (user.getRole() != Role.CENTRAL) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Central users can delete schemes"
            );
        }

        // 4. Retrieve scheme

        Scheme scheme = sr.findById(schemeId).orElse(null);

        if (scheme == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Scheme not found"
            );
        }

        // 5. Check released funds

        if (scheme.getReleasedAmount() == null ||
                scheme.getReleasedAmount() != 0) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete a scheme with released funds"
            );
        }

        // 6. Check utilized funds

        if (scheme.getUtilizedAmount() == null ||
                scheme.getUtilizedAmount() != 0) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete a scheme with utilized funds"
            );
        }

        // 7. Check associated complaints

        if (scheme.getComplaints() != null &&
                !scheme.getComplaints().isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete a scheme with associated complaints"
            );
        }

        // 8. Check associated allocations

        if (allocationRepository.existsByScheme_Id(schemeId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete a scheme allocated to agencies"
            );
        }

        // 9. Delete scheme

        sr.delete(scheme);

        return "Scheme deleted successfully";
    }

}
