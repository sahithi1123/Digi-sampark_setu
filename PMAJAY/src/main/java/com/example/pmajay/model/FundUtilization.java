package com.example.pmajay.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Data
@Table(name = "fund_utilization")
public class FundUtilization {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    // Allocation relationship

    @ManyToOne
    @JoinColumn(name = "allocation_id", nullable = false)
    @JsonIgnore
    private SchemeAllocation allocation;


    // Expenditure details

    @Column(nullable = false)
    private String expenseTitle;


    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ExpenseCategory category;


    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal amount;


    @Column(nullable = false)
    private LocalDate expenseDate;


    @Column(nullable = false)
    private String invoiceNumber;


    @Column(nullable = false, length = 2000)
    private String description;


    // Supporting document

    @Column(nullable = false, length = 500)
    private String documentPath;


    private String documentName;


    // Verification status

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UtilizationStatus status =
            UtilizationStatus.PENDING;


    // Submission details

    @Column(nullable = false)
    private LocalDateTime submittedDate;


    // State verification details

    private LocalDateTime reviewedDate;


    @ManyToOne
    @JoinColumn(name = "reviewed_by")
    @JsonIgnore
    private State reviewedBy;


    @Column(length = 2000)
    private String remarks;

}