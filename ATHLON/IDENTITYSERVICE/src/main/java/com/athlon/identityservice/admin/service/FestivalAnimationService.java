package com.athlon.identityservice.admin.service;

import com.athlon.identityservice.admin.dto.FestivalAnimationDto;
import com.athlon.identityservice.admin.dto.SaveFestivalAnimationRequest;
import com.athlon.identityservice.admin.dto.ScheduleFestivalRequest;
import com.athlon.identityservice.admin.entity.PlatformFestivalAnimation;
import com.athlon.identityservice.admin.repository.PlatformFestivalAnimationRepository;
import com.athlon.identityservice.util.FileStorageUtil;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class FestivalAnimationService {

    private static final Logger log = LoggerFactory.getLogger(FestivalAnimationService.class);

    private static final Set<String> VALID_ANIMATION_TYPES = Set.of(
            "FIREWORKS",
            "DIYA_SPARKLES",
            "COLOR_SPLASH",
            "SNOWFALL",
            "TRICOLOR_CONFETTI",
            "FLORAL_PETALS",
            "PONGAL_KITES",
            "STARS_CRESCENT",
            "GOLDEN_CONFETTI"
    );

    private static final Set<String> VALID_INTENSITIES = Set.of("LOW", "MEDIUM", "HIGH");

    private final PlatformFestivalAnimationRepository repository;
    private final AdminAuditService auditService;
    private final FileStorageUtil fileStorageUtil;

    @Value("${athlon.org.upload.directory}")
    private String uploadBaseDir;

    public FestivalAnimationService(
            PlatformFestivalAnimationRepository repository,
            AdminAuditService auditService,
            FileStorageUtil fileStorageUtil
    ) {
        this.repository = repository;
        this.auditService = auditService;
        this.fileStorageUtil = fileStorageUtil;
    }

    public String uploadBannerImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a banner image file to upload.");
        }
        String contentType = file.getContentType();
        if (contentType == null || !contentType.toLowerCase().startsWith("image/")) {
            throw new IllegalArgumentException("Only image files (PNG, JPG, WebP, GIF) are supported.");
        }
        if (file.getSize() > 5L * 1024 * 1024) {
            throw new IllegalArgumentException("Banner image must be 5 MB or smaller.");
        }
        try {
            String savedName = fileStorageUtil.saveFile(file, uploadBaseDir, "festivals");
            return "/api/identity/festivals/banners/" + savedName;
        } catch (IOException e) {
            throw new RuntimeException("Failed to store festival banner image: " + e.getMessage(), e);
        }
    }

    public File resolveBannerFile(String fileName) throws IOException {
        if (fileName == null || fileName.isBlank() || fileName.contains("..") || fileName.contains("/") || fileName.contains("\\")) {
            return null;
        }
        File dir = new File(uploadBaseDir, "festivals").getCanonicalFile();
        File target = new File(dir, fileName).getCanonicalFile();
        Path dirPath = dir.toPath();
        if (!target.toPath().startsWith(dirPath) || !target.exists() || !target.isFile()) {
            return null;
        }
        return target;
    }

    @PostConstruct
    public void seedDefaultPresets() {
        try {
            ensurePreset("DIWALI", "Diwali — Festival of Lights",
                    "Happy Diwali!", "Wishing every athlete a bright, prosperous, and victorious year ahead.",
                    "DIYA_SPARKLES", "MEDIUM", "#f59e0b");
            ensurePreset("HOLI", "Holi — Festival of Colors",
                    "Happy Holi!", "May your game be as vibrant and joyful as the colors of Holi.",
                    "COLOR_SPLASH", "MEDIUM", "#ec4899");
            ensurePreset("ONAM", "Onam — Kerala Festival",
                    "Happy Onam!", "Celebrating the spirit of unity, energy, and sportsmanship this Onam.",
                    "FLORAL_PETALS", "MEDIUM", "#eab308");
            ensurePreset("PONGAL", "Pongal / Makar Sankranti",
                    "Happy Pongal!", "Wishing you abundant joy, energy, and winning rallies this harvest season.",
                    "PONGAL_KITES", "MEDIUM", "#f97316");
            ensurePreset("INDEPENDENCE_DAY", "Independence Day (Aug 15)",
                    "Happy Independence Day!", "Saluting the spirit of India and every champion representing the nation.",
                    "TRICOLOR_CONFETTI", "MEDIUM", "#f97316");
            ensurePreset("REPUBLIC_DAY", "Republic Day (Jan 26)",
                    "Happy Republic Day!", "Celebrating pride, unity, and the unstoppable spirit of Indian sports.",
                    "TRICOLOR_CONFETTI", "MEDIUM", "#f97316");
            ensurePreset("EID", "Eid Mubarak",
                    "Eid Mubarak!", "Wishing peace, joy, and togetherness to you and your sports community.",
                    "STARS_CRESCENT", "MEDIUM", "#10b981");
            ensurePreset("CHRISTMAS", "Merry Christmas",
                    "Merry Christmas!", "Warm holiday wishes from Team Athlon — keep playing, keep celebrating!",
                    "SNOWFALL", "MEDIUM", "#0ea5e9");
            ensurePreset("NEW_YEAR", "Happy New Year",
                    "Happy New Year!", "New goals, new records, and new victories — let's make this year legendary!",
                    "FIREWORKS", "HIGH", "#f59e0b");
            ensurePreset("NATIONAL_SPORTS_DAY", "National Sports Day (Aug 29)",
                    "Happy National Sports Day!", "Honoring the spirit of every player, coach, and venue powering sports.",
                    "GOLDEN_CONFETTI", "MEDIUM", "#f97316");
        } catch (Exception e) {
            log.warn("Could not seed default festival presets on startup: {}", e.getMessage());
        }
    }

    private void ensurePreset(String code, String name, String title, String subtitle,
                              String animationType, String intensity, String accentColor) {
        Optional<PlatformFestivalAnimation> existingOpt = repository.findByCodeIgnoreCase(code);
        if (existingOpt.isPresent()) {
            PlatformFestivalAnimation existing = existingOpt.get();
            // Keep Diwali distinct from New Year if previously seeded with FIREWORKS
            if ("DIWALI".equalsIgnoreCase(code) && Boolean.TRUE.equals(existing.getIsSystemPreset())
                    && "FIREWORKS".equalsIgnoreCase(existing.getAnimationType())) {
                existing.setAnimationType("DIYA_SPARKLES");
                repository.save(existing);
            }
            // Rename Onam system preset from Harvest Festival to Kerala Festival
            if ("ONAM".equalsIgnoreCase(code) && Boolean.TRUE.equals(existing.getIsSystemPreset())
                    && "Onam — Harvest Festival".equalsIgnoreCase(existing.getName())) {
                existing.setName("Onam — Kerala Festival");
                repository.save(existing);
            }
            // Keep Pongal / Makar Sankranti distinct from Onam if previously seeded with FLORAL_PETALS
            if ("PONGAL".equalsIgnoreCase(code) && Boolean.TRUE.equals(existing.getIsSystemPreset())
                    && "FLORAL_PETALS".equalsIgnoreCase(existing.getAnimationType())) {
                existing.setAnimationType("PONGAL_KITES");
                repository.save(existing);
            }
            return;
        }
        PlatformFestivalAnimation preset = new PlatformFestivalAnimation();
        preset.setFestivalUuid(UUID.randomUUID());
        preset.setCode(code);
        preset.setName(name);
        preset.setGreetingTitle(title);
        preset.setGreetingSubtitle(subtitle);
        preset.setAnimationType(animationType);
        preset.setIntensity(intensity);
        preset.setAccentColor(accentColor);
        preset.setShowOnMarketplace(true);
        preset.setShowOnUserHome(true);
        preset.setShowGreetingBanner(true);
        preset.setScheduleEnabled(false);
        preset.setIsActive(false);
        preset.setIsSystemPreset(true);
        repository.save(preset);
    }

    @Transactional(readOnly = true)
    public List<FestivalAnimationDto> getAllForAdmin() {
        LocalDateTime now = LocalDateTime.now();
        return repository.findAllByOrderByIsActiveDescScheduleEnabledDescNameAsc()
                .stream()
                .map(f -> mapToDto(f, now))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public FestivalAnimationDto getActiveFestivalForSurface(String surface) {
        LocalDateTime now = LocalDateTime.now();
        String normalizedSurface = surface != null ? surface.trim().toUpperCase() : "MARKETPLACE";

        // 1. Manual override active takes highest precedence
        List<PlatformFestivalAnimation> manualActives = repository.findByIsActiveTrue();
        for (PlatformFestivalAnimation f : manualActives) {
            if (matchesSurface(f, normalizedSurface)) {
                return mapToDto(f, now);
            }
        }

        // 2. Auto-scheduled date-range window
        List<PlatformFestivalAnimation> scheduled = repository.findByScheduleEnabledTrue();
        for (PlatformFestivalAnimation f : scheduled) {
            if (isWithinScheduleWindow(f, now) && matchesSurface(f, normalizedSurface)) {
                return mapToDto(f, now);
            }
        }

        return null;
    }

    @Transactional
    public FestivalAnimationDto createFestival(SaveFestivalAnimationRequest req, Long adminUserId) {
        if (req.getName() == null || req.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Festival name is required");
        }
        if (req.getGreetingTitle() == null || req.getGreetingTitle().trim().isEmpty()) {
            throw new IllegalArgumentException("Greeting title is required");
        }

        String rawCode = (req.getCode() != null && !req.getCode().trim().isEmpty())
                ? req.getCode().trim().toUpperCase().replaceAll("[^A-Z0-9_]", "_")
                : req.getName().trim().toUpperCase().replaceAll("[^A-Z0-9]+", "_").replaceAll("^_|_$", "");
        if (rawCode.isEmpty()) {
            rawCode = "FESTIVAL_" + System.currentTimeMillis();
        }
        if (repository.findByCodeIgnoreCase(rawCode).isPresent()) {
            rawCode = rawCode + "_" + (System.currentTimeMillis() % 10000);
        }

        PlatformFestivalAnimation entity = new PlatformFestivalAnimation();
        entity.setFestivalUuid(UUID.randomUUID());
        entity.setCode(rawCode);
        entity.setIsSystemPreset(false);
        entity.setIsActive(false);

        applyEditableFields(entity, req, null);
        entity.setUpdatedBy(adminUserId);

        PlatformFestivalAnimation saved = repository.save(entity);
        auditService.record(adminUserId, null, null, "FESTIVAL_CREATE", "FESTIVAL_ANIMATION",
                saved.getFestivalUuid().toString(), null, saved.getName(), "Created festival animation", null);
        return mapToDto(saved, LocalDateTime.now());
    }

    @Transactional
    public FestivalAnimationDto updateFestival(UUID festivalUuid, SaveFestivalAnimationRequest req, Long adminUserId) {
        PlatformFestivalAnimation entity = repository.findByFestivalUuid(festivalUuid)
                .orElseThrow(() -> new IllegalArgumentException("Festival animation not found: " + festivalUuid));

        applyEditableFields(entity, req, entity.getId());
        entity.setUpdatedBy(adminUserId);

        PlatformFestivalAnimation saved = repository.save(entity);
        auditService.record(adminUserId, null, null, "FESTIVAL_UPDATE", "FESTIVAL_ANIMATION",
                saved.getFestivalUuid().toString(), null, saved.getName(), "Updated festival animation", null);
        return mapToDto(saved, LocalDateTime.now());
    }

    @Transactional
    public FestivalAnimationDto scheduleFestival(UUID festivalUuid, ScheduleFestivalRequest req, Long adminUserId) {
        PlatformFestivalAnimation entity = repository.findByFestivalUuid(festivalUuid)
                .orElseThrow(() -> new IllegalArgumentException("Festival animation not found: " + festivalUuid));

        boolean enable = Boolean.TRUE.equals(req.getScheduleEnabled());
        if (enable) {
            validateScheduleWindow(req.getStartDate(), req.getEndDate(), entity.getId());
            entity.setStartDate(req.getStartDate());
            entity.setEndDate(req.getEndDate());
            entity.setScheduleEnabled(true);
        } else {
            entity.setScheduleEnabled(false);
            if (req.getStartDate() != null) entity.setStartDate(req.getStartDate());
            if (req.getEndDate() != null) entity.setEndDate(req.getEndDate());
        }
        entity.setUpdatedBy(adminUserId);

        PlatformFestivalAnimation saved = repository.save(entity);
        auditService.record(adminUserId, null, null, "FESTIVAL_SCHEDULE", "FESTIVAL_ANIMATION",
                saved.getFestivalUuid().toString(), null,
                enable ? ("SCHEDULED " + saved.getStartDate() + " to " + saved.getEndDate()) : "SCHEDULE_CLEARED",
                "Updated festival schedule", null);
        return mapToDto(saved, LocalDateTime.now());
    }

    @Transactional
    public FestivalAnimationDto activateFestival(UUID festivalUuid, Long adminUserId) {
        PlatformFestivalAnimation target = repository.findByFestivalUuid(festivalUuid)
                .orElseThrow(() -> new IllegalArgumentException("Festival animation not found: " + festivalUuid));

        // Deactivate any other manually active festival so only 1 runs at a time
        List<PlatformFestivalAnimation> currentActives = repository.findByIsActiveTrue();
        for (PlatformFestivalAnimation f : currentActives) {
            if (!f.getId().equals(target.getId())) {
                f.setIsActive(false);
                f.setUpdatedBy(adminUserId);
                repository.save(f);
            }
        }

        target.setIsActive(true);
        target.setUpdatedBy(adminUserId);
        PlatformFestivalAnimation saved = repository.save(target);

        auditService.record(adminUserId, null, null, "FESTIVAL_ACTIVATE", "FESTIVAL_ANIMATION",
                saved.getFestivalUuid().toString(), "INACTIVE", "ACTIVE", "Activated festival animation", null);
        return mapToDto(saved, LocalDateTime.now());
    }

    @Transactional
    public void deactivateAll(Long adminUserId) {
        LocalDateTime now = LocalDateTime.now();
        List<PlatformFestivalAnimation> manualActives = repository.findByIsActiveTrue();
        for (PlatformFestivalAnimation f : manualActives) {
            f.setIsActive(false);
            f.setUpdatedBy(adminUserId);
            repository.save(f);
        }
        // Also pause any scheduled festival that is currently live right now
        List<PlatformFestivalAnimation> scheduled = repository.findByScheduleEnabledTrue();
        for (PlatformFestivalAnimation f : scheduled) {
            if (isWithinScheduleWindow(f, now)) {
                f.setScheduleEnabled(false);
                f.setUpdatedBy(adminUserId);
                repository.save(f);
            }
        }
        auditService.record(adminUserId, null, null, "FESTIVAL_DEACTIVATE_ALL", "FESTIVAL_ANIMATION",
                "ALL", "ACTIVE", "INACTIVE", "Stopped all active festival animations", null);
    }

    @Transactional
    public void deleteFestival(UUID festivalUuid, Long adminUserId) {
        PlatformFestivalAnimation entity = repository.findByFestivalUuid(festivalUuid)
                .orElseThrow(() -> new IllegalArgumentException("Festival animation not found: " + festivalUuid));
        if (Boolean.TRUE.equals(entity.getIsSystemPreset())) {
            throw new IllegalStateException("System preset festivals cannot be deleted. You can edit or disable them instead.");
        }
        repository.delete(entity);
        auditService.record(adminUserId, null, null, "FESTIVAL_DELETE", "FESTIVAL_ANIMATION",
                festivalUuid.toString(), entity.getName(), "DELETED", "Deleted custom festival animation", null);
    }

    private void applyEditableFields(PlatformFestivalAnimation entity, SaveFestivalAnimationRequest req, Long excludeId) {
        if (req.getName() != null && !req.getName().trim().isEmpty()) {
            entity.setName(req.getName().trim());
        }
        if (req.getGreetingTitle() != null && !req.getGreetingTitle().trim().isEmpty()) {
            entity.setGreetingTitle(req.getGreetingTitle().trim());
        }
        entity.setGreetingSubtitle(req.getGreetingSubtitle() != null ? req.getGreetingSubtitle().trim() : null);

        String anim = req.getAnimationType() != null ? req.getAnimationType().trim().toUpperCase() : "FIREWORKS";
        if (!VALID_ANIMATION_TYPES.contains(anim)) {
            anim = "FIREWORKS";
        }
        entity.setAnimationType(anim);

        String inten = req.getIntensity() != null ? req.getIntensity().trim().toUpperCase() : "MEDIUM";
        if (!VALID_INTENSITIES.contains(inten)) {
            inten = "MEDIUM";
        }
        entity.setIntensity(inten);

        entity.setAccentColor(req.getAccentColor() != null && !req.getAccentColor().trim().isEmpty()
                ? req.getAccentColor().trim() : null);
        entity.setShowOnMarketplace(req.getShowOnMarketplace() != null ? req.getShowOnMarketplace() : true);
        entity.setShowOnUserHome(req.getShowOnUserHome() != null ? req.getShowOnUserHome() : true);
        entity.setShowGreetingBanner(req.getShowGreetingBanner() != null ? req.getShowGreetingBanner() : true);
        entity.setCtaLabel(req.getCtaLabel() != null && !req.getCtaLabel().trim().isEmpty() ? req.getCtaLabel().trim() : null);
        entity.setCtaUrl(req.getCtaUrl() != null && !req.getCtaUrl().trim().isEmpty() ? req.getCtaUrl().trim() : null);
        entity.setHeroBannerImageUrl(req.getHeroBannerImageUrl() != null && !req.getHeroBannerImageUrl().trim().isEmpty()
                ? req.getHeroBannerImageUrl().trim() : null);

        int displaySec = req.getFrameDisplaySeconds() != null ? req.getFrameDisplaySeconds() : 10;
        entity.setFrameDisplaySeconds(Math.max(3, Math.min(120, displaySec)));

        int repeatMin = req.getFrameRepeatMinutes() != null ? req.getFrameRepeatMinutes() : 10;
        entity.setFrameRepeatMinutes(Math.max(1, Math.min(1440, repeatMin)));

        int animDisplaySec = req.getAnimationDisplaySeconds() != null ? req.getAnimationDisplaySeconds() : 0;
        entity.setAnimationDisplaySeconds(Math.max(0, Math.min(600, animDisplaySec)));

        int animRepeatMin = req.getAnimationRepeatMinutes() != null ? req.getAnimationRepeatMinutes() : 10;
        entity.setAnimationRepeatMinutes(Math.max(1, Math.min(1440, animRepeatMin)));

        boolean enableSchedule = Boolean.TRUE.equals(req.getScheduleEnabled());
        if (enableSchedule) {
            validateScheduleWindow(req.getStartDate(), req.getEndDate(), excludeId);
            entity.setStartDate(req.getStartDate());
            entity.setEndDate(req.getEndDate());
            entity.setScheduleEnabled(true);
        } else {
            entity.setScheduleEnabled(false);
            entity.setStartDate(req.getStartDate());
            entity.setEndDate(req.getEndDate());
        }
    }

    private void validateScheduleWindow(LocalDateTime startDate, LocalDateTime endDate, Long excludeId) {
        if (startDate == null || endDate == null) {
            throw new IllegalArgumentException("Both Start Date and End Date are required when scheduling a festival.");
        }
        if (endDate.isBefore(startDate)) {
            throw new IllegalArgumentException("End Date must be on or after Start Date.");
        }
        // Check overlap with other scheduled festivals
        List<PlatformFestivalAnimation> scheduled = repository.findByScheduleEnabledTrue();
        for (PlatformFestivalAnimation other : scheduled) {
            if (excludeId != null && excludeId.equals(other.getId())) {
                continue;
            }
            if (other.getStartDate() != null && other.getEndDate() != null) {
                boolean overlaps = !endDate.isBefore(other.getStartDate()) && !startDate.isAfter(other.getEndDate());
                if (overlaps) {
                    throw new IllegalStateException(
                            "Schedule overlaps with \"" + other.getName() + "\" (" +
                                    other.getStartDate().toLocalDate() + " to " + other.getEndDate().toLocalDate() + ")."
                    );
                }
            }
        }
    }

    private boolean isWithinScheduleWindow(PlatformFestivalAnimation f, LocalDateTime now) {
        if (!Boolean.TRUE.equals(f.getScheduleEnabled())) return false;
        if (f.getStartDate() == null || f.getEndDate() == null) return false;
        return !now.isBefore(f.getStartDate()) && !now.isAfter(f.getEndDate());
    }

    private boolean matchesSurface(PlatformFestivalAnimation f, String surface) {
        if ("USER_HOME".equalsIgnoreCase(surface)) {
            return Boolean.TRUE.equals(f.getShowOnUserHome());
        }
        return Boolean.TRUE.equals(f.getShowOnMarketplace());
    }

    private String computeEffectiveStatus(PlatformFestivalAnimation f, LocalDateTime now) {
        if (Boolean.TRUE.equals(f.getIsActive())) {
            return "LIVE_MANUAL";
        }
        if (Boolean.TRUE.equals(f.getScheduleEnabled()) && f.getStartDate() != null && f.getEndDate() != null) {
            if (!now.isBefore(f.getStartDate()) && !now.isAfter(f.getEndDate())) {
                return "LIVE_SCHEDULED";
            }
            if (now.isBefore(f.getStartDate())) {
                return "SCHEDULED";
            }
            return "EXPIRED";
        }
        return "INACTIVE";
    }

    private FestivalAnimationDto mapToDto(PlatformFestivalAnimation f, LocalDateTime now) {
        FestivalAnimationDto dto = new FestivalAnimationDto();
        dto.setId(f.getId());
        dto.setFestivalUuid(f.getFestivalUuid());
        dto.setCode(f.getCode());
        dto.setName(f.getName());
        dto.setGreetingTitle(f.getGreetingTitle());
        dto.setGreetingSubtitle(f.getGreetingSubtitle());
        dto.setAnimationType(f.getAnimationType());
        dto.setIntensity(f.getIntensity());
        dto.setAccentColor(f.getAccentColor());
        dto.setShowOnMarketplace(f.getShowOnMarketplace());
        dto.setShowOnUserHome(f.getShowOnUserHome());
        dto.setShowGreetingBanner(f.getShowGreetingBanner());
        dto.setCtaLabel(f.getCtaLabel());
        dto.setCtaUrl(f.getCtaUrl());
        String bannerUrl = f.getHeroBannerImageUrl();
        if (bannerUrl != null && bannerUrl.startsWith("/api/identity/uploads/festivals/")) {
            bannerUrl = bannerUrl.replace("/api/identity/uploads/festivals/", "/api/identity/festivals/banners/");
        }
        dto.setHeroBannerImageUrl(bannerUrl);
        dto.setFrameDisplaySeconds(f.getFrameDisplaySeconds() != null && f.getFrameDisplaySeconds() > 0
                ? f.getFrameDisplaySeconds() : 10);
        dto.setFrameRepeatMinutes(f.getFrameRepeatMinutes() != null && f.getFrameRepeatMinutes() > 0
                ? f.getFrameRepeatMinutes() : 10);
        dto.setAnimationDisplaySeconds(f.getAnimationDisplaySeconds() != null && f.getAnimationDisplaySeconds() >= 0
                ? f.getAnimationDisplaySeconds() : 0);
        dto.setAnimationRepeatMinutes(f.getAnimationRepeatMinutes() != null && f.getAnimationRepeatMinutes() > 0
                ? f.getAnimationRepeatMinutes() : 10);
        dto.setStartDate(f.getStartDate());
        dto.setEndDate(f.getEndDate());
        dto.setScheduleEnabled(f.getScheduleEnabled());
        dto.setIsActive(f.getIsActive());
        dto.setIsSystemPreset(f.getIsSystemPreset());
        dto.setEffectiveStatus(computeEffectiveStatus(f, now));
        dto.setCreatedAt(f.getCreatedAt());
        dto.setUpdatedAt(f.getUpdatedAt());
        return dto;
    }
}
