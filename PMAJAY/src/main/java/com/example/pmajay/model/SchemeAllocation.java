package com.example.pmajay.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Data
@Table(
        name = "scheme_allocation",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "unique_scheme_agency",
                        columnNames = {"scheme_id", "agency_id"}
                )
        }
)
public class SchemeAllocation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;


    @ManyToOne
    @JoinColumn(name = "scheme_id", nullable = false)
    @JsonIgnore
    private Scheme scheme;


    @ManyToOne
    @JoinColumn(name = "state_id", nullable = false)
    @JsonIgnore
    private State state;


    @ManyToOne
    @JoinColumn(name = "agency_id", nullable = false)
    @JsonIgnore
    private Agency agency;


    @Column(nullable = false)
    private String projectName;


    @Column(nullable = false, length = 2000)
    private String workDescription;


    @Column(nullable = false)
    private String location;


    @Column(
            nullable = false,
            precision = 19,
            scale = 2
    )
    private BigDecimal fundReleased;


    @Column(
            nullable = false,
            precision = 19,
            scale = 2
    )
    private BigDecimal fundUtilized = BigDecimal.ZERO;


    @Column(nullable = false)
    private LocalDate allocationDate;


    @Column(nullable = false)
    private LocalDate startDate;


    @Column(nullable = false)
    private LocalDate expectedEndDate;


    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AllocationStatus status = AllocationStatus.ASSIGNED;

    @OneToMany(mappedBy = "allocation")
    @JsonIgnore
    private List<FundUtilization> fundUtilizations;

    @Column(
            nullable = false,
            columnDefinition = "INT DEFAULT 0"
    )
    private Integer progressPercentage = 0;

}