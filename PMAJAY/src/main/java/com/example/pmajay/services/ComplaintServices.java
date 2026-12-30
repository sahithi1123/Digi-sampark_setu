package com.example.pmajay.services;

import com.example.pmajay.dto.*;
import com.example.pmajay.model.*;
import com.example.pmajay.repository.*;

import jakarta.servlet.http.HttpSession;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
public class ComplaintServices {

    @Autowired
    ComplaintRepository complaintRepo;

    @Autowired
    UserRepository ur;

    @Autowired
    CitizenRepository citizenRepo;

    @Autowired
    StateRepository stateRepo;

    @Autowired
    AgencyRepository agencyRepo;

    @Autowired
    SchemeRepository schemeRepo;

    @Autowired
    SchemeAllocationRepository allocationRepo;

    @Autowired
    HttpSession session;


    // Private complaint evidence directory

    private final Path uploadDirectory = Paths.get(
            "uploads", "complaints"
    ).toAbsolutePath().normalize();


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


    // 2. Role validation

    private User requireRole(Role role) {

        User user = getLoggedInUser();

        if (user.getRole() != role) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "You are not authorized to perform this action"
            );
        }

        return user;
    }


    // 3. Retrieve logged-in citizen

    private Citizen getLoggedInCitizen() {

        User user = requireRole(Role.CITIZEN);

        return citizenRepo.findByUser_Id(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Citizen account not found"
                ));
    }


    // 4. Retrieve logged-in State

    private State getLoggedInState() {

        User user = requireRole(Role.STATE);

        return stateRepo.findByUser_Id(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "State account not found"
                ));
    }


    // 5. Retrieve logged-in agency

    private Agency getLoggedInAgency() {

        User user = requireRole(Role.AGENCY);

        return agencyRepo.findByUser_Id(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Agency account not found"
                ));
    }


    // 6. Retrieve citizen's registered State

    private State getCitizenState(Citizen citizen) {

        State state = stateRepo.findByNameIgnoreCase(
                citizen.getCstate()
        );

        if (state == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Citizen's registered State is not available"
            );
        }

        return state;
    }


    // 7. Validate required text fields

    private String validateText(
            String value,
            String fieldName,
            int maxLength) {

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
                    fieldName + " cannot exceed "
                            + maxLength + " characters"
            );
        }

        return value;
    }


    // 8. Retrieve complaint with database lock

    private Complaint getComplaintForUpdate(Long id) {

        return complaintRepo.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Complaint not found"
                ));
    }


    // 9. Check complaint belongs to State

    private void validateStateOwnership(
            Complaint complaint,
            State state) {

        if (!complaint.getState().getId().equals(
                state.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This complaint does not belong to your State"
            );
        }
    }


    // 10. Check complaint belongs to assigned agency

    private void validateAgencyOwnership(
            Complaint complaint,
            Agency agency) {

        if (complaint.getAgency() == null ||
                !complaint.getAgency().getId().equals(
                        agency.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This complaint is not assigned to your agency"
            );
        }
    }


    // 11. Check complaint access

    private void validateAccess(
            Complaint complaint,
            User user) {

        switch (user.getRole()) {

            case CITIZEN:

                Citizen citizen = getLoggedInCitizen();

                if (!complaint.getCitizen().getId().equals(
                        citizen.getId())) {

                    throw new ResponseStatusException(
                            HttpStatus.FORBIDDEN,
                            "You cannot access this complaint"
                    );
                }

                break;

            case STATE:

                validateStateOwnership(
                        complaint,
                        getLoggedInState()
                );

                break;

            case AGENCY:

                validateAgencyOwnership(
                        complaint,
                        getLoggedInAgency()
                );

                break;

            case CENTRAL:

                // Central can monitor all complaints

                break;

            default:

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Access denied"
                );
        }
    }


    // 12. Save optional supporting photo

    private void saveEvidence(
            Complaint complaint,
            MultipartFile file) {

        if (file == null || file.isEmpty()) {
            return;
        }

        if (file.getSize() > 5 * 1024 * 1024) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Photo size cannot exceed 5 MB"
            );
        }

        try {

            byte[] bytes = file.getBytes();

            // Basic file signature validation

            boolean jpeg = bytes.length >= 3 &&
                    (bytes[0] & 0xff) == 0xff &&
                    (bytes[1] & 0xff) == 0xd8 &&
                    (bytes[2] & 0xff) == 0xff;

            boolean png = bytes.length >= 8 &&
                    (bytes[0] & 0xff) == 0x89 &&
                    bytes[1] == 0x50 &&
                    bytes[2] == 0x4e &&
                    bytes[3] == 0x47 &&
                    bytes[4] == 0x0d &&
                    bytes[5] == 0x0a &&
                    bytes[6] == 0x1a &&
                    bytes[7] == 0x0a;

            if (!jpeg && !png) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Only JPEG and PNG photos are allowed"
                );
            }

            String extension = jpeg ? ".jpg" : ".png";

            String storedName =
                    UUID.randomUUID() + extension;

            Files.createDirectories(uploadDirectory);

            Path filePath = uploadDirectory
                    .resolve(storedName)
                    .normalize();

            Files.write(
                    filePath,
                    bytes,
                    StandardOpenOption.CREATE_NEW
            );

            // Remove uploaded file if database transaction fails

            TransactionSynchronizationManager
                    .registerSynchronization(
                            new TransactionSynchronization() {

                                @Override
                                public void afterCompletion(int status) {

                                    if (status != STATUS_COMMITTED) {

                                        try {
                                            Files.deleteIfExists(filePath);
                                        } catch (IOException e) {
                                            System.err.println(
                                                    "Evidence cleanup failed: "
                                                            + storedName
                                            );
                                        }
                                    }
                                }
                            }
                    );

            complaint.setEvidenceName(
                    "complaint-photo" + extension
            );

            complaint.setEvidencePath(storedName);

        } catch (IOException e) {

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to save supporting evidence"
            );
        }
    }


    // 13. Convert entity to Response DTO

    private ComplaintResponseDTO convertToDTO(
            Complaint complaint,
            Role role) {

        ComplaintResponseDTO dto =
                new ComplaintResponseDTO();

        dto.setId(complaint.getId());

        dto.setSubject(complaint.getSubject());
        dto.setDescription(complaint.getDescription());

        dto.setCategory(complaint.getCategory());
        dto.setStatus(complaint.getStatus());
        dto.setLocation(complaint.getLocation());


        // Citizen identity is available to the citizen and State

        if (role == Role.CITIZEN || role == Role.STATE) {

            dto.setCitizenId(
                    complaint.getCitizen().getId()
            );

            dto.setCitizenName(
                    complaint.getCitizen().getName()
            );
        }


        // State

        dto.setStateId(complaint.getState().getId());
        dto.setStateName(complaint.getState().getName());


        // Scheme

        dto.setSchemeId(complaint.getScheme().getId());
        dto.setSchemeName(complaint.getScheme().getName());


        // Optional project

        if (complaint.getAllocation() != null) {

            dto.setAllocationId(
                    complaint.getAllocation().getId()
            );

            dto.setProjectName(
                    complaint.getAllocation().getProjectName()
            );
        }


        // Assigned agency

        if (complaint.getAgency() != null) {

            dto.setAgencyId(
                    complaint.getAgency().getId()
            );

            dto.setAgencyName(
                    complaint.getAgency().getAgencyName()
            );
        }


        // Evidence

        dto.setEvidenceName(complaint.getEvidenceName());

        if (complaint.getEvidencePath() != null) {

            dto.setEvidenceUrl(
                    "/api/complaint/evidence/" + complaint.getId()
            );
        }


        // Resolution

        dto.setResolutionDetails(
                complaint.getResolutionDetails()
        );

        dto.setRemarks(complaint.getRemarks());


        // Timeline

        dto.setCreatedAt(complaint.getCreatedAt());
        dto.setAssignedAt(complaint.getAssignedAt());
        dto.setStartedAt(complaint.getStartedAt());

        dto.setResolutionSubmittedAt(
                complaint.getResolutionSubmittedAt()
        );

        dto.setResolvedAt(complaint.getResolvedAt());
        dto.setRejectedAt(complaint.getRejectedAt());

        return dto;
    }


    // 14. Citizen views schemes belonging to their State

    @Transactional(readOnly = true)
    public List<ComplaintOptionDTO> getEligibleSchemes() {

        Citizen citizen = getLoggedInCitizen();

        State state = getCitizenState(citizen);

        List<Scheme> schemes =
                schemeRepo.findAllByState(state);

        List<ComplaintOptionDTO> result =
                new ArrayList<>();

        for (Scheme scheme : schemes) {

            result.add(new ComplaintOptionDTO(
                    scheme.getId(),
                    scheme.getName()
            ));
        }

        return result;
    }


    // 15. Citizen views projects under selected scheme

    @Transactional(readOnly = true)
    public List<ComplaintOptionDTO> getEligibleProjects(
            Long schemeId) {

        Citizen citizen = getLoggedInCitizen();

        State state = getCitizenState(citizen);

        Scheme scheme = schemeRepo.findById(schemeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Scheme not found"
                ));

        if (!scheme.getState().getId().equals(
                state.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Scheme does not belong to your State"
            );
        }

        List<SchemeAllocation> allocations =
                allocationRepo.findByScheme_Id(schemeId);

        List<ComplaintOptionDTO> result =
                new ArrayList<>();

        for (SchemeAllocation allocation : allocations) {

            if (allocation.getState().getId().equals(
                    state.getId()) &&
                    !"CANCELLED".equals(
                            String.valueOf(allocation.getStatus()))) {

                result.add(new ComplaintOptionDTO(
                        allocation.getId(),
                        allocation.getProjectName()
                ));
            }
        }

        return result;
    }


    // 16. Citizen submits complaint

    @Transactional
    public ComplaintResponseDTO submitComplaint(
            ComplaintRequestDTO dto,
            MultipartFile evidence) {

        Citizen citizen = getLoggedInCitizen();

        State state = getCitizenState(citizen);

        if (dto.getSchemeId() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please select a scheme"
            );
        }

        Scheme scheme = schemeRepo.findById(dto.getSchemeId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Scheme not found"
                ));


        // Scheme must belong to citizen's State

        if (!scheme.getState().getId().equals(
                state.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Scheme does not belong to your State"
            );
        }


        // Validate optional project

        SchemeAllocation allocation = null;

        if (dto.getAllocationId() != null) {

            allocation = allocationRepo.findById(
                    dto.getAllocationId()
            ).orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Project not found"
            ));

            if (!allocation.getScheme().getId().equals(
                    scheme.getId()) ||
                    !allocation.getState().getId().equals(
                            state.getId())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Project does not belong to the selected scheme"
                );
            }

            if ("CANCELLED".equals(
                    String.valueOf(allocation.getStatus()))) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Cannot submit a complaint against a cancelled allocation"
                );
            }
        }


        // Validate complaint information

        if (dto.getCategory() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please select a complaint category"
            );
        }

        Complaint complaint = new Complaint();

        complaint.setSubject(validateText(
                dto.getSubject(), "Subject", 255
        ));

        complaint.setDescription(validateText(
                dto.getDescription(), "Description", 2000
        ));

        complaint.setLocation(validateText(
                dto.getLocation(), "Location", 255
        ));

        complaint.setCategory(dto.getCategory());

        complaint.setStatus(ComplaintStatus.PENDING);

        complaint.setCitizen(citizen);
        complaint.setState(state);
        complaint.setScheme(scheme);
        complaint.setAllocation(allocation);

        complaint.setCreatedAt(LocalDateTime.now());


        // Save optional photo

        saveEvidence(complaint, evidence);

        Complaint savedComplaint =
                complaintRepo.save(complaint);

        return convertToDTO(
                savedComplaint, Role.CITIZEN
        );
    }


    // 17. State views eligible agencies for assignment

    @Transactional(readOnly = true)
    public List<ComplaintOptionDTO> getAssignableAgencies(
            Long complaintId) {

        State state = getLoggedInState();

        Complaint complaint =
                complaintRepo.findById(complaintId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Complaint not found"
                                ));

        validateStateOwnership(complaint, state);

        List<ComplaintOptionDTO> result =
                new ArrayList<>();


        // If complaint is project-specific,
        // only its implementing agency is eligible

        if (complaint.getAllocation() != null) {

            Agency agency =
                    complaint.getAllocation().getAgency();

            if (agency != null &&
                    agency.getState().getId().equals(
                            state.getId())) {

                result.add(new ComplaintOptionDTO(
                        agency.getId(),
                        agency.getAgencyName()
                ));
            }

        } else {

            // Scheme-level complaint:
            // State can select its registered agencies

            List<Agency> agencies =
                    agencyRepo.findByState(state);

            for (Agency agency : agencies) {

                result.add(new ComplaintOptionDTO(
                        agency.getId(),
                        agency.getAgencyName()
                ));
            }
        }

        return result;
    }


    // 18. State assigns complaint to an agency

    @Transactional
    public ComplaintResponseDTO assignComplaint(
            Long complaintId,
            ComplaintAssignDTO dto) {

        State state = getLoggedInState();

        Complaint complaint =
                getComplaintForUpdate(complaintId);

        validateStateOwnership(complaint, state);

        if (complaint.getStatus() != ComplaintStatus.PENDING) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only pending complaints can be assigned"
            );
        }

        if (dto.getAgencyId() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please select an agency"
            );
        }

        Agency agency = agencyRepo.findById(dto.getAgencyId())
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Agency not found"
                        ));

        if (!agency.getState().getId().equals(
                state.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Selected agency does not belong to your State"
            );
        }


        // Validate implementing agency

        if (complaint.getAllocation() != null &&
                !Objects.equals(
                        complaint.getAllocation()
                                .getAgency().getId(),
                        agency.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Complaint must be assigned to the project's implementing agency"
            );
        }

        complaint.setAgency(agency);

        complaint.setStatus(ComplaintStatus.ASSIGNED);

        complaint.setAssignedAt(LocalDateTime.now());

        return convertToDTO(
                complaintRepo.save(complaint),
                Role.STATE
        );
    }


    // 19. Agency starts working on complaint

    @Transactional
    public ComplaintResponseDTO startComplaint(Long id) {

        Agency agency = getLoggedInAgency();

        Complaint complaint = getComplaintForUpdate(id);

        validateAgencyOwnership(complaint, agency);

        if (complaint.getStatus() != ComplaintStatus.ASSIGNED) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only assigned complaints can be started"
            );
        }

        complaint.setStatus(ComplaintStatus.IN_PROGRESS);

        complaint.setStartedAt(LocalDateTime.now());

        return convertToDTO(
                complaintRepo.save(complaint),
                Role.AGENCY
        );
    }


    // 20. Agency submits corrective action details

    @Transactional
    public ComplaintResponseDTO submitResolution(
            Long id,
            ComplaintResolutionDTO dto) {

        Agency agency = getLoggedInAgency();

        Complaint complaint = getComplaintForUpdate(id);

        validateAgencyOwnership(complaint, agency);

        if (complaint.getStatus() != ComplaintStatus.IN_PROGRESS) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Complaint must be in progress"
            );
        }

        complaint.setResolutionDetails(
                validateText(
                        dto.getResolutionDetails(),
                        "Resolution details",
                        2000
                )
        );

        complaint.setStatus(
                ComplaintStatus.RESOLUTION_SUBMITTED
        );

        complaint.setResolutionSubmittedAt(
                LocalDateTime.now()
        );

        return convertToDTO(
                complaintRepo.save(complaint),
                Role.AGENCY
        );
    }


    // 21. State reviews complaint

    @Transactional
    public ComplaintResponseDTO reviewComplaint(
            Long id,
            ComplaintReviewDTO dto) {

        State state = getLoggedInState();

        Complaint complaint = getComplaintForUpdate(id);

        validateStateOwnership(complaint, state);

        ComplaintStatus requestedStatus = dto.getStatus();

        String remarks = validateText(
                dto.getRemarks(),
                "Review remarks",
                2000
        );


        // State resolves verified complaint

        if (requestedStatus == ComplaintStatus.RESOLVED) {

            if (complaint.getStatus() !=
                    ComplaintStatus.RESOLUTION_SUBMITTED &&
                    complaint.getStatus() !=
                            ComplaintStatus.PENDING) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Complaint is not ready for resolution"
                );
            }

            // State may directly resolve a pending complaint

            if (complaint.getStatus() ==
                    ComplaintStatus.PENDING) {

                complaint.setResolutionDetails(remarks);
            }

            complaint.setStatus(ComplaintStatus.RESOLVED);

            complaint.setResolvedAt(LocalDateTime.now());
        }


        // State rejects an invalid complaint

        else if (requestedStatus == ComplaintStatus.REJECTED) {

            if (complaint.getStatus() !=
                    ComplaintStatus.PENDING) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Only pending complaints can be rejected"
                );
            }

            complaint.setStatus(ComplaintStatus.REJECTED);

            complaint.setRejectedAt(LocalDateTime.now());
        }


        // State requests further corrective action

        else if (requestedStatus == ComplaintStatus.IN_PROGRESS) {

            if (complaint.getStatus() !=
                    ComplaintStatus.RESOLUTION_SUBMITTED) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "No submitted resolution available for review"
                );
            }

            complaint.setStatus(ComplaintStatus.IN_PROGRESS);

            complaint.setResolutionSubmittedAt(null);
        }

        else {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid review status"
            );
        }

        complaint.setRemarks(remarks);

        return convertToDTO(
                complaintRepo.save(complaint),
                Role.STATE
        );
    }


    // 22. Role-based complaint history

    @Transactional(readOnly = true)
    public List<ComplaintResponseDTO> getComplaints(
            ComplaintStatus status) {

        User user = getLoggedInUser();

        List<Complaint> complaints;

        switch (user.getRole()) {

            case CITIZEN:

                Long citizenId = getLoggedInCitizen().getId();

                complaints = status == null
                        ? complaintRepo
                          .findByCitizen_IdOrderByCreatedAtDesc(citizenId)
                        : complaintRepo
                          .findByCitizen_IdAndStatusOrderByCreatedAtDesc(
                                  citizenId, status
                          );

                break;


            case STATE:

                Long stateId = getLoggedInState().getId();

                complaints = status == null
                        ? complaintRepo
                          .findByState_IdOrderByCreatedAtDesc(stateId)
                        : complaintRepo
                          .findByState_IdAndStatusOrderByCreatedAtDesc(
                                  stateId, status
                          );

                break;


            case AGENCY:

                Long agencyId = getLoggedInAgency().getId();

                complaints = status == null
                        ? complaintRepo
                          .findByAgency_IdOrderByCreatedAtDesc(agencyId)
                        : complaintRepo
                          .findByAgency_IdAndStatusOrderByCreatedAtDesc(
                                  agencyId, status
                          );

                break;


            case CENTRAL:

                complaints = status == null
                        ? complaintRepo.findAllByOrderByCreatedAtDesc()
                        : complaintRepo.findByStatusOrderByCreatedAtDesc(
                        status
                );

                break;


            default:

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Access denied"
                );
        }

        List<ComplaintResponseDTO> result =
                new ArrayList<>();

        for (Complaint complaint : complaints) {

            result.add(convertToDTO(
                    complaint,
                    user.getRole()
            ));
        }

        return result;
    }


    // 23. View individual complaint

    @Transactional(readOnly = true)
    public ComplaintResponseDTO getComplaint(Long id) {

        User user = getLoggedInUser();

        Complaint complaint = complaintRepo.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Complaint not found"
                        ));

        validateAccess(complaint, user);

        return convertToDTO(complaint, user.getRole());
    }


    // 24. Authorized evidence download

    @Transactional(readOnly = true)
    public Resource getEvidence(Long id) {

        User user = getLoggedInUser();

        Complaint complaint = complaintRepo.findById(id)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Complaint not found"
                        ));

        validateAccess(complaint, user);

        if (complaint.getEvidencePath() == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No supporting evidence available"
            );
        }

        Path filePath = uploadDirectory.resolve(
                complaint.getEvidencePath()
        ).normalize();

        if (!filePath.startsWith(uploadDirectory) ||
                !Files.isRegularFile(filePath) ||
                Files.isSymbolicLink(filePath)) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Evidence file not found"
            );
        }

        return new FileSystemResource(filePath);
    }

}