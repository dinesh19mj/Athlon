package com.athlon.identityservice.admin.service;

import com.athlon.identityservice.admin.dto.HeroBannerDto;
import com.athlon.identityservice.admin.dto.HeroSettingsDto;
import com.athlon.identityservice.admin.dto.SaveHeroBannerRequest;
import com.athlon.identityservice.admin.entity.PlatformHeroBanner;
import com.athlon.identityservice.admin.entity.PlatformHeroSettings;
import com.athlon.identityservice.admin.repository.PlatformHeroBannerRepository;
import com.athlon.identityservice.admin.repository.PlatformHeroSettingsRepository;
import com.athlon.identityservice.util.FileStorageUtil;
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
public class HeroBannerService {

    private static final Set<String> VALID_CATEGORIES = Set.of(
            "ADVERTISEMENT",
            "ANNOUNCEMENT",
            "PROMOTION",
            "IMPORTANT_NOTICE",
            "EVENT"
    );

    private static final Set<String> VALID_AUDIENCES = Set.of("ALL", "PLAYERS", "ORGANIZATIONS");

    private final PlatformHeroBannerRepository repository;
    private final PlatformHeroSettingsRepository settingsRepository;
    private final AdminAuditService auditService;
    private final FileStorageUtil fileStorageUtil;

    @Value("${athlon.org.upload.directory}")
    private String uploadBaseDir;

    public HeroBannerService(
            PlatformHeroBannerRepository repository,
            PlatformHeroSettingsRepository settingsRepository,
            AdminAuditService auditService,
            FileStorageUtil fileStorageUtil
    ) {
        this.repository = repository;
        this.settingsRepository = settingsRepository;
        this.auditService = auditService;
        this.fileStorageUtil = fileStorageUtil;
    }

    @Transactional(readOnly = true)
    public HeroSettingsDto getHeroSettings() {
        PlatformHeroSettings s = settingsRepository.findById(1L).orElseGet(PlatformHeroSettings::new);
        return mapSettingsToDto(s);
    }

    @Transactional
    public HeroSettingsDto updateHeroSettings(HeroSettingsDto req, Long adminUserId) {
        PlatformHeroSettings s = settingsRepository.findById(1L).orElseGet(PlatformHeroSettings::new);
        s.setId(1L);
        if (req.getShowIntroVideo() != null) s.setShowIntroVideo(req.getShowIntroVideo());
        if (req.getIntroVideoSeconds() != null) {
            s.setIntroVideoSeconds(Math.max(0, Math.min(60, req.getIntroVideoSeconds())));
        }
        if (req.getShow3DSportsAnimation() != null) s.setShow3DSportsAnimation(req.getShow3DSportsAnimation());
        if (req.getSports3DSeconds() != null) {
            s.setSports3DSeconds(Math.max(4, Math.min(30, req.getSports3DSeconds())));
        }
        if (req.getShowAthlonCard() != null) s.setShowAthlonCard(req.getShowAthlonCard());
        if (req.getAthlonCardSeconds() != null) {
            s.setAthlonCardSeconds(Math.max(3, Math.min(30, req.getAthlonCardSeconds())));
        }
        s.setUpdatedBy(adminUserId);
        PlatformHeroSettings saved = settingsRepository.save(s);
        auditService.record(adminUserId, null, null, "HERO_SETTINGS_UPDATE", "HERO_SETTINGS", "1",
                null, "video=" + saved.getShowIntroVideo() + ",3d=" + saved.getShow3DSportsAnimation() + ",card=" + saved.getShowAthlonCard(),
                "Updated hero display settings", null);
        return mapSettingsToDto(saved);
    }

    private HeroSettingsDto mapSettingsToDto(PlatformHeroSettings s) {
        HeroSettingsDto dto = new HeroSettingsDto();
        dto.setShowIntroVideo(s.getShowIntroVideo() != null ? s.getShowIntroVideo() : true);
        dto.setIntroVideoSeconds(s.getIntroVideoSeconds() != null && s.getIntroVideoSeconds() >= 0 ? s.getIntroVideoSeconds() : 0);
        dto.setShow3DSportsAnimation(s.getShow3DSportsAnimation() != null ? s.getShow3DSportsAnimation() : true);
        dto.setSports3DSeconds(s.getSports3DSeconds() != null && s.getSports3DSeconds() >= 4 ? s.getSports3DSeconds() : 12);
        dto.setShowAthlonCard(s.getShowAthlonCard() != null ? s.getShowAthlonCard() : true);
        dto.setAthlonCardSeconds(s.getAthlonCardSeconds() != null && s.getAthlonCardSeconds() >= 3 ? s.getAthlonCardSeconds() : 7);
        return dto;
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
            String savedName = fileStorageUtil.saveFile(file, uploadBaseDir, "hero-banners");
            return "/api/identity/banners/images/" + savedName;
        } catch (IOException e) {
            throw new RuntimeException("Failed to store hero banner image: " + e.getMessage(), e);
        }
    }

    public File resolveBannerImageFile(String fileName) throws IOException {
        if (fileName == null || fileName.isBlank() || fileName.contains("..") || fileName.contains("/") || fileName.contains("\\")) {
            return null;
        }
        File dir = new File(uploadBaseDir, "hero-banners").getCanonicalFile();
        File target = new File(dir, fileName).getCanonicalFile();
        Path dirPath = dir.toPath();
        if (!target.toPath().startsWith(dirPath) || !target.exists() || !target.isFile()) {
            return null;
        }
        return target;
    }

    @Transactional(readOnly = true)
    public List<HeroBannerDto> getAllForAdmin() {
        LocalDateTime now = LocalDateTime.now();
        return repository.findAllByOrderByDisplayOrderAscCreatedAtDesc()
                .stream()
                .map(b -> mapToDto(b, now))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<HeroBannerDto> getActiveBannersForSurface(String surface) {
        LocalDateTime now = LocalDateTime.now();
        String normalizedSurface = surface != null ? surface.trim().toUpperCase() : "MARKETPLACE";

        return repository.findByIsActiveTrueOrderByDisplayOrderAscCreatedAtDesc()
                .stream()
                .filter(b -> matchesSurface(b, normalizedSurface))
                .filter(b -> isCurrentlyLive(b, now))
                .map(b -> mapToDto(b, now))
                .collect(Collectors.toList());
    }

    @Transactional
    public HeroBannerDto createBanner(SaveHeroBannerRequest req, Long adminUserId) {
        if (req.getImageUrl() == null || req.getImageUrl().trim().isEmpty()) {
            throw new IllegalArgumentException("Banner image is required.");
        }

        PlatformHeroBanner entity = new PlatformHeroBanner();
        entity.setBannerUuid(UUID.randomUUID());
        entity.setCreatedBy(adminUserId);
        entity.setUpdatedBy(adminUserId);
        applyFields(entity, req);

        PlatformHeroBanner saved = repository.save(entity);
        auditService.record(adminUserId, null, null, "HERO_BANNER_CREATE", "HERO_BANNER",
                saved.getBannerUuid().toString(), null, saved.getTitle(), "Created hero banner", null);
        return mapToDto(saved, LocalDateTime.now());
    }

    @Transactional
    public HeroBannerDto updateBanner(UUID bannerUuid, SaveHeroBannerRequest req, Long adminUserId) {
        PlatformHeroBanner entity = repository.findByBannerUuid(bannerUuid)
                .orElseThrow(() -> new IllegalArgumentException("Hero banner not found: " + bannerUuid));

        applyFields(entity, req);
        entity.setUpdatedBy(adminUserId);

        PlatformHeroBanner saved = repository.save(entity);
        auditService.record(adminUserId, null, null, "HERO_BANNER_UPDATE", "HERO_BANNER",
                saved.getBannerUuid().toString(), null, saved.getTitle(), "Updated hero banner", null);
        return mapToDto(saved, LocalDateTime.now());
    }

    @Transactional
    public HeroBannerDto toggleActive(UUID bannerUuid, Long adminUserId) {
        PlatformHeroBanner entity = repository.findByBannerUuid(bannerUuid)
                .orElseThrow(() -> new IllegalArgumentException("Hero banner not found: " + bannerUuid));

        boolean next = !Boolean.TRUE.equals(entity.getIsActive());
        entity.setIsActive(next);
        entity.setUpdatedBy(adminUserId);

        PlatformHeroBanner saved = repository.save(entity);
        auditService.record(adminUserId, null, null, "HERO_BANNER_TOGGLE", "HERO_BANNER",
                saved.getBannerUuid().toString(), next ? "PAUSED" : "ACTIVE", next ? "ACTIVE" : "PAUSED",
                next ? "Activated hero banner" : "Paused hero banner", null);
        return mapToDto(saved, LocalDateTime.now());
    }

    @Transactional
    public void reorderBanners(List<UUID> orderedUuids, Long adminUserId) {
        if (orderedUuids == null || orderedUuids.isEmpty()) return;
        for (int i = 0; i < orderedUuids.size(); i++) {
            UUID uuid = orderedUuids.get(i);
            final int order = i;
            repository.findByBannerUuid(uuid).ifPresent(b -> {
                b.setDisplayOrder(order);
                b.setUpdatedBy(adminUserId);
                repository.save(b);
            });
        }
    }

    @Transactional
    public void deleteBanner(UUID bannerUuid, Long adminUserId) {
        PlatformHeroBanner entity = repository.findByBannerUuid(bannerUuid)
                .orElseThrow(() -> new IllegalArgumentException("Hero banner not found: " + bannerUuid));
        repository.delete(entity);
        auditService.record(adminUserId, null, null, "HERO_BANNER_DELETE", "HERO_BANNER",
                bannerUuid.toString(), entity.getTitle(), "DELETED", "Deleted hero banner", null);
    }

    @Transactional
    public void recordClick(UUID bannerUuid) {
        repository.incrementClicks(bannerUuid);
    }

    @Transactional
    public void recordImpression(UUID bannerUuid) {
        repository.incrementImpressions(bannerUuid);
    }

    private void applyFields(PlatformHeroBanner entity, SaveHeroBannerRequest req) {
        String title = req.getTitle() != null ? req.getTitle().trim() : "";
        entity.setTitle(title);
        entity.setSubtitle(req.getSubtitle() != null && !req.getSubtitle().trim().isEmpty()
                ? req.getSubtitle().trim() : null);

        String cat = req.getCategory() != null ? req.getCategory().trim().toUpperCase() : "ANNOUNCEMENT";
        entity.setCategory(VALID_CATEGORIES.contains(cat) ? cat : "ANNOUNCEMENT");

        entity.setBadgeLabel(req.getBadgeLabel() != null && !req.getBadgeLabel().trim().isEmpty()
                ? req.getBadgeLabel().trim() : null);

        if (req.getImageUrl() != null && !req.getImageUrl().trim().isEmpty()) {
            entity.setImageUrl(req.getImageUrl().trim());
        }

        entity.setCtaUrl(req.getCtaUrl() != null && !req.getCtaUrl().trim().isEmpty()
                ? req.getCtaUrl().trim() : null);
        entity.setOpenInNewTab(Boolean.TRUE.equals(req.getOpenInNewTab()));
        entity.setShowOnMarketplace(req.getShowOnMarketplace() != null ? req.getShowOnMarketplace() : true);
        entity.setShowOnUserHome(req.getShowOnUserHome() != null ? req.getShowOnUserHome() : true);

        String aud = req.getTargetAudience() != null ? req.getTargetAudience().trim().toUpperCase() : "ALL";
        entity.setTargetAudience(VALID_AUDIENCES.contains(aud) ? aud : "ALL");

        entity.setDisplayOrder(req.getDisplayOrder() != null ? Math.max(0, req.getDisplayOrder()) : 0);
        int secs = req.getDisplaySeconds() != null ? req.getDisplaySeconds() : 6;
        entity.setDisplaySeconds(Math.max(3, Math.min(30, secs)));

        if (req.getIsActive() != null) {
            entity.setIsActive(req.getIsActive());
        }

        boolean sched = Boolean.TRUE.equals(req.getScheduleEnabled());
        if (sched) {
            if (req.getStartDate() == null || req.getEndDate() == null) {
                throw new IllegalArgumentException("Both Start Date and End Date are required when scheduling a banner.");
            }
            if (req.getEndDate().isBefore(req.getStartDate())) {
                throw new IllegalArgumentException("End Date must be on or after Start Date.");
            }
            entity.setScheduleEnabled(true);
            entity.setStartDate(req.getStartDate());
            entity.setEndDate(req.getEndDate());
        } else {
            entity.setScheduleEnabled(false);
            entity.setStartDate(req.getStartDate());
            entity.setEndDate(req.getEndDate());
        }
    }

    private boolean matchesSurface(PlatformHeroBanner b, String surface) {
        if ("USER_HOME".equalsIgnoreCase(surface)) {
            return Boolean.TRUE.equals(b.getShowOnUserHome());
        }
        return Boolean.TRUE.equals(b.getShowOnMarketplace());
    }

    private boolean isCurrentlyLive(PlatformHeroBanner b, LocalDateTime now) {
        if (!Boolean.TRUE.equals(b.getIsActive())) return false;
        if (!Boolean.TRUE.equals(b.getScheduleEnabled())) return true;
        if (b.getStartDate() == null || b.getEndDate() == null) return true;
        return !now.isBefore(b.getStartDate()) && !now.isAfter(b.getEndDate());
    }

    private String computeEffectiveStatus(PlatformHeroBanner b, LocalDateTime now) {
        if (!Boolean.TRUE.equals(b.getIsActive())) return "PAUSED";
        if (Boolean.TRUE.equals(b.getScheduleEnabled()) && b.getStartDate() != null && b.getEndDate() != null) {
            if (now.isBefore(b.getStartDate())) return "SCHEDULED";
            if (now.isAfter(b.getEndDate())) return "EXPIRED";
        }
        return "LIVE";
    }

    private HeroBannerDto mapToDto(PlatformHeroBanner b, LocalDateTime now) {
        HeroBannerDto dto = new HeroBannerDto();
        dto.setId(b.getId());
        dto.setBannerUuid(b.getBannerUuid());
        dto.setTitle(b.getTitle());
        dto.setSubtitle(b.getSubtitle());
        dto.setCategory(b.getCategory());
        dto.setBadgeLabel(b.getBadgeLabel());
        dto.setImageUrl(b.getImageUrl());
        dto.setCtaUrl(b.getCtaUrl());
        dto.setOpenInNewTab(b.getOpenInNewTab());
        dto.setShowOnMarketplace(b.getShowOnMarketplace());
        dto.setShowOnUserHome(b.getShowOnUserHome());
        dto.setTargetAudience(b.getTargetAudience());
        dto.setDisplayOrder(b.getDisplayOrder());
        dto.setDisplaySeconds(b.getDisplaySeconds());
        dto.setIsActive(b.getIsActive());
        dto.setScheduleEnabled(b.getScheduleEnabled());
        dto.setStartDate(b.getStartDate());
        dto.setEndDate(b.getEndDate());
        dto.setImpressionsCount(b.getImpressionsCount());
        dto.setClicksCount(b.getClicksCount());
        dto.setEffectiveStatus(computeEffectiveStatus(b, now));
        dto.setCreatedAt(b.getCreatedAt());
        dto.setUpdatedAt(b.getUpdatedAt());
        return dto;
    }
}
