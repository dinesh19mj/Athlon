package com.athlon.identityservice.admin.controller;

import com.athlon.identityservice.admin.dto.FestivalAnimationDto;
import com.athlon.identityservice.admin.dto.SaveFestivalAnimationRequest;
import com.athlon.identityservice.admin.dto.ScheduleFestivalRequest;
import com.athlon.identityservice.admin.service.FestivalAnimationService;
import com.athlon.identityservice.dto.response.ApiResponse;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/identity/admin/festivals")
public class AdminFestivalController {

    private final FestivalAnimationService festivalService;

    public AdminFestivalController(FestivalAnimationService festivalService) {
        this.festivalService = festivalService;
    }

    private Long parseAdminId(String header) {
        if (header != null && !header.trim().isEmpty() && !"undefined".equalsIgnoreCase(header) && !"null".equalsIgnoreCase(header)) {
            try {
                return Long.parseLong(header.trim());
            } catch (Exception ignored) {
            }
        }
        return null;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<FestivalAnimationDto>>> getAllFestivals() {
        List<FestivalAnimationDto> list = festivalService.getAllForAdmin();
        return ResponseEntity.ok(ApiResponse.success("Festival animations retrieved successfully", list));
    }

    @PostMapping(value = "/upload-banner", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<Map<String, String>>> uploadBannerImage(
            @RequestParam("file") MultipartFile file
    ) {
        String url = festivalService.uploadBannerImage(file);
        return ResponseEntity.ok(ApiResponse.success("Festival banner uploaded successfully", Map.of("url", url)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<FestivalAnimationDto>> createFestival(
            @RequestBody SaveFestivalAnimationRequest request,
            @RequestHeader(value = "X-User-Id", required = false) String adminUserIdHeader
    ) {
        FestivalAnimationDto created = festivalService.createFestival(request, parseAdminId(adminUserIdHeader));
        return ResponseEntity.ok(ApiResponse.success("Festival animation created successfully", created));
    }

    @PutMapping("/{festivalUuid}")
    public ResponseEntity<ApiResponse<FestivalAnimationDto>> updateFestival(
            @PathVariable("festivalUuid") UUID festivalUuid,
            @RequestBody SaveFestivalAnimationRequest request,
            @RequestHeader(value = "X-User-Id", required = false) String adminUserIdHeader
    ) {
        FestivalAnimationDto updated = festivalService.updateFestival(festivalUuid, request, parseAdminId(adminUserIdHeader));
        return ResponseEntity.ok(ApiResponse.success("Festival animation updated successfully", updated));
    }

    @PostMapping("/{festivalUuid}/schedule")
    public ResponseEntity<ApiResponse<FestivalAnimationDto>> scheduleFestival(
            @PathVariable("festivalUuid") UUID festivalUuid,
            @RequestBody ScheduleFestivalRequest request,
            @RequestHeader(value = "X-User-Id", required = false) String adminUserIdHeader
    ) {
        FestivalAnimationDto scheduled = festivalService.scheduleFestival(festivalUuid, request, parseAdminId(adminUserIdHeader));
        return ResponseEntity.ok(ApiResponse.success("Festival schedule updated successfully", scheduled));
    }

    @PostMapping("/{festivalUuid}/activate")
    public ResponseEntity<ApiResponse<FestivalAnimationDto>> activateFestival(
            @PathVariable("festivalUuid") UUID festivalUuid,
            @RequestHeader(value = "X-User-Id", required = false) String adminUserIdHeader
    ) {
        FestivalAnimationDto active = festivalService.activateFestival(festivalUuid, parseAdminId(adminUserIdHeader));
        return ResponseEntity.ok(ApiResponse.success("Festival animation activated live", active));
    }

    @PostMapping("/deactivate-all")
    public ResponseEntity<ApiResponse<Void>> deactivateAll(
            @RequestHeader(value = "X-User-Id", required = false) String adminUserIdHeader
    ) {
        festivalService.deactivateAll(parseAdminId(adminUserIdHeader));
        return ResponseEntity.ok(ApiResponse.success("All active festival animations stopped", null));
    }

    @DeleteMapping("/{festivalUuid}")
    public ResponseEntity<ApiResponse<Void>> deleteFestival(
            @PathVariable("festivalUuid") UUID festivalUuid,
            @RequestHeader(value = "X-User-Id", required = false) String adminUserIdHeader
    ) {
        festivalService.deleteFestival(festivalUuid, parseAdminId(adminUserIdHeader));
        return ResponseEntity.ok(ApiResponse.success("Custom festival animation deleted", null));
    }
}
