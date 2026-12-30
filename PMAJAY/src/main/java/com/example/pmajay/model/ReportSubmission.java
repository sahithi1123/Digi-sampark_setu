package com.example.pmajay.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Data
@Table(name = "report_submission")
public class ReportSubmission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    // Report details

    @Column(nullable = false)
    private String title;

    @Column(length = 2000)
    private String details;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReportType reportType;

    @Column(nullable = false)
    private LocalDate submissionDate;

    private String pdfPath;


    // Entity relationships

    @ManyToOne
    @JoinColumn(name = "allocation_id", nullable = false)
    @JsonIgnore
    private SchemeAllocation allocation;

    @ManyToOne
    @JoinColumn(name = "agency_id", nullable = false)
    @JsonIgnore
    private Agency agency;

    @ManyToOne
    @JoinColumn(name = "state_id", nullable = false)
    @JsonIgnore
    private State state;


    // Project information snapshot

    @Column(nullable = false)
    private String schemeName;

    @Column(nullable = false)
    private String projectName;

    @Column(nullable = false)
    private String agencyName;

    @Column(nullable = false)
    private String stateName;

    @Column(nullable = false)
    private String location;

    private LocalDate startDate;

    private LocalDate expectedEndDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AllocationStatus projectStatus;


    // Financial snapshot

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal allocatedAmount;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal utilizedAmount;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal remainingAmount;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal financialProgressPercentage;


    // Physical progress snapshot

    @Column(nullable = false)
    private Integer physicalProgressPercentage;

    @Column(length = 2000)
    private String workCompleted;

    @Column(length = 2000)
    private String challenges;


    // Report verification

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReportStatus status = ReportStatus.PENDING;

    private LocalDateTime reviewedDate;

    @ManyToOne
    @JoinColumn(name = "reviewed_by")
    @JsonIgnore
    private State reviewedBy;

    @Column(length = 2000)
    private String remarks;

}