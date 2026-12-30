package com.example.pmajay.controller;

import java.util.List;

import com.example.pmajay.dto.*;
import com.example.pmajay.model.ProgressStatus;
import com.example.pmajay.services.ProjectProgressServices;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/progress")
public class ProjectProgressController {

    @Autowired
    private ProjectProgressServices ps;


    // Submit progress - Agency

    @PostMapping(
            value = "/submit",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<ProjectProgressResponseDTO> submit(

            @ModelAttribute ProjectProgressRequestDTO dto,

            @RequestParam("photo") MultipartFile photo

    ) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ps.submitProgress(dto, photo));
    }


    // Agency progress history

    @GetMapping("/agency")
    public List<ProjectProgressResponseDTO> agencyProgress() {

        return ps.getAgencyProgress();
    }


    // State progress records

    @GetMapping("/state")
    public List<ProjectProgressResponseDTO> stateProgress(

            @RequestParam(
                    value = "status",
                    required = false
            ) ProgressStatus status

    ) {

        return ps.getStateProgress(status);
    }


    // Central progress history

    @GetMapping("/central")
    public List<ProjectProgressResponseDTO> centralProgress() {

        return ps.getCentralProgress();
    }


    // Allocation progress history

    @GetMapping("/allocation/{allocationId}")
    public List<ProjectProgressResponseDTO> allocationProgress(

            @PathVariable("allocationId") Long allocationId

    ) {

        return ps.getAllocationProgress(allocationId);
    }


    // Review progress - State

    @PutMapping("/review/{progressId}")
    public ResponseEntity<ProjectProgressResponseDTO> review(

            @PathVariable("progressId") Long progressId,

            @RequestBody ProgressReviewDTO dto

    ) {

        return ResponseEntity.ok(
                ps.reviewProgress(progressId, dto)
        );
    }


    // Complete project - State

    @PutMapping("/complete/{allocationId}")
    public ResponseEntity<String> complete(

            @PathVariable("allocationId") Long allocationId

    ) {

        return ResponseEntity.ok(
                ps.completeProject(allocationId)
        );
    }


    // Project summary

    @GetMapping("/summary/{allocationId}")
    public ProjectProgressSummaryDTO summary(

            @PathVariable("allocationId") Long allocationId

    ) {

        return ps.getProjectSummary(allocationId);
    }


    // Central project monitoring

    @GetMapping("/central/projects")
    public List<ProjectProgressSummaryDTO> centralProjects() {

        return ps.getCentralProjects();
    }


    // Download supporting photo

    @GetMapping("/photo/{progressId}")
    public ResponseEntity<Resource> photo(

            @PathVariable("progressId") Long progressId

    ) {

        Resource resource = ps.getPhoto(progressId);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"" +
                                resource.getFilename() + "\""
                )
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(resource);
    }

}