package com.example.pmajay.model;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Data
@Table(name = "project_progress")
public class ProjectProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    // Allocation relationship

    @ManyToOne
    @JoinColumn(name = "allocation_id", nullable = false)
    @JsonIgnore
    private SchemeAllocation allocation;


    // Physical progress details

    @Column(nullable = false)
    private Integer progressPercentage;

    @Column(nullable = false, length = 2000)
    private String workCompleted;

    @Column(length = 2000)
    private String challenges;


    // Supporting photo

    @Column(nullable = false, length = 500)
    private String photoPath;

    private String photoName;


    // Verification status

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ProgressStatus status = ProgressStatus.PENDING;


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