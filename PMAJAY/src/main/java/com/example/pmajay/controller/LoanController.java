package com.example.pmajay.controller;

import com.example.pmajay.dto.LoanRequestDTO;
import com.example.pmajay.dto.LoanReviewDTO;
import com.example.pmajay.dto.LoanResponseDTO;
import com.example.pmajay.model.LoanStatus;
import com.example.pmajay.services.LoanServices;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/loan")
public class LoanController {

    @Autowired
    LoanServices ls;


    // 1. State submits loan request

    @PostMapping("/request")
    public ResponseEntity<LoanResponseDTO> requestLoan(
            @RequestBody LoanRequestDTO dto) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ls.requestLoan(dto));
    }


    // 2. State views its own loan requests

    @GetMapping("/state")
    public ResponseEntity<List<LoanResponseDTO>> getStateLoans(
            @RequestParam(required = false) LoanStatus status) {

        return ResponseEntity.ok(ls.getStateLoans(status));
    }


    // 3. Central views all loan requests

    @GetMapping("/central")
    public ResponseEntity<List<LoanResponseDTO>> getCentralLoans(
            @RequestParam(required = false) LoanStatus status) {

        return ResponseEntity.ok(ls.getCentralLoans(status));
    }


    // 4. View individual loan details

    @GetMapping("/{id}")
    public ResponseEntity<LoanResponseDTO> getLoan(
            @PathVariable Long id) {

        return ResponseEntity.ok(ls.getLoan(id));
    }


    // 5. Central approves or rejects loan

    @PutMapping("/review/{id}")
    public ResponseEntity<LoanResponseDTO> reviewLoan(
            @PathVariable Long id,
            @RequestBody LoanReviewDTO dto) {

        return ResponseEntity.ok(ls.reviewLoan(id, dto));
    }


    // 6. Central confirms fund release

    @PutMapping("/release/{id}")
    public ResponseEntity<LoanResponseDTO> releaseLoan(
            @PathVariable Long id) {

        return ResponseEntity.ok(ls.releaseLoan(id));
    }

}