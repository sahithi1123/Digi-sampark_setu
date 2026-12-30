package com.example.pmajay.model;

import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Data
public class Complaint {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String subject;

    @Column(nullable = false, length = 2000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ComplaintCategory category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ComplaintStatus status = ComplaintStatus.PENDING;

    @Column(nullable = false)
    private String location;


    // Optional supporting evidence

    private String evidenceName;

    @Column(length = 500)
    private String evidencePath;


    // Resolution information

    @Column(length = 2000)
    private String resolutionDetails;

    @Column(length = 2000)
    private String remarks;


    // Complaint timeline

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime assignedAt;

    private LocalDateTime startedAt;

    private LocalDateTime resolutionSubmittedAt;

    private LocalDateTime resolvedAt;

    private LocalDateTime rejectedAt;


    // Relationships

    @ManyToOne
    @JoinColumn(name = "citizen_id", nullable = false)
    private Citizen citizen;

    @ManyToOne
    @JoinColumn(name = "state_id", nullable = false)
    private State state;

    @ManyToOne
    @JoinColumn(name = "agency_id")
    private Agency agency;

    @ManyToOne
    @JoinColumn(name = "scheme_id", nullable = false)
    private Scheme scheme;

    @ManyToOne
    @JoinColumn(name = "allocation_id")
    private SchemeAllocation allocation;

}