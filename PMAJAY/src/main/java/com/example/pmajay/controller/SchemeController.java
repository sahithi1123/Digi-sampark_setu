package com.example.pmajay.controller;

import java.util.List;

import com.example.pmajay.dto.SchemeRequestDTO;
import com.example.pmajay.dto.SchemeResponseDTO;
import com.example.pmajay.dto.SchemeUpdateDTO;
import com.example.pmajay.services.SchemeServices;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/scheme")
@CrossOrigin(
        origins = "http://localhost:5173",
        allowCredentials = "true"
)
public class SchemeController {

    @Autowired
    SchemeServices ss;


    // Add Scheme

    @PostMapping("/add/{stateId}")
    public ResponseEntity<?> add(
            @PathVariable("stateId") Long stateId,
            @RequestBody SchemeRequestDTO dto) {

        String resp = ss.addScheme(dto, stateId);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(resp);
    }


    // Retrieve Schemes based on user role

    @GetMapping
    public ResponseEntity<List<SchemeResponseDTO>> getSchemes(
            @RequestParam(
                    value = "stateId",
                    required = false
            ) Long stateId) {

        return ResponseEntity.ok(ss.getSchemes(stateId));
    }

    @PutMapping("/update/{schemeId}")
    public ResponseEntity<?> updateScheme(
            @PathVariable("schemeId") Long schemeId,
            @RequestBody SchemeUpdateDTO dto) {

        String response = ss.updateScheme(schemeId, dto);

        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/delete/{schemeId}")
    public ResponseEntity<?> deleteScheme(
            @PathVariable("schemeId") Long schemeId) {

        String response = ss.deleteScheme(schemeId);

        return ResponseEntity.ok(response);
    }

}