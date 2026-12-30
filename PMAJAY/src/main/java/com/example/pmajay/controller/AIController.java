package com.example.pmajay.controller;

import com.example.pmajay.model.*;
import com.example.pmajay.repository.*;
import com.example.pmajay.services.AIService;

import jakarta.servlet.http.HttpSession;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Map;

@RestController
@RequestMapping("/api/ai")
@CrossOrigin(
        origins = "http://localhost:5173",
        allowCredentials = "true"
)
public class AIController {

    @Autowired
    private AIService aiService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private StateRepository stateRepository;

    @Autowired
    private CentralRepository centralRepository;

    @Autowired
    private SchemeRepository schemeRepository;

    @Autowired
    private SchemeAllocationRepository allocationRepository;

    @Autowired
    private HttpSession session;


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

        return userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "User not found"
                ));
    }


    // 1. Generate AI Progress Report

    @PostMapping("/report/{allocationId}")
    public ResponseEntity<?> generateReport(
            @PathVariable("allocationId") Long allocationId) {

        User user = getLoggedInUser();

        if (user.getRole() != Role.AGENCY) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only agencies can generate progress reports"
            );
        }

        Agency agency = agencyRepository
                .findByUser_Id(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Agency not found"
                ));

        SchemeAllocation allocation = allocationRepository
                .findById(allocationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Project not found"
                ));

        // Check whether project belongs to the logged-in agency

        if (!allocation.getAgency().getId().equals(agency.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This project does not belong to your agency"
            );
        }

        // Do not generate progress reports for cancelled projects

        if ("CANCELLED".equals(String.valueOf(allocation.getStatus()))) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot generate report for cancelled project"
            );
        }

        BigDecimal released = allocation.getFundReleased();
        BigDecimal utilized = allocation.getFundUtilized();

        BigDecimal remaining = released.subtract(utilized);

        String projectData = """
                Project Name: %s
                Scheme Name: %s
                State/UT: %s
                Start Date: %s
                Expected End Date: %s
                Allocation Status: %s
                Approved Physical Progress: %s percent
                Allocated Funds: INR %s
                Approved Utilized Funds: INR %s
                Remaining Funds: INR %s
                """.formatted(
                allocation.getProjectName(),
                allocation.getScheme().getName(),
                allocation.getState().getName(),
                allocation.getStartDate(),
                allocation.getExpectedEndDate(),
                allocation.getStatus(),
                allocation.getProgressPercentage(),
                released,
                utilized,
                remaining
        );

        try {

            String report =
                    aiService.generateProgressReport(projectData);

            if (report == null || report.isBlank()) {
                throw new IllegalStateException("Empty AI response");
            }

            return ResponseEntity.ok(
                    Map.of("report", report)
            );

        } catch (Exception e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "AI report generation failed. Please try again."
            );
        }
    }


    // 2. Generate AI Budget Utilization Insights

    @PostMapping("/insights/{schemeId}")
    public ResponseEntity<?> generateInsights(
            @PathVariable("schemeId") Long schemeId) {

        User user = getLoggedInUser();

        if (user.getRole() != Role.CENTRAL &&
                user.getRole() != Role.STATE) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only Central and State users can access AI insights"
            );
        }

        Scheme scheme = schemeRepository.findById(schemeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Scheme not found"
                ));

        // State can access only its own schemes

        if (user.getRole() == Role.STATE) {

            State state = stateRepository
                    .findByUser_Id(user.getId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "State not found"
                    ));

            if (!scheme.getState().getId().equals(state.getId())) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "You cannot access another state's scheme"
                );
            }
        }

        // Central can access schemes belonging to its account

        if (user.getRole() == Role.CENTRAL) {

            Central central = centralRepository
                    .findByUser_Id(user.getId())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Central account not found"
                    ));

            if (!scheme.getCentral().getId().equals(central.getId())) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "You cannot access this scheme"
                );
            }
        }

        // Validate financial data

        if (scheme.getBudget() == null ||
                scheme.getReleasedAmount() == null ||
                scheme.getUtilizedAmount() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Scheme financial information is incomplete"
            );
        }

        double budget = scheme.getBudget();

        double released = scheme.getReleasedAmount();

        double utilized = scheme.getUtilizedAmount();

        double unreleasedBudget = budget - released;

        double unutilizedFunds = released - utilized;

        String utilizationPercentage = released > 0
                ? String.format(java.util.Locale.ROOT,
                "%.2f%%", (utilized / released) * 100)
                : "Not applicable - no funds released";

        String budgetData = """
                Scheme Name: %s
                State/UT: %s
                Scheme Status: %s
                Total Budget: INR %.2f
                Released Funds: INR %.2f
                Utilized Funds: INR %.2f
                Unreleased Budget: INR %.2f
                Released but Unutilized Funds: INR %.2f
                Released Fund Utilization: %s
                """.formatted(
                scheme.getName(),
                scheme.getState().getName(),
                scheme.getStatus(),
                budget,
                released,
                utilized,
                unreleasedBudget,
                unutilizedFunds,
                utilizationPercentage
        );

        try {

            String insights =
                    aiService.generateBudgetInsights(budgetData);

            if (insights == null || insights.isBlank()) {
                throw new IllegalStateException("Empty AI response");
            }

            return ResponseEntity.ok(
                    Map.of("insights", insights)
            );

        } catch (Exception e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "AI insights generation failed. Please try again."
            );
        }
    }
}