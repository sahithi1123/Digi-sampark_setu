package com.example.pmajay.controller;

import java.util.HashMap;
import java.util.Map;

import com.example.pmajay.dto.ProfileDTO;
import com.example.pmajay.services.UserServices;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

import com.example.pmajay.model.User;
import com.example.pmajay.repository.UserRepository;
 
@RestController
@RequestMapping("/api/user")
public class UserController {

    @Autowired
    private UserRepository ur;

    @Autowired
    private UserServices us;

    @Autowired
    private HttpSession session;

    @Autowired
    private BCryptPasswordEncoder passwordEncoder;

@PostMapping("/login")
public ResponseEntity<?> login(@RequestBody User loginRequest) {
    User user = ur.findByEmail(loginRequest.getEmail());
    if (user == null || !passwordEncoder.matches(loginRequest.getPassword(), user.getPassword())) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                             .body("Invalid email or password");
    }
    session.setAttribute("loggedInId",user.getId());
    Map<String, Object> response = new HashMap<>();
    response.put("id", user.getId());
    response.put("email", user.getEmail());
    response.put("role", user.getRole());

    return ResponseEntity.ok(response);
}
    @GetMapping("/profile")
    public ResponseEntity<?>  profile(){
        Long id=(Long) session.getAttribute("loggedInId");
        if (id == null) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body("Please login first");
        }

        ProfileDTO dto = us.profile(id);

        return ResponseEntity.ok(dto);
    }


}
 