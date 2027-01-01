package com.athlon.identityservice.admin.controller;

import com.athlon.identityservice.admin.dto.FestivalAnimationDto;
import com.athlon.identityservice.admin.service.FestivalAnimationService;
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
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/identity/festivals")
public class FestivalPublicController {

    private final FestivalAnimationService festivalService;

    public FestivalPublicController(FestivalAnimationService festivalService) {
        this.festivalService = festivalService;
    }

    @GetMapping("/active")
    public ResponseEntity<ApiResponse<FestivalAnimationDto>> getActiveFestival(
            @RequestParam(value = "surface", defaultValue = "MARKETPLACE") String surface
    ) {
        FestivalAnimationDto active = festivalService.getActiveFestivalForSurface(surface);
        return ResponseEntity.ok(ApiResponse.success("Active festival checked", active));
    }

    @GetMapping("/banners/{fileName:.+}")
    public ResponseEntity<Resource> getFestivalBanner(@PathVariable("fileName") String fileName) throws IOException {
        File file = festivalService.resolveBannerFile(fileName);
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
}
