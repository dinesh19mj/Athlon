package com.athlon.identityservice.admin.controller;

import com.athlon.identityservice.admin.dto.HeroBannerDto;
import com.athlon.identityservice.admin.dto.HeroSettingsDto;
import com.athlon.identityservice.admin.service.HeroBannerService;
import com.athlon.identityservice.dto.response.ApiResponse;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/identity/banners")
public class HeroBannerPublicController {

    private final HeroBannerService bannerService;

    public HeroBannerPublicController(HeroBannerService bannerService) {
        this.bannerService = bannerService;
    }

    @GetMapping("/settings")
    public ResponseEntity<ApiResponse<HeroSettingsDto>> getPublicHeroSettings() {
        return ResponseEntity.ok(ApiResponse.success("Hero settings retrieved", bannerService.getHeroSettings()));
    }

    @GetMapping("/active")
    public ResponseEntity<ApiResponse<List<HeroBannerDto>>> getActiveBanners(
            @RequestParam(value = "surface", defaultValue = "MARKETPLACE") String surface
    ) {
        List<HeroBannerDto> list = bannerService.getActiveBannersForSurface(surface);
        return ResponseEntity.ok(ApiResponse.success("Active hero banners retrieved", list));
    }

    @GetMapping("/images/{fileName:.+}")
    public ResponseEntity<Resource> getBannerImage(@PathVariable("fileName") String fileName) throws IOException {
        File file = bannerService.resolveBannerImageFile(fileName);
        if (file == null) {
            return ResponseEntity.notFound().build();
        }
        String contentType = Files.probeContentType(file.toPath());
        if (contentType == null || contentType.isBlank()) {
            String lower = fileName.toLowerCase();
            if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
                contentType = MediaType.IMAGE_JPEG_VALUE;
            } else if (lower.endsWith(".webp")) {
                contentType = "image/webp";
            } else if (lower.endsWith(".gif")) {
                contentType = MediaType.IMAGE_GIF_VALUE;
            } else {
                contentType = MediaType.IMAGE_PNG_VALUE;
            }
        }
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .cacheControl(CacheControl.maxAge(1, TimeUnit.DAYS).cachePublic())
                .body(new FileSystemResource(file));
    }

    @PostMapping("/{bannerUuid}/click")
    public ResponseEntity<ApiResponse<Void>> recordClick(@PathVariable("bannerUuid") UUID bannerUuid) {
        bannerService.recordClick(bannerUuid);
        return ResponseEntity.ok(ApiResponse.success("Click recorded", null));
    }

    @PostMapping("/{bannerUuid}/impression")
    public ResponseEntity<ApiResponse<Void>> recordImpression(@PathVariable("bannerUuid") UUID bannerUuid) {
        bannerService.recordImpression(bannerUuid);
        return ResponseEntity.ok(ApiResponse.success("Impression recorded", null));
    }
}
