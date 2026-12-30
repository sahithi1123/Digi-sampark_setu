package com.example.pmajay.services;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import com.example.pmajay.dto.*;
import com.example.pmajay.model.*;
import com.example.pmajay.repository.*;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;
import jakarta.servlet.http.HttpSession;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ReportSubmissionServices {

    @Autowired
    private ReportSubmissionRepository rr;

    @Autowired
    private SchemeAllocationRepository ar;

    @Autowired
    private SchemeRepository sr;

    @Autowired
    private ProjectProgressRepository pr;

    @Autowired
    private UserRepository ur;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private StateRepository stateRepository;

    @Autowired
    private CentralRepository centralRepository;

    @Autowired
    private HttpSession session;

    @PersistenceContext
    private EntityManager entityManager;


    // Retrieve logged-in user

    private User getLoggedInUser() {

        Long userId =
                (Long) session.getAttribute("loggedInId");

        if (userId == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please login first"
            );
        }

        return ur.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User not found"
                ));
    }


    // Retrieve Agency

    private Agency getLoggedInAgency() {

        User user = getLoggedInUser();

        if (user.getRole() != Role.AGENCY) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Agency users can access this feature"
            );
        }

        return agencyRepository.findByUser_Id(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Agency not found"
                ));
    }


    // Retrieve State

    private State getLoggedInState() {

        User user = getLoggedInUser();

        if (user.getRole() != Role.STATE) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only State users can access this feature"
            );
        }

        return stateRepository.findByUser_Id(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "State not found"
                ));
    }


    // Retrieve Central

    private Central getLoggedInCentral() {

        User user = getLoggedInUser();

        if (user.getRole() != Role.CENTRAL) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Central users can access this feature"
            );
        }

        return centralRepository.findByUser_Id(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Central user not found"
                ));
    }


    // Retrieve allocation

    private SchemeAllocation getAllocation(Long id) {

        if (id == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Allocation ID is required"
            );
        }

        return ar.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Allocation not found"
                ));
    }


    // Lock project during report generation

    private SchemeAllocation lockAllocation(Long id) {

        SchemeAllocation existing = getAllocation(id);

        Scheme scheme = sr.findByIdForUpdate(
                existing.getScheme().getId()
        ).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Scheme not found"
        ));

        entityManager.refresh(
                scheme,
                LockModeType.PESSIMISTIC_WRITE
        );

        SchemeAllocation allocation = ar.findByIdForUpdate(id)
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


    // Validate text

    private String validateText(
            String value,
            boolean required
    ) {

        if (value == null || value.isBlank()) {

            if (required) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Remarks are required"
                );
            }

            return null;
        }

        value = value.trim();

        if (value.length() > 2000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Maximum 2000 characters are allowed"
            );
        }

        return value;
    }


    // Generate and submit report

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ReportResponseDTO submitReport(
            ReportRequestDTO dto
    ) {

        Agency agency = getLoggedInAgency();

        SchemeAllocation existing =
                getAllocation(dto.getAllocationId());

        if (!existing.getAgency().getId().equals(agency.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This allocation does not belong to your Agency"
            );
        }

        SchemeAllocation allocation =
                lockAllocation(dto.getAllocationId());

        if (!allocation.getAgency().getId().equals(agency.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This allocation does not belong to your Agency"
            );
        }


        // Validate report type

        if (dto.getReportType() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Report type is required"
            );
        }

        if (dto.getReportType() == ReportType.PROGRESS &&
                allocation.getStatus() != AllocationStatus.IN_PROGRESS) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Progress reports require an in-progress project"
            );
        }

        if (dto.getReportType() == ReportType.COMPLETION &&
                allocation.getStatus() != AllocationStatus.COMPLETED) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Project must be completed before submitting a completion report"
            );
        }


        // Prevent multiple pending reports

        if (rr.existsByAllocation_IdAndStatus(
                allocation.getId(),
                ReportStatus.PENDING
        )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A report is already awaiting verification"
            );
        }


        // Prevent duplicate approved completion reports

        if (dto.getReportType() == ReportType.COMPLETION &&
                rr.existsByAllocation_IdAndReportTypeAndStatus(
                        allocation.getId(),
                        ReportType.COMPLETION,
                        ReportStatus.APPROVED
                )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Completion report has already been approved"
            );
        }


        // Calculate financial progress

        BigDecimal allocated = allocation.getFundReleased();

        BigDecimal utilized = allocation.getFundUtilized();

        BigDecimal remaining = allocated.subtract(utilized);

        BigDecimal financialProgress = BigDecimal.ZERO;

        if (allocated.compareTo(BigDecimal.ZERO) > 0) {

            financialProgress = utilized
                    .multiply(BigDecimal.valueOf(100))
                    .divide(allocated, 2, RoundingMode.HALF_UP);
        }


        // Create report snapshot

        ReportSubmission report = new ReportSubmission();

        report.setTitle(
                dto.getReportType() == ReportType.PROGRESS
                        ? "Project Progress Report"
                        : "Project Completion Report"
        );

        report.setDetails(
                validateText(dto.getDetails(), false)
        );

        report.setReportType(dto.getReportType());
        report.setSubmissionDate(LocalDate.now());

        report.setAllocation(allocation);
        report.setAgency(allocation.getAgency());
        report.setState(allocation.getState());


        // Project snapshot

        report.setSchemeName(allocation.getScheme().getName());
        report.setProjectName(allocation.getProjectName());
        report.setAgencyName(allocation.getAgency().getAgencyName());
        report.setStateName(allocation.getState().getName());
        report.setLocation(allocation.getLocation());

        report.setStartDate(allocation.getStartDate());
        report.setExpectedEndDate(allocation.getExpectedEndDate());
        report.setProjectStatus(allocation.getStatus());


        // Financial snapshot

        report.setAllocatedAmount(allocated);
        report.setUtilizedAmount(utilized);
        report.setRemainingAmount(remaining);
        report.setFinancialProgressPercentage(financialProgress);


        // Physical progress snapshot

        report.setPhysicalProgressPercentage(
                allocation.getProgressPercentage()
        );

        pr.findFirstByAllocation_IdAndStatusOrderByReviewedDateDescIdDesc(
                allocation.getId(),
                ProgressStatus.APPROVED
        ).ifPresent(progress -> {

            report.setWorkCompleted(
                    progress.getWorkCompleted()
            );

            report.setChallenges(
                    progress.getChallenges()
            );
        });


        // Initial report status

        report.setStatus(ReportStatus.PENDING);

        return convertToDTO(rr.save(report));
    }


    // Retrieve Agency reports

    @Transactional(readOnly = true)
    public List<ReportResponseDTO> getAgencyReports() {

        Agency agency = getLoggedInAgency();

        return rr.findAllByAgency_IdOrderByIdDesc(
                        agency.getId()
                )
                .stream()
                .map(this::convertToDTO)
                .toList();
    }


    // Retrieve State reports

    @Transactional(readOnly = true)
    public List<ReportResponseDTO> getStateReports(
            ReportStatus status
    ) {

        State state = getLoggedInState();

        List<ReportSubmission> reports;

        if (status == null) {

            reports = rr.findAllByState_IdOrderByIdDesc(
                    state.getId()
            );

        } else {

            reports = rr.findAllByState_IdAndStatusOrderByIdDesc(
                    state.getId(),
                    status
            );
        }

        return reports.stream()
                .map(this::convertToDTO)
                .toList();
    }


    // Retrieve Central approved reports

    @Transactional(readOnly = true)
    public List<ReportResponseDTO> getCentralReports() {

        Central central = getLoggedInCentral();

        return rr.findAllByAllocation_Scheme_Central_IdAndStatusOrderByIdDesc(
                        central.getId(),
                        ReportStatus.APPROVED
                )
                .stream()
                .map(this::convertToDTO)
                .toList();
    }


    // Review report - State

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ReportResponseDTO reviewReport(
            Long reportId,
            ReportReviewDTO dto
    ) {

        State state = getLoggedInState();

        if (dto.getStatus() != ReportStatus.APPROVED &&
                dto.getStatus() != ReportStatus.REJECTED) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Review status must be APPROVED or REJECTED"
            );
        }

        ReportSubmission existing = rr.findById(reportId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Report not found"
                ));

        if (!existing.getState().getId().equals(state.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This report does not belong to your State"
            );
        }

        lockAllocation(existing.getAllocation().getId());

        ReportSubmission report = rr.findByIdForUpdate(reportId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Report not found"
                ));

        entityManager.refresh(
                report,
                LockModeType.PESSIMISTIC_WRITE
        );

        if (!report.getState().getId().equals(state.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot review this report"
            );
        }

        if (report.getStatus() != ReportStatus.PENDING) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Report has already been reviewed"
            );
        }

        String remarks = validateText(
                dto.getRemarks(),
                dto.getStatus() == ReportStatus.REJECTED
        );

        if (dto.getStatus() == ReportStatus.APPROVED &&
                remarks == null) {

            remarks = "Report verified successfully";
        }

        report.setStatus(dto.getStatus());
        report.setRemarks(remarks);
        report.setReviewedBy(state);
        report.setReviewedDate(LocalDateTime.now());

        return convertToDTO(rr.save(report));
    }


    // Retrieve individual report with access validation

    @Transactional(readOnly = true)
    public ReportResponseDTO getReport(Long reportId) {

        User user = getLoggedInUser();

        ReportSubmission report = rr.findById(reportId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Report not found"
                ));

        boolean allowed = false;

        if (user.getRole() == Role.AGENCY) {

            allowed = report.getAgency().getId()
                    .equals(getLoggedInAgency().getId());

        } else if (user.getRole() == Role.STATE) {

            allowed = report.getState().getId()
                    .equals(getLoggedInState().getId());

        } else if (user.getRole() == Role.CENTRAL) {

            allowed = report.getAllocation()
                    .getScheme()
                    .getCentral()
                    .getId()
                    .equals(getLoggedInCentral().getId())
                    && report.getStatus() == ReportStatus.APPROVED;
        }

        if (!allowed) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot access this report"
            );
        }

        return convertToDTO(report);
    }


    // Convert entity into DTO

    private ReportResponseDTO convertToDTO(
            ReportSubmission report
    ) {

        ReportResponseDTO dto = new ReportResponseDTO();

        dto.setId(report.getId());

        dto.setAllocationId(report.getAllocation().getId());

        dto.setSchemeId(
                report.getAllocation().getScheme().getId()
        );

        dto.setAgencyId(report.getAgency().getId());
        dto.setStateId(report.getState().getId());

        dto.setTitle(report.getTitle());
        dto.setDetails(report.getDetails());
        dto.setReportType(report.getReportType());
        dto.setSubmissionDate(report.getSubmissionDate());

        dto.setSchemeName(report.getSchemeName());
        dto.setProjectName(report.getProjectName());
        dto.setAgencyName(report.getAgencyName());
        dto.setStateName(report.getStateName());
        dto.setLocation(report.getLocation());

        dto.setStartDate(report.getStartDate());
        dto.setExpectedEndDate(report.getExpectedEndDate());
        dto.setProjectStatus(report.getProjectStatus());

        dto.setAllocatedAmount(report.getAllocatedAmount());
        dto.setUtilizedAmount(report.getUtilizedAmount());
        dto.setRemainingAmount(report.getRemainingAmount());

        dto.setFinancialProgressPercentage(
                report.getFinancialProgressPercentage()
        );

        dto.setPhysicalProgressPercentage(
                report.getPhysicalProgressPercentage()
        );

        dto.setWorkCompleted(report.getWorkCompleted());
        dto.setChallenges(report.getChallenges());

        dto.setStatus(report.getStatus());
        dto.setReviewedDate(report.getReviewedDate());
        dto.setRemarks(report.getRemarks());

        if (report.getReviewedBy() != null) {

            dto.setReviewedBy(
                    report.getReviewedBy().getName()
            );
        }

        dto.setPdfUrl(
                "/api/report/pdf/" + report.getId()
        );

        return dto;
    }

}