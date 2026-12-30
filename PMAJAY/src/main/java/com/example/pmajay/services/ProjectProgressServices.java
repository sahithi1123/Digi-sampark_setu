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
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class ProjectProgressServices {

    @Autowired
    private ProjectProgressRepository pr;

    @Autowired
    private SchemeAllocationRepository ar;

    @Autowired
    private FundUtilizationRepository fr;

    @Autowired
    private SchemeRepository sr;

    @Autowired
    private AgencyRepository agencyRepository;

    @Autowired
    private StateRepository stateRepository;

    @Autowired
    private CentralRepository centralRepository;

    @Autowired
    private UserRepository ur;

    @Autowired
    private FileStorageService fileStorageService;

    @Autowired
    private HttpSession session;

    @PersistenceContext
    private EntityManager entityManager;


    // 1. Retrieve logged-in user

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


    // 2. Retrieve logged-in Agency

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


    // 3. Retrieve logged-in State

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


    // 4. Retrieve logged-in Central user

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


    // 5. Retrieve allocation

    private SchemeAllocation getAllocation(Long allocationId) {

        if (allocationId == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Allocation ID is required"
            );
        }

        return ar.findById(allocationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Allocation not found"
                ));
    }


    // 6. Lock allocation and scheme

    private SchemeAllocation lockAllocation(Long allocationId) {

        SchemeAllocation existing = getAllocation(allocationId);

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

        SchemeAllocation allocation =
                ar.findByIdForUpdate(allocationId)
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


    // 7. Validate allocation access

    private void validateAccess(SchemeAllocation allocation) {

        Role role = getLoggedInUser().getRole();

        boolean allowed = false;

        if (role == Role.AGENCY) {

            allowed = allocation.getAgency().getId()
                    .equals(getLoggedInAgency().getId());

        } else if (role == Role.STATE) {

            allowed = allocation.getState().getId()
                    .equals(getLoggedInState().getId());

        } else if (role == Role.CENTRAL) {

            allowed = allocation.getScheme().getCentral().getId()
                    .equals(getLoggedInCentral().getId());
        }

        if (!allowed) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You cannot access this project"
            );
        }
    }


    // 8. Validate text fields

    private String validateText(
            String value,
            String field,
            boolean required
    ) {

        if (value == null || value.isBlank()) {

            if (required) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        field + " is required"
                );
            }

            return null;
        }

        value = value.trim();

        if (value.length() > 2000) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    field + " must not exceed 2000 characters"
            );
        }

        return value;
    }


    // 9. Validate progress percentage

    private void validatePercentage(
            Integer percentage,
            SchemeAllocation allocation
    ) {

        if (percentage == null ||
                percentage < 0 ||
                percentage > 100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Progress percentage must be between 0 and 100"
            );
        }

        if (percentage < allocation.getProgressPercentage()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Previously approved progress cannot be reduced"
            );
        }
    }


    // 10. Submit project progress - Agency

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ProjectProgressResponseDTO submitProgress(
            ProjectProgressRequestDTO dto,
            MultipartFile photo
    ) {

        Agency agency = getLoggedInAgency();

        SchemeAllocation existing =
                getAllocation(dto.getAllocationId());

        if (!existing.getAgency().getId().equals(agency.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This project does not belong to your Agency"
            );
        }

        SchemeAllocation allocation =
                lockAllocation(dto.getAllocationId());

        validateAccess(allocation);

        if (allocation.getStatus() != AllocationStatus.ASSIGNED &&
                allocation.getStatus() != AllocationStatus.IN_PROGRESS) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Progress cannot be submitted for this allocation"
            );
        }

        if (allocation.getStartDate().isAfter(LocalDate.now())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "The project has not started yet"
            );
        }

        if (pr.existsByAllocation_IdAndStatus(
                allocation.getId(),
                ProgressStatus.PENDING
        )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A progress update is already awaiting verification"
            );
        }

        validatePercentage(
                dto.getProgressPercentage(),
                allocation
        );

        String workCompleted = validateText(
                dto.getWorkCompleted(),
                "Work completed",
                true
        );

        String challenges = validateText(
                dto.getChallenges(),
                "Challenges",
                false
        );


        // Store supporting photo

        String photoPath =
                fileStorageService.storeFile(photo);


        // Remove the file if database transaction fails

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCompletion(int status) {

                        if (status == STATUS_ROLLED_BACK) {

                            try {

                                fileStorageService.deleteFile(photoPath);

                            } catch (Exception e) {

                                System.err.println(
                                        "Unable to remove uploaded photo"
                                );
                            }
                        }
                    }
                }
        );


        // Only images are allowed for progress evidence

        if (!photoPath.endsWith(".jpg") &&
                !photoPath.endsWith(".png")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only JPG, JPEG and PNG images are allowed"
            );
        }

        String photoName = photo.getOriginalFilename();

        if (photoName == null || photoName.isBlank()) {

            photoName = "Project photo";

        } else {

            photoName = photoName.replace("\\", "/");

            photoName = photoName.substring(
                    photoName.lastIndexOf("/") + 1
            );

            photoName = photoName.replaceAll("[\\p{Cntrl}]", "");

            if (photoName.isBlank()) {
                photoName = "Project photo";
            }

            if (photoName.length() > 255) {

                photoName = photoName.substring(0, 255);
            }
        }


        // Create progress record

        ProjectProgress progress = new ProjectProgress();

        progress.setAllocation(allocation);
        progress.setProgressPercentage(dto.getProgressPercentage());
        progress.setWorkCompleted(workCompleted);
        progress.setChallenges(challenges);
        progress.setPhotoPath(photoPath);
        progress.setPhotoName(photoName);
        progress.setStatus(ProgressStatus.PENDING);
        progress.setSubmittedDate(LocalDateTime.now());

        ProjectProgress saved = pr.save(progress);

        if (allocation.getStatus() == AllocationStatus.ASSIGNED) {

            allocation.setStatus(AllocationStatus.IN_PROGRESS);

            ar.save(allocation);
        }

        return convertToDTO(saved);
    }


    // 11. Agency progress history

    @Transactional(readOnly = true)
    public List<ProjectProgressResponseDTO> getAgencyProgress() {

        Agency agency = getLoggedInAgency();

        return pr.findAllByAllocation_Agency_IdOrderBySubmittedDateDesc(
                        agency.getId()
                )
                .stream()
                .map(this::convertToDTO)
                .toList();
    }


    // 12. State progress records

    @Transactional(readOnly = true)
    public List<ProjectProgressResponseDTO> getStateProgress(
            ProgressStatus status
    ) {

        State state = getLoggedInState();

        List<ProjectProgress> records;

        if (status == null) {

            records =
                    pr.findAllByAllocation_State_IdOrderBySubmittedDateDesc(
                            state.getId()
                    );

        } else {

            records =
                    pr.findAllByAllocation_State_IdAndStatusOrderBySubmittedDateDesc(
                            state.getId(),
                            status
                    );
        }

        return records.stream()
                .map(this::convertToDTO)
                .toList();
    }


    // 13. Central progress records

    @Transactional(readOnly = true)
    public List<ProjectProgressResponseDTO> getCentralProgress() {

        Central central = getLoggedInCentral();

        return pr.findAllByAllocation_Scheme_Central_IdOrderBySubmittedDateDesc(
                        central.getId()
                )
                .stream()
                .map(this::convertToDTO)
                .toList();
    }


    // 14. Allocation-specific progress history

    @Transactional(readOnly = true)
    public List<ProjectProgressResponseDTO> getAllocationProgress(
            Long allocationId
    ) {

        SchemeAllocation allocation =
                getAllocation(allocationId);

        validateAccess(allocation);

        return pr.findAllByAllocation_IdOrderBySubmittedDateDesc(
                        allocationId
                )
                .stream()
                .map(this::convertToDTO)
                .toList();
    }


    // 15. Review progress - State

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public ProjectProgressResponseDTO reviewProgress(
            Long progressId,
            ProgressReviewDTO dto
    ) {

        State state = getLoggedInState();

        if (dto.getStatus() != ProgressStatus.APPROVED &&
                dto.getStatus() != ProgressStatus.REJECTED) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Status must be APPROVED or REJECTED"
            );
        }

        ProjectProgress existing =
                pr.findById(progressId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Progress record not found"
                        ));

        if (!existing.getAllocation().getState().getId()
                .equals(state.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This project does not belong to your State"
            );
        }

        SchemeAllocation allocation = lockAllocation(
                existing.getAllocation().getId()
        );

        validateAccess(allocation);

        ProjectProgress progress =
                pr.findByIdForUpdate(progressId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Progress record not found"
                        ));

        entityManager.refresh(
                progress,
                LockModeType.PESSIMISTIC_WRITE
        );

        if (progress.getStatus() != ProgressStatus.PENDING) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Progress has already been reviewed"
            );
        }

        if (allocation.getStatus() != AllocationStatus.IN_PROGRESS) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Project is not in progress"
            );
        }

        String remarks = validateText(
                dto.getRemarks(),
                "Review remarks",
                dto.getStatus() == ProgressStatus.REJECTED
        );

        if (dto.getStatus() == ProgressStatus.APPROVED) {

            validatePercentage(
                    progress.getProgressPercentage(),
                    allocation
            );

            allocation.setProgressPercentage(
                    progress.getProgressPercentage()
            );

            ar.save(allocation);

            if (remarks == null) {

                remarks = "Project progress verified successfully";
            }
        }

        progress.setStatus(dto.getStatus());
        progress.setRemarks(remarks);
        progress.setReviewedBy(state);
        progress.setReviewedDate(LocalDateTime.now());

        return convertToDTO(pr.save(progress));
    }


    // 16. Mark project as completed - State

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public String completeProject(Long allocationId) {

        State state = getLoggedInState();

        SchemeAllocation existing =
                getAllocation(allocationId);

        if (!existing.getState().getId().equals(state.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This project does not belong to your State"
            );
        }

        SchemeAllocation allocation =
                lockAllocation(allocationId);

        validateAccess(allocation);

        if (allocation.getStatus() != AllocationStatus.IN_PROGRESS) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only in-progress projects can be completed"
            );
        }

        if (allocation.getProgressPercentage() != 100) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Approved physical progress must be 100%"
            );
        }

        if (pr.existsByAllocation_IdAndStatus(
                allocationId,
                ProgressStatus.PENDING
        )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Pending progress updates must be reviewed first"
            );
        }

        if (fr.existsByAllocation_IdAndStatus(
                allocationId,
                UtilizationStatus.PENDING
        )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Pending expenditure claims must be reviewed first"
            );
        }

        allocation.setStatus(AllocationStatus.COMPLETED);

        ar.save(allocation);

        return "Project completed successfully";
    }


    // 17. Project summary

    @Transactional(readOnly = true)
    public ProjectProgressSummaryDTO getProjectSummary(
            Long allocationId
    ) {

        SchemeAllocation allocation =
                getAllocation(allocationId);

        validateAccess(allocation);

        return convertToSummary(allocation);
    }


    // 18. Central monitoring of all owned projects

    @Transactional(readOnly = true)
    public List<ProjectProgressSummaryDTO> getCentralProjects() {

        Central central = getLoggedInCentral();

        return ar.findAllByScheme_Central_Id(central.getId())
                .stream()
                .map(this::convertToSummary)
                .toList();
    }


    // 19. Download supporting photo

    @Transactional(readOnly = true)
    public Resource getPhoto(Long progressId) {

        ProjectProgress progress =
                pr.findById(progressId)
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Progress record not found"
                        ));

        validateAccess(progress.getAllocation());

        return fileStorageService.loadFile(
                progress.getPhotoPath()
        );
    }


    // 20. Convert into response DTO

    private ProjectProgressResponseDTO convertToDTO(
            ProjectProgress progress
    ) {

        SchemeAllocation allocation =
                progress.getAllocation();

        ProjectProgressResponseDTO dto =
                new ProjectProgressResponseDTO();

        dto.setId(progress.getId());

        dto.setAllocationId(allocation.getId());
        dto.setSchemeId(allocation.getScheme().getId());
        dto.setSchemeName(allocation.getScheme().getName());
        dto.setProjectName(allocation.getProjectName());

        dto.setAgencyId(allocation.getAgency().getId());
        dto.setAgencyName(allocation.getAgency().getAgencyName());

        dto.setStateId(allocation.getState().getId());
        dto.setStateName(allocation.getState().getName());

        dto.setProgressPercentage(
                progress.getProgressPercentage()
        );

        dto.setApprovedProgressPercentage(
                allocation.getProgressPercentage()
        );

        dto.setWorkCompleted(progress.getWorkCompleted());
        dto.setChallenges(progress.getChallenges());

        dto.setPhotoName(progress.getPhotoName());
        dto.setPhotoUrl(
                "/api/progress/photo/" + progress.getId()
        );

        dto.setStatus(progress.getStatus());
        dto.setSubmittedDate(progress.getSubmittedDate());
        dto.setReviewedDate(progress.getReviewedDate());
        dto.setRemarks(progress.getRemarks());

        if (progress.getReviewedBy() != null) {

            dto.setReviewedBy(
                    progress.getReviewedBy().getName()
            );
        }

        return dto;
    }


    // 21. Convert into summary DTO

    private ProjectProgressSummaryDTO convertToSummary(
            SchemeAllocation allocation
    ) {

        BigDecimal allocated = allocation.getFundReleased();

        BigDecimal utilized = allocation.getFundUtilized();

        BigDecimal financialProgress = BigDecimal.ZERO;

        if (allocated.compareTo(BigDecimal.ZERO) > 0) {

            financialProgress = utilized
                    .multiply(BigDecimal.valueOf(100))
                    .divide(allocated, 2, RoundingMode.HALF_UP);
        }

        ProjectProgressSummaryDTO dto =
                new ProjectProgressSummaryDTO();

        dto.setAllocationId(allocation.getId());
        dto.setSchemeName(allocation.getScheme().getName());
        dto.setProjectName(allocation.getProjectName());
        dto.setAgencyName(allocation.getAgency().getAgencyName());
        dto.setStateName(allocation.getState().getName());
        dto.setLocation(allocation.getLocation());

        dto.setAllocatedAmount(allocated);
        dto.setUtilizedAmount(utilized);

        dto.setRemainingAmount(
                allocation.getStatus() == AllocationStatus.CANCELLED
                        ? BigDecimal.ZERO
                        : allocated.subtract(utilized)
        );

        dto.setFinancialProgressPercentage(financialProgress);

        dto.setPhysicalProgressPercentage(
                allocation.getProgressPercentage()
        );

        dto.setStartDate(allocation.getStartDate());
        dto.setExpectedEndDate(allocation.getExpectedEndDate());
        dto.setStatus(allocation.getStatus());

        return dto;
    }

}