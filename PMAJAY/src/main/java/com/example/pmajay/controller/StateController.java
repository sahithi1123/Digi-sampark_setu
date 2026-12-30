package com.example.pmajay.controller;

import com.example.pmajay.dto.AgencyResponseDTO;
import com.example.pmajay.dto.RegionDTO;
import com.example.pmajay.model.Agency;
import com.example.pmajay.model.RegionType;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.pmajay.model.State;
import com.example.pmajay.services.StateServices;

import java.util.List;

@RestController
@RequestMapping("/api/state")
public class StateController {

    @Autowired
    StateServices ss;

    @PostMapping("/register")
    public ResponseEntity<?> r1(@RequestBody State state) {
        String resp = ss.registerState(state);
        if (resp.equals("Registered Successfully")) {
            return ResponseEntity.status(HttpStatus.CREATED).body(resp);
        }
        return ResponseEntity.status(HttpStatus.CONFLICT).body(resp);
    }

    @GetMapping("/agencies")
    public ResponseEntity<List<AgencyResponseDTO>> agencies() {

        return ResponseEntity.ok(ss.agencies());

    }

    @GetMapping("/regions")
    public ResponseEntity<List<RegionDTO>> getRegions(
            @RequestParam("type") RegionType type) {

        return ResponseEntity.ok(ss.getRegions(type));
    }


}
