package com.cantina.api.web;

import com.cantina.api.dto.AuthDtos.UserResponse;
import com.cantina.api.security.AppUserDetails;
import com.cantina.api.service.StudentAdminService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/students")
@PreAuthorize("hasRole('ADMIN')")
public class AdminStudentController {

    private final StudentAdminService studentAdminService;

    public AdminStudentController(StudentAdminService studentAdminService) {
        this.studentAdminService = studentAdminService;
    }

    /** GET /api/v1/admin/students */
    @GetMapping
    public List<UserResponse> list() {
        return studentAdminService.listStudents();
    }

    /** PATCH /api/v1/admin/students/{id}/unblock */
    @PatchMapping("/{id}/unblock")
    public UserResponse unblock(@PathVariable Long id,
                                @AuthenticationPrincipal AppUserDetails principal) {
        return studentAdminService.unblock(id, principal.getId());
    }

    /** PATCH /api/v1/admin/students/{id}/block */
    @PatchMapping("/{id}/block")
    public UserResponse block(@PathVariable Long id,
                              @RequestParam(required = false) String reason,
                              @AuthenticationPrincipal AppUserDetails principal) {
        return studentAdminService.block(id, principal.getId(), reason);
    }
}
