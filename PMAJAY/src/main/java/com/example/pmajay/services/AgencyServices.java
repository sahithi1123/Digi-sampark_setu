package com.example.pmajay.services;

import com.example.pmajay.dto.AgencyRequestDTO;
import com.example.pmajay.dto.AgencyUpdateDTO;
import com.example.pmajay.model.Agency;
import com.example.pmajay.model.Role;
import com.example.pmajay.model.State;
import com.example.pmajay.model.User;

import com.example.pmajay.repository.AgencyRepository;
import com.example.pmajay.repository.UserRepository;
import com.example.pmajay.repository.StateRepository;

import jakarta.servlet.http.HttpSession;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.example.pmajay.repository.SchemeAllocationRepository;
import com.example.pmajay.repository.ComplaintRepository;
import com.example.pmajay.repository.ReportSubmissionRepository;

import java.util.Locale;

@Service
public class AgencyServices {

    @Autowired
    AgencyRepository ar;

    @Autowired
    UserRepository ur;

    @Autowired
    StateRepository sr;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    HttpSession session;

    @Autowired
    private SchemeAllocationRepository allocationRepository;

    @Autowired
    private ComplaintRepository complaintRepository;

    @Autowired
    private ReportSubmissionRepository reportRepository;


    @Transactional
    public String registerAgency(AgencyRequestDTO dto) {

        // 1. Check logged-in user

        Long userId =
                (Long) session.getAttribute("loggedInId");

        if (userId == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please login first"
            );

        }


        // 2. Retrieve User

        User user = ur.findById(userId).orElse(null);

        if (user == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found"
            );

        }


        // 3. Verify State role

        if (user.getRole() != Role.STATE) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only State users can register agencies"
            );

        }


        // 4. Retrieve logged-in State

        State state = sr.findByUser_Id(userId).orElse(null);

        if (state == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "State account not found"
            );

        }


        // 5. Validate agency name

        if (dto.getAgencyName() == null ||
                dto.getAgencyName().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Agency name is required"
            );

        }


        // 6. Validate agency type

        if (dto.getAgencyType() == null ||
                dto.getAgencyType().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Agency type is required"
            );

        }


        // 7. Validate contact person

        if (dto.getContactPerson() == null ||
                dto.getContactPerson().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Contact person is required"
            );

        }


        // 8. Validate designation

        if (dto.getDesignation() == null ||
                dto.getDesignation().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Designation is required"
            );

        }


        // 9. Validate email

        if (dto.getEmail() == null ||
                dto.getEmail().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Email is required"
            );

        }

        String email = dto.getEmail()
                .trim()
                .toLowerCase(Locale.ROOT);

        String regex =
                "^[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+\\.)*(gov\\.in|nic\\.in)$";

        if (!email.matches(regex)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only official government emails are allowed"
            );

        }


        // 10. Check duplicate email

        if (ar.existsByEmailIgnoreCase(email) ||
                ur.findByEmail(email) != null) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already exists"
            );

        }


        // 11. Check duplicate agency name

        if (ar.existsByAgencyNameIgnoreCaseAndState_Id(
                dto.getAgencyName().trim(),
                state.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An agency with this name already exists in your region"
            );

        }


        // 12. Validate phone number

        if (dto.getPhone() == null ||
                !dto.getPhone().matches("^[6-9][0-9]{9}$")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Enter a valid 10-digit mobile number"
            );

        }


        // 13. Validate address

        if (dto.getAddress() == null ||
                dto.getAddress().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Agency address is required"
            );

        }


        // 14. Validate password

        if (dto.getPassword() == null ||
                dto.getPassword().length() < 8) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain at least 8 characters"
            );

        }

        if (dto.getPassword()
                .getBytes(java.nio.charset.StandardCharsets.UTF_8)
                .length > 72) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must not exceed 72 bytes"
            );

        }


        // 15. Encrypt password

        String hashedPassword =
                passwordEncoder.encode(dto.getPassword());


        // 16. Create User account

        User newUser = new User();

        newUser.setEmail(email);
        newUser.setPassword(hashedPassword);
        newUser.setRole(Role.AGENCY);

        ur.save(newUser);


        // 17. Create Agency

        Agency agency = new Agency();

        agency.setAgencyName(dto.getAgencyName().trim());
        agency.setAgencyType(dto.getAgencyType().trim());
        agency.setContactPerson(dto.getContactPerson().trim());
        agency.setDesignation(dto.getDesignation().trim());
        agency.setEmail(email);
        agency.setPhone(dto.getPhone());
        agency.setAddress(dto.getAddress().trim());
        agency.setPassword(hashedPassword);

        agency.setState(state);
        agency.setUser(newUser);

        ar.save(agency);


        return "Agency registered successfully";

    }

    @Transactional
    public String updateAgency(Long agencyId, AgencyUpdateDTO dto) {

        Long userId = (Long) session.getAttribute("loggedInId");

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
                    "Only State users can update agencies"
            );
        }

        State state = sr.findByUser_Id(userId).orElse(null);

        if (state == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "State account not found"
            );
        }

        Agency agency = ar.findById(agencyId).orElse(null);

        if (agency == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Agency not found"
            );
        }

        // Verify State ownership

        if (!agency.getState().getId().equals(state.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot update another State's agency"
            );
        }

        // Validate agency name

        if (dto.getAgencyName() == null ||
                dto.getAgencyName().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Agency name is required"
            );
        }

        // Validate duplicate agency name

        if (ar.existsByAgencyNameIgnoreCaseAndState_IdAndIdNot(
                dto.getAgencyName().trim(),
                state.getId(),
                agencyId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Agency name already exists in your region"
            );
        }

        // Validate agency type

        if (dto.getAgencyType() == null ||
                dto.getAgencyType().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Agency type is required"
            );
        }

        // Validate contact person

        if (dto.getContactPerson() == null ||
                dto.getContactPerson().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Contact person is required"
            );
        }

        // Validate designation

        if (dto.getDesignation() == null ||
                dto.getDesignation().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Designation is required"
            );
        }

        // Validate email

        if (dto.getEmail() == null ||
                dto.getEmail().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Email is required"
            );
        }

        String email = dto.getEmail()
                .trim()
                .toLowerCase(Locale.ROOT);

        String regex =
                "^[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+\\.)*(gov\\.in|nic\\.in)$";

        if (!email.matches(regex)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only official government emails are allowed"
            );
        }

        // Retrieve associated User account

        User agencyUser = agency.getUser();

        if (agencyUser == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Associated user account not found"
            );
        }

        // Check duplicate email in Agency table

        if (ar.existsByEmailIgnoreCaseAndIdNot(
                email, agencyId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already exists"
            );
        }

        // Check duplicate email across all users

        User existingUser = ur.findByEmail(email);

        if (existingUser != null &&
                !existingUser.getId().equals(agencyUser.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already exists"
            );
        }

        // Validate phone number

        if (dto.getPhone() == null ||
                !dto.getPhone().matches("^[6-9][0-9]{9}$")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Enter a valid 10-digit mobile number"
            );
        }

        // Validate address

        if (dto.getAddress() == null ||
                dto.getAddress().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Address is required"
            );
        }

        // Update Agency information

        agency.setAgencyName(dto.getAgencyName().trim());
        agency.setAgencyType(dto.getAgencyType().trim());
        agency.setContactPerson(dto.getContactPerson().trim());
        agency.setDesignation(dto.getDesignation().trim());
        agency.setEmail(email);
        agency.setPhone(dto.getPhone());
        agency.setAddress(dto.getAddress().trim());

        // Update User email

        agencyUser.setEmail(email);

        ur.save(agencyUser);
        ar.save(agency);

        return "Agency updated successfully";
    }


    @Transactional
    public String deleteAgency(Long agencyId) {

        // Check whether the user is logged in

        Long userId = (Long) session.getAttribute("loggedInId");

        if (userId == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please login first"
            );
        }

        // Retrieve logged-in user

        User user = ur.findById(userId).orElse(null);

        if (user == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found"
            );
        }

        // Verify user role

        if (user.getRole() != Role.STATE) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only State users can delete agencies"
            );
        }

        // Retrieve logged-in State

        State state = sr.findByUser_Id(userId).orElse(null);

        if (state == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "State account not found"
            );
        }

        // Retrieve agency

        Agency agency = ar.findById(agencyId).orElse(null);

        if (agency == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Agency not found"
            );
        }

        // Verify State ownership

        if (!agency.getState().getId().equals(state.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot delete another State's agency"
            );
        }

        // Check existing scheme allocations

        if (allocationRepository.existsByAgency_Id(agencyId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete agency with existing scheme allocations"
            );

        }

        // Check existing complaints

        if (complaintRepository.existsByAgency_Id(agencyId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete agency with existing complaints"
            );
        }

        // Check existing reports

        if (reportRepository.existsByAgency_Id(agencyId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete agency with submitted reports"
            );
        }

        // Retrieve associated login account

        User agencyUser = agency.getUser();

        if (agencyUser == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Associated user account not found"
            );
        }

        if (agencyUser.getRole() != Role.AGENCY) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Invalid associated user account"
            );
        }

        // Delete agency first

        ar.delete(agency);
        ar.flush();

        // Delete associated login account

        ur.delete(agencyUser);

        return "Agency deleted successfully";
    }

}