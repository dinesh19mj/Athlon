package com.athlon.identityservice.admin.controller;

import com.athlon.identityservice.admin.dto.HeroBannerDto;
import com.athlon.identityservice.admin.dto.HeroSettingsDto;
import com.athlon.identityservice.admin.dto.SaveHeroBannerRequest;
import com.athlon.identityservice.admin.service.HeroBannerService;
import com.athlon.identityservice.dto.response.ApiResponse;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/identity/admin/banners")
public class AdminHeroBannerController {

    private final HeroBannerService bannerService;

    public AdminHeroBannerController(HeroBannerService bannerService) {
        this.bannerService = bannerService;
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

    @GetMapping("/settings")
    public ResponseEntity<ApiResponse<HeroSettingsDto>> getHeroSettings() {
        return ResponseEntity.ok(ApiResponse.success("Hero settings retrieved", bannerService.getHeroSettings()));
    }

    @PutMapping("/settings")
    public ResponseEntity<ApiResponse<HeroSettingsDto>> updateHeroSettings(
            @RequestBody HeroSettingsDto request,
            @RequestHeader(value = "X-User-Id", required = false) String adminUserIdHeader
    ) {
        HeroSettingsDto updated = bannerService.updateHeroSettings(request, parseAdminId(adminUserIdHeader));
        return ResponseEntity.ok(ApiResponse.success("Hero settings updated successfully", updated));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<HeroBannerDto>>> getAllBanners() {
        List<HeroBannerDto> list = bannerService.getAllForAdmin();
        return ResponseEntity.ok(ApiResponse.success("Hero banners retrieved successfully", list));
    }

    @PostMapping(value = "/upload-image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<Map<String, String>>> uploadBannerImage(
            @RequestParam("file") MultipartFile file
    ) {
        String url = bannerService.uploadBannerImage(file);
        return ResponseEntity.ok(ApiResponse.success("Hero banner image uploaded successfully", Map.of("url", url)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<HeroBannerDto>> createBanner(
            @RequestBody SaveHeroBannerRequest request,
            @RequestHeader(value = "X-User-Id", required = false) String adminUserIdHeader
    ) {
        HeroBannerDto created = bannerService.createBanner(request, parseAdminId(adminUserIdHeader));
        return ResponseEntity.ok(ApiResponse.success("Hero banner created successfully", created));
    }

    @PutMapping("/{bannerUuid}")
    public ResponseEntity<ApiResponse<HeroBannerDto>> updateBanner(
            @PathVariable("bannerUuid") UUID bannerUuid,
            @RequestBody SaveHeroBannerRequest request,
            @RequestHeader(value = "X-User-Id", required = false) String adminUserIdHeader
    ) {
        HeroBannerDto updated = bannerService.updateBanner(bannerUuid, request, parseAdminId(adminUserIdHeader));
        return ResponseEntity.ok(ApiResponse.success("Hero banner updated successfully", updated));
    }

    @PatchMapping("/{bannerUuid}/toggle")
    public ResponseEntity<ApiResponse<HeroBannerDto>> toggleBanner(
            @PathVariable("bannerUuid") UUID bannerUuid,
            @RequestHeader(value = "X-User-Id", required = false) String adminUserIdHeader
    ) {
        HeroBannerDto toggled = bannerService.toggleActive(bannerUuid, parseAdminId(adminUserIdHeader));
        return ResponseEntity.ok(ApiResponse.success("Hero banner status updated", toggled));
    }

    @PatchMapping("/reorder")
    public ResponseEntity<ApiResponse<Void>> reorderBanners(
            @RequestBody List<UUID> orderedUuids,
            @RequestHeader(value = "X-User-Id", required = false) String adminUserIdHeader
    ) {
        bannerService.reorderBanners(orderedUuids, parseAdminId(adminUserIdHeader));
        return ResponseEntity.ok(ApiResponse.success("Hero banner order updated", null));
    }

    @DeleteMapping("/{bannerUuid}")
    public ResponseEntity<ApiResponse<Void>> deleteBanner(
            @PathVariable("bannerUuid") UUID bannerUuid,
            @RequestHeader(value = "X-User-Id", required = false) String adminUserIdHeader
    ) {
        bannerService.deleteBanner(bannerUuid, parseAdminId(adminUserIdHeader));
        return ResponseEntity.ok(ApiResponse.success("Hero banner deleted", null));
    }
}
