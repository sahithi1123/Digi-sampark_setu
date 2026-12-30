package com.example.pmajay.services;

import com.example.pmajay.dto.LoanRequestDTO;
import com.example.pmajay.dto.LoanReviewDTO;
import com.example.pmajay.dto.LoanResponseDTO;

import com.example.pmajay.model.*;
import com.example.pmajay.repository.*;

import jakarta.servlet.http.HttpSession;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class LoanServices {

    @Autowired
    LoanRepository lr;

    @Autowired
    UserRepository ur;

    @Autowired
    StateRepository sr;

    @Autowired
    CentralRepository cr;

    @Autowired
    HttpSession session;


    // 1. Identify logged-in user

    private User getLoggedInUser(Role requiredRole) {

        Long userId =
                (Long) session.getAttribute("loggedInId");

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

        if (user.getRole() != requiredRole) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to perform this action"
            );
        }

        return user;
    }


    // 2. Retrieve logged-in State

    private State getLoggedInState() {

        User user = getLoggedInUser(Role.STATE);

        return sr.findByUser_Id(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "State account not found"
                ));
    }


    // 3. Retrieve logged-in Central

    private Central getLoggedInCentral() {

        User user = getLoggedInUser(Role.CENTRAL);

        return cr.findByUser_Id(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Central account not found"
                ));
    }


    // 4. Validate financial amount

    private BigDecimal validateAmount(
            BigDecimal amount,
            String fieldName) {

        if (amount == null ||
                amount.compareTo(BigDecimal.ZERO) <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    fieldName + " must be greater than zero"
            );
        }

        try {

            amount = amount.setScale(
                    2, RoundingMode.UNNECESSARY
            );

        } catch (ArithmeticException e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    fieldName + " can have only two decimal places"
            );
        }

        if (amount.precision() > 19) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    fieldName + " exceeds the allowed limit"
            );
        }

        return amount;
    }


    // 5. Convert entity to Response DTO

    private LoanResponseDTO convertToDTO(Loan loan) {

        LoanResponseDTO dto = new LoanResponseDTO();

        dto.setId(loan.getId());

        dto.setLoanType(loan.getLoanType());
        dto.setPurpose(loan.getPurpose());

        dto.setAmount(loan.getAmount());
        dto.setApprovedAmount(loan.getApprovedAmount());

        dto.setStatus(loan.getStatus());
        dto.setRemarks(loan.getRemarks());

        dto.setStateId(loan.getState().getId());
        dto.setStateName(loan.getState().getName());

        if (loan.getCentral() != null) {

            dto.setCentralId(loan.getCentral().getId());
            dto.setCentralEmail(loan.getCentral().getEmail());
        }

        dto.setCreatedAt(loan.getCreatedAt());
        dto.setReviewedAt(loan.getReviewedAt());
        dto.setReleasedAt(loan.getReleasedAt());

        return dto;
    }


    // 6. Convert list of Loan entities to DTOs

    private List<LoanResponseDTO> convertToDTOList(
            List<Loan> loans) {

        List<LoanResponseDTO> result = new ArrayList<>();

        for (Loan loan : loans) {

            result.add(convertToDTO(loan));
        }

        return result;
    }


    // 7. State submits a loan request

    @Transactional
    public LoanResponseDTO requestLoan(LoanRequestDTO dto) {

        State state = getLoggedInState();

        if (dto.getLoanType() == null ||
                dto.getLoanType().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Loan type is required"
            );
        }

        if (dto.getLoanType().trim().length() > 255) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Loan type cannot exceed 255 characters"
            );
        }

        if (dto.getPurpose() == null ||
                dto.getPurpose().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Loan purpose is required"
            );
        }

        if (dto.getPurpose().trim().length() > 2000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Purpose cannot exceed 2000 characters"
            );
        }

        BigDecimal amount = validateAmount(
                dto.getAmount(),
                "Requested amount"
        );

        Loan loan = new Loan();

        loan.setLoanType(dto.getLoanType().trim());
        loan.setPurpose(dto.getPurpose().trim());

        loan.setAmount(amount);

        loan.setState(state);

        loan.setStatus(LoanStatus.PENDING);

        loan.setCreatedAt(LocalDateTime.now());

        Loan savedLoan = lr.save(loan);

        return convertToDTO(savedLoan);
    }


    // 8. State views its own loan requests

    @Transactional(readOnly = true)
    public List<LoanResponseDTO> getStateLoans(
            LoanStatus status) {

        State state = getLoggedInState();

        List<Loan> loans;

        if (status == null) {

            loans = lr.findByState_IdOrderByCreatedAtDesc(
                    state.getId()
            );

        } else {

            loans =
                    lr.findByState_IdAndStatusOrderByCreatedAtDesc(
                            state.getId(),
                            status
                    );
        }

        return convertToDTOList(loans);
    }


    // 9. Central views all loan requests

    @Transactional(readOnly = true)
    public List<LoanResponseDTO> getCentralLoans(
            LoanStatus status) {

        getLoggedInCentral();

        List<Loan> loans;

        if (status == null) {

            loans = lr.findAllByOrderByCreatedAtDesc();

        } else {

            loans = lr.findByStatusOrderByCreatedAtDesc(
                    status
            );
        }

        return convertToDTOList(loans);
    }


    // 10. Central approves or rejects loan

    @Transactional
    public LoanResponseDTO reviewLoan(
            Long loanId,
            LoanReviewDTO dto) {

        Central central = getLoggedInCentral();

        Loan loan = lr.findByIdForUpdate(loanId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Loan request not found"
                ));

        // Only pending requests can be reviewed

        if (loan.getStatus() != LoanStatus.PENDING) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only pending loan requests can be reviewed"
            );
        }

        // Validate review status

        if (dto.getStatus() != LoanStatus.APPROVED &&
                dto.getStatus() != LoanStatus.REJECTED) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Review status must be APPROVED or REJECTED"
            );
        }

        String remarks = dto.getRemarks() == null
                ? ""
                : dto.getRemarks().trim();

        if (remarks.length() > 2000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Remarks cannot exceed 2000 characters"
            );
        }


        // Approval

        if (dto.getStatus() == LoanStatus.APPROVED) {

            BigDecimal approvedAmount = validateAmount(
                    dto.getApprovedAmount(),
                    "Approved amount"
            );

            if (approvedAmount.compareTo(
                    loan.getAmount()) > 0) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Approved amount cannot exceed requested amount"
                );
            }

            loan.setApprovedAmount(approvedAmount);

        }


        // Rejection

        else {

            if (remarks.isBlank()) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Reason for rejection is required"
                );
            }

            loan.setApprovedAmount(null);
        }


        // Update review details

        loan.setStatus(dto.getStatus());
        loan.setCentral(central);
        loan.setRemarks(remarks);
        loan.setReviewedAt(LocalDateTime.now());

        Loan savedLoan = lr.save(loan);

        return convertToDTO(savedLoan);
    }


    // 11. Central confirms release of approved funds

    @Transactional
    public LoanResponseDTO releaseLoan(Long loanId) {

        getLoggedInCentral();

        Loan loan = lr.findByIdForUpdate(loanId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Loan request not found"
                ));

        if (loan.getStatus() != LoanStatus.APPROVED) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only approved loans can be released"
            );
        }

        if (loan.getApprovedAmount() == null ||
                loan.getApprovedAmount()
                        .compareTo(BigDecimal.ZERO) <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid approved amount"
            );
        }

        loan.setStatus(LoanStatus.RELEASED);

        loan.setReleasedAt(LocalDateTime.now());

        Loan savedLoan = lr.save(loan);

        return convertToDTO(savedLoan);
    }


    // 12. View individual loan details

    @Transactional(readOnly = true)
    public LoanResponseDTO getLoan(Long loanId) {

        Long userId =
                (Long) session.getAttribute("loggedInId");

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

        if (user.getRole() != Role.STATE &&
                user.getRole() != Role.CENTRAL) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot access loan details"
            );
        }

        Loan loan = lr.findById(loanId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Loan request not found"
                ));

        if (user.getRole() == Role.STATE) {

            State state = getLoggedInState();

            if (!loan.getState().getId().equals(
                    state.getId())) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "You cannot access this loan request"
                );
            }

        } else {

            getLoggedInCentral();
        }

        return convertToDTO(loan);
    }

}