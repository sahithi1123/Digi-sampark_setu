package com.example.pmajay.controller;

import com.example.pmajay.dto.*;
import com.example.pmajay.model.ComplaintStatus;
import com.example.pmajay.services.ComplaintServices;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.core.JsonProcessingException;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/complaint")
public class ComplaintController {

    @Autowired
    ComplaintServices cs;

    @Autowired
    ObjectMapper objectMapper;


    // 1. Citizen views eligible schemes

    @GetMapping("/schemes")
    public ResponseEntity<List<ComplaintOptionDTO>> getSchemes() {

        return ResponseEntity.ok(
                cs.getEligibleSchemes()
        );
    }


    // 2. Citizen views projects under selected scheme

    @GetMapping("/projects/{schemeId}")
    public ResponseEntity<List<ComplaintOptionDTO>> getProjects(
            @PathVariable Long schemeId) {

        return ResponseEntity.ok(
                cs.getEligibleProjects(schemeId)
        );
    }


    // 3. Citizen submits complaint with optional evidence

    @PostMapping(
            value = "/submit",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<ComplaintResponseDTO> submitComplaint(
            @RequestParam("data") String data,
            @RequestParam(
                    value = "evidence",
                    required = false
            ) MultipartFile evidence) {

        ComplaintRequestDTO dto;

        try {

            dto = objectMapper.readValue(
                    data,
                    ComplaintRequestDTO.class
            );

        } catch (JsonProcessingException e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid complaint JSON"
            );
        }

        if (dto == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Complaint details are required"
            );
        }

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(cs.submitComplaint(dto, evidence));
    }


    // 4. Role-based complaint history

    @GetMapping
    public ResponseEntity<List<ComplaintResponseDTO>> getComplaints(
            @RequestParam(required = false)
            ComplaintStatus status) {

        return ResponseEntity.ok(
                cs.getComplaints(status)
        );
    }


    // 5. View individual complaint

    @GetMapping("/{id}")
    public ResponseEntity<ComplaintResponseDTO> getComplaint(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                cs.getComplaint(id)
        );
    }


    // 6. State views eligible agencies

    @GetMapping("/agencies/{id}")
    public ResponseEntity<List<ComplaintOptionDTO>> getAgencies(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                cs.getAssignableAgencies(id)
        );
    }


    // 7. State assigns complaint to agency

    @PutMapping("/assign/{id}")
    public ResponseEntity<ComplaintResponseDTO> assignComplaint(
            @PathVariable Long id,
            @RequestBody ComplaintAssignDTO dto) {

        return ResponseEntity.ok(
                cs.assignComplaint(id, dto)
        );
    }


    // 8. Agency starts working on complaint

    @PutMapping("/start/{id}")
    public ResponseEntity<ComplaintResponseDTO> startComplaint(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                cs.startComplaint(id)
        );
    }


    // 9. Agency submits resolution

    @PutMapping("/resolution/{id}")
    public ResponseEntity<ComplaintResponseDTO> submitResolution(
            @PathVariable Long id,
            @RequestBody ComplaintResolutionDTO dto) {

        return ResponseEntity.ok(
                cs.submitResolution(id, dto)
        );
    }


    // 10. State reviews complaint

    @PutMapping("/review/{id}")
    public ResponseEntity<ComplaintResponseDTO> reviewComplaint(
            @PathVariable Long id,
            @RequestBody ComplaintReviewDTO dto) {

        return ResponseEntity.ok(
                cs.reviewComplaint(id, dto)
        );
    }


    // 11. Authorized supporting evidence download

    @GetMapping("/evidence/{id}")
    public ResponseEntity<Resource> getEvidence(
            @PathVariable Long id) {

        Resource resource = cs.getEvidence(id);

        String filename = resource.getFilename();

        String extension = filename != null &&
                filename.endsWith(".png")
                ? ".png" : ".jpg";

        return ResponseEntity.ok()

                .contentType(
                        MediaType.APPLICATION_OCTET_STREAM
                )

                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"complaint-photo"
                                + extension + "\""
                )

                .header(
                        "X-Content-Type-Options",
                        "nosniff"
                )

                .cacheControl(CacheControl.noStore())

                .body(resource);
    }

}