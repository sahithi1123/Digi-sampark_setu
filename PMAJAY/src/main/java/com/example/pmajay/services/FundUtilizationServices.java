package com.example.pmajay.services;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.example.pmajay.dto.*;
import com.example.pmajay.model.*;
import com.example.pmajay.repository.*;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.servlet.http.HttpSession;

@Service
public class FundUtilizationServices {

    @Autowired
    private FundUtilizationRepository fundUtilizationRepository;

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
    private FileStorageService fileStorageService;

    @Autowired
    private HttpSession session;

    @Autowired
    private EntityManager entityManager;


    // Retrieve logged-in user

    private User getLoggedInUser() {

        Long userId = (Long) session.getAttribute("loggedInId");

        if (userId == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please login first"
            );
        }

        return userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User not found"
                ));
    }


    // Retrieve logged-in Agency

    private Agency getLoggedInAgency() {

        User user = getLoggedInUser();

        if (user.getRole() != Role.AGENCY) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Agency users can perform this operation"
            );
        }

        return agencyRepository.findByUser_Id(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Agency not found"
                ));
    }


    // Retrieve logged-in State

    private State getLoggedInState() {

        User user = getLoggedInUser();

        if (user.getRole() != Role.STATE) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only State users can perform this operation"
            );
        }

        return stateRepository.findByUser_Id(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "State not found"
                ));
    }


    // Retrieve allocation

    private SchemeAllocation getAllocation(Long allocationId) {

        if (allocationId == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Allocation ID is required"
            );
        }

        return allocationRepository.findById(allocationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Allocation not found"
                ));
    }


    // Lock scheme and allocation before financial changes

    private SchemeAllocation lockAllocation(Long allocationId) {

        SchemeAllocation existing = getAllocation(allocationId);

        Scheme scheme = schemeRepository
                .findByIdForUpdate(existing.getScheme().getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Scheme not found"
                ));

        entityManager.refresh(
                scheme,
                LockModeType.PESSIMISTIC_WRITE
        );

        SchemeAllocation allocation = allocationRepository
                .findByIdForUpdate(allocationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Allocation not found"
                ));

        entityManager.refresh(
                allocation,
                LockModeType.PESSIMISTIC_WRITE
        );

        return allocation;
    }


    // Validate required text fields

    private String validateText(
            String value,
            String fieldName,
            int maxLength
    ) {

        if (value == null || value.isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    fieldName + " is required"
            );
        }

        value = value.trim();

        if (value.length() > maxLength) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    fieldName + " must not exceed "
                            + maxLength + " characters"
            );
        }

        return value;
    }


    // Validate expenditure amount

    private BigDecimal validateAmount(BigDecimal amount) {

        if (amount == null ||
                amount.compareTo(BigDecimal.ZERO) <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Expense amount must be greater than zero"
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
                    "Amount must contain at most two decimal places"
            );
        }

        if (amount.precision() > 19) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Expense amount is too large"
            );
        }

        return amount;
    }


    // Calculate expenditure based on status

    private BigDecimal getTotalAmount(
            Long allocationId,
            UtilizationStatus status
    ) {

        BigDecimal amount = fundUtilizationRepository
                .getTotalAmountByStatus(allocationId, status);

        return amount == null ? BigDecimal.ZERO : amount;
    }


    // Calculate available funds

    private BigDecimal getAvailableAmount(
            SchemeAllocation allocation
    ) {

        BigDecimal approvedAmount = getTotalAmount(
                allocation.getId(),
                UtilizationStatus.APPROVED
        );

        BigDecimal pendingAmount = getTotalAmount(
                allocation.getId(),
                UtilizationStatus.PENDING
        );

        return allocation.getFundReleased()
                .subtract(approvedAmount)
                .subtract(pendingAmount);
    }


    // Submit expenditure - Agency

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public FundUtilizationResponseDTO submitExpenditure(
            FundUtilizationRequestDTO dto,
            MultipartFile document
    ) {

        Agency agency = getLoggedInAgency();

        SchemeAllocation existing =
                getAllocation(dto.getAllocationId());

        if (!existing.getAgency().getId()
                .equals(agency.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This allocation does not belong to your Agency"
            );
        }

        SchemeAllocation allocation =
                lockAllocation(dto.getAllocationId());

        if (!allocation.getAgency().getId()
                .equals(agency.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This allocation does not belong to your Agency"
            );
        }

        if (allocation.getStatus() != AllocationStatus.ASSIGNED &&
                allocation.getStatus() != AllocationStatus.IN_PROGRESS) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Expenditure cannot be submitted for this allocation"
            );
        }


        String expenseTitle = validateText(
                dto.getExpenseTitle(),
                "Expense title",
                255
        );

        String invoiceNumber = validateText(
                dto.getInvoiceNumber(),
                "Invoice number",
                255
        );

        String description = validateText(
                dto.getDescription(),
                "Description",
                2000
        );

        if (dto.getCategory() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Expense category is required"
            );
        }

        BigDecimal amount = validateAmount(dto.getAmount());


        // Validate expense date

        if (dto.getExpenseDate() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Expense date is required"
            );
        }

        if (dto.getExpenseDate().isAfter(LocalDate.now())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Expense date cannot be in the future"
            );
        }

        if (dto.getExpenseDate()
                .isBefore(allocation.getStartDate())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Expense date cannot be before project start date"
            );
        }


        // Validate available funds

        BigDecimal availableAmount =
                getAvailableAmount(allocation);

        if (amount.compareTo(availableAmount) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Insufficient available funds. Available amount: Rs. "
                            + availableAmount
            );
        }


        // Store supporting document

        String documentPath =
                fileStorageService.storeFile(document);


        // Remove uploaded file if database transaction rolls back

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCompletion(int status) {

                        if (status == STATUS_ROLLED_BACK) {

                            try {

                                fileStorageService.deleteFile(
                                        documentPath
                                );

                            } catch (Exception e) {

                                System.err.println(
                                        "Unable to remove rolled-back document: "
                                                + documentPath
                                );
                            }
                        }
                    }
                }
        );


        String documentName = document.getOriginalFilename();

        if (documentName == null || documentName.isBlank()) {

            documentName = "Supporting Document";

        } else {

            documentName = documentName.replace("\\", "/");

            documentName = documentName.substring(
                    documentName.lastIndexOf("/") + 1
            );

            documentName = documentName.replaceAll(
                    "[\\p{Cntrl}]",
                    ""
            );

            if (documentName.isBlank()) {
                documentName = "Supporting Document";
            }

            if (documentName.length() > 255) {

                documentName = documentName.substring(0, 255);
            }
        }


        // Create expenditure record

        FundUtilization utilization = new FundUtilization();

        utilization.setAllocation(allocation);
        utilization.setExpenseTitle(expenseTitle);
        utilization.setCategory(dto.getCategory());
        utilization.setAmount(amount);
        utilization.setExpenseDate(dto.getExpenseDate());
        utilization.setInvoiceNumber(invoiceNumber);
        utilization.setDescription(description);

        utilization.setDocumentPath(documentPath);
        utilization.setDocumentName(documentName);

        utilization.setStatus(UtilizationStatus.PENDING);
        utilization.setSubmittedDate(LocalDateTime.now());

        FundUtilization saved =
                fundUtilizationRepository.save(utilization);


        // Mark allocation as in progress

        if (allocation.getStatus() == AllocationStatus.ASSIGNED) {

            allocation.setStatus(AllocationStatus.IN_PROGRESS);

            allocationRepository.save(allocation);
        }

        return convertToDTO(saved);
    }


    // Retrieve Agency expenditure records

    @Transactional(readOnly = true)
    public List<FundUtilizationResponseDTO> getAgencyExpenditures() {

        Agency agency = getLoggedInAgency();

        List<FundUtilization> records =
                fundUtilizationRepository
                        .findAllByAllocation_Agency_Id(
                                agency.getId()
                        );

        List<FundUtilizationResponseDTO> response =
                new ArrayList<>();

        for (FundUtilization record : records) {

            response.add(convertToDTO(record));
        }

        return response;
    }


    // Retrieve State expenditure records

    @Transactional(readOnly = true)
    public List<FundUtilizationResponseDTO> getStateExpenditures(
            UtilizationStatus status
    ) {

        State state = getLoggedInState();

        List<FundUtilization> records;

        if (status == null) {

            records = fundUtilizationRepository
                    .findAllByAllocation_State_Id(
                            state.getId()
                    );

        } else {

            records = fundUtilizationRepository
                    .findAllByAllocation_State_IdAndStatus(
                            state.getId(),
                            status
                    );
        }

        List<FundUtilizationResponseDTO> response =
                new ArrayList<>();

        for (FundUtilization record : records) {

            response.add(convertToDTO(record));
        }

        return response;
    }


    // Validate access to an allocation

    private void validateAllocationAccess(
            SchemeAllocation allocation
    ) {

        User user = getLoggedInUser();

        if (user.getRole() == Role.AGENCY) {

            Agency agency = getLoggedInAgency();

            if (!allocation.getAgency().getId()
                    .equals(agency.getId())) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "You cannot access this allocation"
                );
            }

        } else if (user.getRole() == Role.STATE) {

            State state = getLoggedInState();

            if (!allocation.getState().getId()
                    .equals(state.getId())) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "You cannot access this allocation"
                );
            }

        } else {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot access this allocation"
            );
        }
    }


    // Retrieve expenditure records of a particular allocation

    @Transactional(readOnly = true)
    public List<FundUtilizationResponseDTO> getAllocationExpenditures(
            Long allocationId
    ) {

        SchemeAllocation allocation =
                getAllocation(allocationId);

        validateAllocationAccess(allocation);

        List<FundUtilization> records =
                fundUtilizationRepository
                        .findAllByAllocation_Id(allocationId);

        List<FundUtilizationResponseDTO> response =
                new ArrayList<>();

        for (FundUtilization record : records) {

            response.add(convertToDTO(record));
        }

        return response;
    }


    // Retrieve allocation financial summary

    @Transactional(readOnly = true)
    public AllocationFundSummaryDTO getFundSummary(
            Long allocationId
    ) {

        SchemeAllocation allocation =
                getAllocation(allocationId);

        validateAllocationAccess(allocation);

        BigDecimal approvedAmount = getTotalAmount(
                allocationId,
                UtilizationStatus.APPROVED
        );

        BigDecimal pendingAmount = getTotalAmount(
                allocationId,
                UtilizationStatus.PENDING
        );

        BigDecimal rejectedAmount = getTotalAmount(
                allocationId,
                UtilizationStatus.REJECTED
        );

        BigDecimal availableAmount =
                allocation.getFundReleased()
                        .subtract(approvedAmount)
                        .subtract(pendingAmount);

        if (allocation.getStatus() == AllocationStatus.CANCELLED ||
                allocation.getStatus() == AllocationStatus.COMPLETED) {

            availableAmount = BigDecimal.ZERO;
        }

        AllocationFundSummaryDTO dto =
                new AllocationFundSummaryDTO();

        dto.setAllocationId(allocation.getId());
        dto.setSchemeName(allocation.getScheme().getName());
        dto.setProjectName(allocation.getProjectName());

        dto.setAllocatedAmount(allocation.getFundReleased());
        dto.setApprovedAmount(approvedAmount);
        dto.setPendingAmount(pendingAmount);
        dto.setRejectedAmount(rejectedAmount);
        dto.setAvailableAmount(availableAmount);

        return dto;
    }


    // Approve or reject expenditure - State

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public FundUtilizationResponseDTO reviewExpenditure(
            Long utilizationId,
            UtilizationReviewDTO dto
    ) {

        State state = getLoggedInState();

        if (dto.getStatus() != UtilizationStatus.APPROVED &&
                dto.getStatus() != UtilizationStatus.REJECTED) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Review status must be APPROVED or REJECTED"
            );
        }

        FundUtilization existing =
                fundUtilizationRepository.findById(utilizationId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Expenditure record not found"
                        ));

        if (!existing.getAllocation().getState().getId()
                .equals(state.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This expenditure does not belong to your State"
            );
        }


        // Lock scheme, allocation and expenditure

        SchemeAllocation allocation = lockAllocation(
                existing.getAllocation().getId()
        );

        FundUtilization utilization =
                fundUtilizationRepository
                        .findByIdForUpdate(utilizationId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Expenditure record not found"
                        ));

        entityManager.refresh(
                utilization,
                LockModeType.PESSIMISTIC_WRITE
        );

        if (!allocation.getState().getId()
                .equals(state.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This expenditure does not belong to your State"
            );
        }

        if (utilization.getStatus() != UtilizationStatus.PENDING) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This expenditure has already been reviewed"
            );
        }

        if (allocation.getStatus() == AllocationStatus.CANCELLED ||
                allocation.getStatus() == AllocationStatus.COMPLETED) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This allocation cannot be reviewed"
            );
        }


        // Validate remarks

        String remarks = dto.getRemarks();

        if (dto.getStatus() == UtilizationStatus.REJECTED) {

            remarks = validateText(
                    remarks,
                    "Rejection reason",
                    2000
            );

        } else {

            if (remarks == null || remarks.isBlank()) {

                remarks = "Expenditure verified and approved";

            } else {

                remarks = validateText(
                        remarks,
                        "Remarks",
                        2000
                );
            }
        }


        // Approval: update utilized amounts

        if (dto.getStatus() == UtilizationStatus.APPROVED) {

            BigDecimal approvedAmount = getTotalAmount(
                    allocation.getId(),
                    UtilizationStatus.APPROVED
            );

            BigDecimal newUtilizedAmount =
                    approvedAmount.add(utilization.getAmount());

            if (newUtilizedAmount.compareTo(
                    allocation.getFundReleased()) > 0) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Approved expenditure exceeds allocated funds"
                );
            }

            Scheme scheme = allocation.getScheme();

            allocation.setFundUtilized(newUtilizedAmount);

            allocationRepository.saveAndFlush(allocation);


            // Calculate total utilization across all allocations

            BigDecimal schemeUtilizedAmount =
                    allocationRepository.getTotalUtilizedAmount(
                            scheme.getId()
                    );

            if (scheme.getReleasedAmount() == null ||
                    !Double.isFinite(scheme.getReleasedAmount()) ||
                    schemeUtilizedAmount.compareTo(
                            BigDecimal.valueOf(
                                    scheme.getReleasedAmount()
                            )
                    ) > 0) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Scheme utilization exceeds released funds"
                );
            }

            scheme.setUtilizedAmount(
                    schemeUtilizedAmount.doubleValue()
            );

            schemeRepository.save(scheme);
        }


        // Save verification details

        utilization.setStatus(dto.getStatus());
        utilization.setRemarks(remarks);
        utilization.setReviewedBy(state);
        utilization.setReviewedDate(LocalDateTime.now());

        FundUtilization saved =
                fundUtilizationRepository.save(utilization);

        return convertToDTO(saved);
    }


    // Download supporting document

    @Transactional(readOnly = true)
    public Resource getDocument(Long utilizationId) {

        FundUtilization utilization =
                fundUtilizationRepository.findById(utilizationId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Expenditure record not found"
                        ));

        validateAllocationAccess(utilization.getAllocation());

        return fileStorageService.loadFile(
                utilization.getDocumentPath()
        );
    }


    // Convert entity into response DTO

    private FundUtilizationResponseDTO convertToDTO(
            FundUtilization utilization
    ) {

        SchemeAllocation allocation =
                utilization.getAllocation();

        FundUtilizationResponseDTO dto =
                new FundUtilizationResponseDTO();

        dto.setId(utilization.getId());

        dto.setAllocationId(allocation.getId());
        dto.setSchemeId(allocation.getScheme().getId());
        dto.setSchemeName(allocation.getScheme().getName());
        dto.setProjectName(allocation.getProjectName());

        dto.setAgencyId(allocation.getAgency().getId());
        dto.setAgencyName(
                allocation.getAgency().getAgencyName()
        );

        dto.setStateId(allocation.getState().getId());
        dto.setStateName(allocation.getState().getName());

        dto.setExpenseTitle(utilization.getExpenseTitle());
        dto.setCategory(utilization.getCategory());
        dto.setAmount(utilization.getAmount());
        dto.setExpenseDate(utilization.getExpenseDate());
        dto.setInvoiceNumber(utilization.getInvoiceNumber());
        dto.setDescription(utilization.getDescription());

        dto.setDocumentName(utilization.getDocumentName());

        dto.setDocumentUrl(
                "/api/utilization/document/"
                        + utilization.getId()
        );

        dto.setStatus(utilization.getStatus());
        dto.setSubmittedDate(utilization.getSubmittedDate());
        dto.setReviewedDate(utilization.getReviewedDate());
        dto.setRemarks(utilization.getRemarks());

        if (utilization.getReviewedBy() != null) {

            dto.setReviewedBy(
                    utilization.getReviewedBy().getName()
            );
        }

        return dto;
    }

}