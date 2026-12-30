package com.example.pmajay.services;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import com.example.pmajay.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import com.example.pmajay.dto.AllocationUpdateDTO;
import org.springframework.web.server.ResponseStatusException;

import com.example.pmajay.dto.AllocationRequestDTO;
import com.example.pmajay.dto.AllocationResponseDTO;
import com.example.pmajay.dto.SchemeFundSummaryDTO;

import com.example.pmajay.model.Agency;
import com.example.pmajay.model.AllocationStatus;
import com.example.pmajay.model.Role;
import com.example.pmajay.model.Scheme;
import com.example.pmajay.model.SchemeAllocation;
import com.example.pmajay.model.State;
import com.example.pmajay.model.User;

import jakarta.servlet.http.HttpSession;

@Service
public class SchemeAllocationServices {

    @Autowired
    private SchemeAllocationRepository allocationRepository;

    @Autowired
    private SchemeRepository schemeRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private StateRepository stateRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private FundUtilizationRepository fundUtilizationRepository;

    @Autowired
    private HttpSession session;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private ProjectProgressRepository projectProgressRepository;


    // Get logged-in user

    private User getLoggedInUser() {

        Long userId =
                (Long) session.getAttribute("loggedInId");

        if (userId == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please login first"
            );

        }

        User user = userRepository
                .findById(userId)
                .orElse(null);

        if (user == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "User not found"
            );

        }

        return user;

    }


    // Get logged-in State

    private State getLoggedInState() {

        User user = getLoggedInUser();

        if (user.getRole() != Role.STATE) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only State users can perform this operation"
            );

        }

        State state = stateRepository
                .findByUser_Id(user.getId())
                .orElse(null);

        if (state == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "State account not found"
            );

        }

        return state;

    }


    // Allocate scheme to agency

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public AllocationResponseDTO allocateScheme(
            AllocationRequestDTO dto) {

        State state = getLoggedInState();


        // Validate scheme and agency IDs

        if (dto.getSchemeId() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Scheme is required"
            );

        }

        if (dto.getAgencyId() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Agency is required"
            );

        }


        // Retrieve scheme with transaction lock

        Scheme scheme = schemeRepository
                .findByIdForUpdate(dto.getSchemeId())
                .orElse(null);

        if (scheme == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Scheme not found"
            );

        }


        entityManager.refresh(scheme, LockModeType.PESSIMISTIC_WRITE);

        // Verify scheme ownership

        if (!scheme.getState().getId()
                .equals(state.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This scheme does not belong to your State"
            );

        }


        // Check scheme status

        if (!"Active".equalsIgnoreCase(scheme.getStatus())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only active schemes can be allocated"
            );

        }


        // Retrieve agency

        Agency agency = agencyRepository
                .findById(dto.getAgencyId())
                .orElse(null);

        if (agency == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Agency not found"
            );

        }


        // Verify agency ownership

        if (!agency.getState().getId()
                .equals(state.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This agency does not belong to your State"
            );

        }


        // Prevent duplicate allocations

        if (allocationRepository
                .existsByScheme_IdAndAgency_Id(
                        scheme.getId(),
                        agency.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This scheme is already allocated to this agency"
            );

        }


        // Validate project name

        if (dto.getProjectName() == null ||
                dto.getProjectName().isBlank() ||
                dto.getProjectName().trim().length() > 255) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Enter a valid project name (maximum 255 characters)"
            );

        }


        // Validate work description

        if (dto.getWorkDescription() == null ||
                dto.getWorkDescription().isBlank() ||
                dto.getWorkDescription().trim().length() > 2000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Enter a valid work description (maximum 2000 characters)"
            );

        }


        // Validate location

        if (dto.getLocation() == null ||
                dto.getLocation().isBlank() ||
                dto.getLocation().trim().length() > 255) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Enter a valid project location"
            );

        }


        // Validate dates

        if (dto.getStartDate() == null ||
                dto.getExpectedEndDate() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Start date and expected end date are required"
            );

        }

        if (dto.getStartDate().isBefore(LocalDate.now())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Start date cannot be in the past"
            );

        }

        if (dto.getExpectedEndDate()
                .isBefore(dto.getStartDate())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Expected end date cannot be before start date"
            );

        }


        // Validate allocation amount

        BigDecimal amount = dto.getAllocatedAmount();

        if (amount == null ||
                amount.compareTo(BigDecimal.ZERO) <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Allocation amount must be greater than zero"
            );

        }

        try {

            amount = amount.setScale(
                    2,
                    RoundingMode.UNNECESSARY
            );

        } catch (ArithmeticException e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Amount cannot have more than two decimal places"
            );

        }

        if (amount.precision() > 19) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Allocation amount is too large"
            );

        }


        // Check released funds

        if (scheme.getReleasedAmount() == null ||
                !Double.isFinite(scheme.getReleasedAmount()) ||
                scheme.getReleasedAmount() < 0) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Scheme has invalid released funds"
            );

        }

        BigDecimal releasedAmount = BigDecimal.valueOf(
                scheme.getReleasedAmount()
        );


        // Calculate allocated funds

        BigDecimal totalAllocated =
                allocationRepository.getTotalAllocatedAmount(
                        scheme.getId()
                );


        // Calculate available funds

        BigDecimal availableAmount =
                releasedAmount.subtract(totalAllocated);


        // Check sufficient funds

        if (amount.compareTo(availableAmount) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Insufficient funds. Available amount: Rs. "
                            + availableAmount.toPlainString()
            );

        }


        // Create allocation

        SchemeAllocation allocation =
                new SchemeAllocation();

        allocation.setScheme(scheme);

        allocation.setState(state);

        allocation.setAgency(agency);

        allocation.setProjectName(
                dto.getProjectName().trim()
        );

        allocation.setWorkDescription(
                dto.getWorkDescription().trim()
        );

        allocation.setLocation(
                dto.getLocation().trim()
        );

        allocation.setFundReleased(amount);

        allocation.setFundUtilized(
                BigDecimal.ZERO.setScale(2)
        );

        allocation.setAllocationDate(
                LocalDate.now()
        );

        allocation.setStartDate(
                dto.getStartDate()
        );

        allocation.setExpectedEndDate(
                dto.getExpectedEndDate()
        );

        allocation.setStatus(
                AllocationStatus.ASSIGNED
        );


        // Save allocation

        SchemeAllocation savedAllocation =
                allocationRepository.save(allocation);

        return convertToDTO(savedAllocation);

    }


    // Get scheme financial summary

    @Transactional(readOnly = true)
    public SchemeFundSummaryDTO getFundSummary(
            Long schemeId) {

        State state = getLoggedInState();

        Scheme scheme = schemeRepository
                .findById(schemeId)
                .orElse(null);

        if (scheme == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Scheme not found"
            );

        }

        if (!scheme.getState().getId()
                .equals(state.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This scheme does not belong to your State"
            );

        }

        if (scheme.getBudget() == null ||
                scheme.getReleasedAmount() == null ||
                !Double.isFinite(scheme.getBudget()) ||
                !Double.isFinite(scheme.getReleasedAmount())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Invalid scheme financial details"
            );

        }

        BigDecimal totalBudget =
                BigDecimal.valueOf(scheme.getBudget());

        BigDecimal releasedAmount =
                BigDecimal.valueOf(scheme.getReleasedAmount());

        BigDecimal allocatedAmount =
                allocationRepository
                        .getTotalAllocatedAmount(schemeId);

        BigDecimal utilizedAmount =
                allocationRepository
                        .getTotalUtilizedAmount(schemeId);

        BigDecimal availableAmount =
                releasedAmount.subtract(allocatedAmount);


        SchemeFundSummaryDTO dto =
                new SchemeFundSummaryDTO();

        dto.setSchemeId(scheme.getId());

        dto.setSchemeName(scheme.getName());

        dto.setTotalBudget(totalBudget);

        dto.setReleasedAmount(releasedAmount);

        dto.setAllocatedAmount(allocatedAmount);

        dto.setUtilizedAmount(utilizedAmount);

        dto.setAvailableAmount(availableAmount);

        return dto;

    }


    // Get all allocations belonging to logged-in State

    @Transactional(readOnly = true)
    public List<AllocationResponseDTO> getStateAllocations() {

        State state = getLoggedInState();

        List<SchemeAllocation> allocations =
                allocationRepository
                        .findAllByState_Id(state.getId());

        List<AllocationResponseDTO> response =
                new ArrayList<>();

        for (SchemeAllocation allocation : allocations) {

            response.add(convertToDTO(allocation));

        }

        return response;

    }


    // Get allocations belonging to logged-in Agency

    @Transactional(readOnly = true)
    public List<AllocationResponseDTO> getAgencyAllocations() {

        User user = getLoggedInUser();

        if (user.getRole() != Role.AGENCY) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Agency users can access this operation"
            );

        }

        Agency agency = agencyRepository
                .findByUser_Id(user.getId())
                .orElse(null);

        if (agency == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Agency account not found"
            );

        }

        List<SchemeAllocation> allocations =
                allocationRepository
                        .findAllByAgency_Id(agency.getId());

        List<AllocationResponseDTO> response =
                new ArrayList<>();

        for (SchemeAllocation allocation : allocations) {

            response.add(convertToDTO(allocation));

        }

        return response;

    }


    // Lock scheme first, then allocation, for all financial writes.
    private SchemeAllocation getStateAllocationForUpdate(Long allocationId, State state) {
        SchemeAllocation existing = allocationRepository.findById(allocationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Allocation not found"));
        if (!existing.getState().getId().equals(state.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This allocation does not belong to your State");
        }
        Scheme scheme = schemeRepository.findByIdForUpdate(existing.getScheme().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Scheme not found"));
        entityManager.refresh(scheme, LockModeType.PESSIMISTIC_WRITE);
        SchemeAllocation allocation = allocationRepository.findByIdForUpdate(allocationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Allocation not found"));
        entityManager.refresh(allocation, LockModeType.PESSIMISTIC_WRITE);
        if (!allocation.getState().getId().equals(state.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This allocation does not belong to your State");
        }
        return allocation;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public AllocationResponseDTO updateAllocation(Long allocationId, AllocationUpdateDTO dto) {
        State state = getLoggedInState();
        SchemeAllocation allocation = getStateAllocationForUpdate(allocationId, state);
        if (allocation.getStatus() == AllocationStatus.CANCELLED ||
                allocation.getStatus() == AllocationStatus.COMPLETED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Completed or cancelled allocations cannot be updated");
        }
        Scheme scheme = allocation.getScheme();
        if (!"Active".equalsIgnoreCase(scheme.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only active scheme allocations can be updated");
        }
        if (dto.getProjectName() == null || dto.getProjectName().isBlank() || dto.getProjectName().trim().length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid project name");
        }
        if (dto.getWorkDescription() == null || dto.getWorkDescription().isBlank() || dto.getWorkDescription().trim().length() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid work description");
        }
        if (dto.getLocation() == null || dto.getLocation().isBlank() || dto.getLocation().trim().length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid project location");
        }
        if (dto.getStartDate() == null || dto.getExpectedEndDate() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Project dates are required");
        }
        if (dto.getExpectedEndDate().isBefore(dto.getStartDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Expected end date cannot be before start date");
        }
        if (!dto.getStartDate().equals(allocation.getStartDate())) {
            if (allocation.getStatus() == AllocationStatus.IN_PROGRESS) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Start date cannot be changed after implementation begins");
            }
            if (dto.getStartDate().isBefore(LocalDate.now())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "New start date cannot be in the past");
            }
        }
        BigDecimal newAmount = dto.getAllocatedAmount();
        if (newAmount == null || newAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Allocation amount must be greater than zero");
        }
        try {
            newAmount = newAmount.setScale(2, RoundingMode.UNNECESSARY);
        } catch (ArithmeticException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amount cannot have more than two decimal places");
        }
        if (newAmount.precision() > 19) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Allocation amount is too large");
        }
        BigDecimal oldAmount = allocation.getFundReleased();
        if (newAmount.compareTo(oldAmount) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Allocated funds cannot be reduced");
        }
        BigDecimal additionalAmount = newAmount.subtract(oldAmount);
        if (scheme.getReleasedAmount() == null || !Double.isFinite(scheme.getReleasedAmount()) || scheme.getReleasedAmount() < 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Invalid scheme released funds");
        }
        BigDecimal availableAmount = BigDecimal.valueOf(scheme.getReleasedAmount())
                .subtract(allocationRepository.getTotalAllocatedAmount(scheme.getId()));
        if (additionalAmount.compareTo(availableAmount) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Insufficient funds. Available amount: Rs. " + availableAmount.toPlainString());
        }
        allocation.setProjectName(dto.getProjectName().trim());
        allocation.setWorkDescription(dto.getWorkDescription().trim());
        allocation.setLocation(dto.getLocation().trim());
        allocation.setStartDate(dto.getStartDate());
        allocation.setExpectedEndDate(dto.getExpectedEndDate());
        allocation.setFundReleased(newAmount);
        return convertToDTO(allocationRepository.save(allocation));
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public String cancelAllocation(Long allocationId) {
        State state = getLoggedInState();
        SchemeAllocation allocation = getStateAllocationForUpdate(allocationId, state);
        if (allocation.getStatus() == AllocationStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Allocation is already cancelled");
        }
        if (allocation.getStatus() != AllocationStatus.ASSIGNED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only assigned allocations can be cancelled");
        }
        if (allocation.getFundUtilized().compareTo(BigDecimal.ZERO) != 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot cancel an allocation with utilized funds");
        }
        if (fundUtilizationRepository
                .existsByAllocation_Id(allocationId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot cancel allocation because expenditure records exist"
            );
        }
        if (projectProgressRepository.existsByAllocation_Id(allocationId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot cancel allocation because progress records exist"
            );
        }
        allocation.setStatus(AllocationStatus.CANCELLED);
        allocationRepository.save(allocation);
        return "Allocation cancelled successfully";
    }

    // Convert entity to DTO

    private AllocationResponseDTO convertToDTO(
            SchemeAllocation allocation) {

        AllocationResponseDTO dto =
                new AllocationResponseDTO();

        dto.setId(allocation.getId());

        dto.setSchemeId(
                allocation.getScheme().getId()
        );

        dto.setSchemeName(
                allocation.getScheme().getName()
        );

        dto.setStateId(
                allocation.getState().getId()
        );

        dto.setStateName(
                allocation.getState().getName()
        );

        dto.setAgencyId(
                allocation.getAgency().getId()
        );

        dto.setAgencyName(
                allocation.getAgency().getAgencyName()
        );

        dto.setProjectName(
                allocation.getProjectName()
        );

        dto.setWorkDescription(
                allocation.getWorkDescription()
        );

        dto.setLocation(
                allocation.getLocation()
        );

        dto.setAllocatedAmount(
                allocation.getFundReleased()
        );

        dto.setUtilizedAmount(
                allocation.getFundUtilized()
        );

        if (allocation.getStatus() ==
                AllocationStatus.CANCELLED) {

            dto.setRemainingAmount(BigDecimal.ZERO);

        } else {

            dto.setRemainingAmount(
                    allocation.getFundReleased()
                            .subtract(
                                    allocation.getFundUtilized()
                            )
            );

        }

        dto.setAllocationDate(
                allocation.getAllocationDate()
        );

        dto.setStartDate(
                allocation.getStartDate()
        );

        dto.setExpectedEndDate(
                allocation.getExpectedEndDate()
        );

        dto.setStatus(
                allocation.getStatus()
        );

        return dto;

    }

}
