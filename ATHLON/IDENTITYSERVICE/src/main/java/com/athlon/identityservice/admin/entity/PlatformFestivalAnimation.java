package com.athlon.identityservice.admin.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "platform_festival_animations")
public class PlatformFestivalAnimation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "festival_uuid", nullable = false, unique = true, updatable = false)
    private UUID festivalUuid;

    @Column(name = "code", nullable = false, unique = true, length = 60)
    private String code;

    @Column(name = "name", nullable = false, length = 120)
    private String name;

    @Column(name = "greeting_title", nullable = false, length = 160)
    private String greetingTitle;

    @Column(name = "greeting_subtitle", length = 300)
    private String greetingSubtitle;

    @Column(name = "animation_type", nullable = false, length = 40)
    private String animationType = "FIREWORKS";

    @Column(name = "intensity", nullable = false, length = 16)
    private String intensity = "MEDIUM";

    @Column(name = "accent_color", length = 20)
    private String accentColor;

    @Column(name = "show_on_marketplace", nullable = false)
    private Boolean showOnMarketplace = true;

    @Column(name = "show_on_user_home", nullable = false)
    private Boolean showOnUserHome = true;

    @Column(name = "show_greeting_banner", nullable = false)
    private Boolean showGreetingBanner = true;

    @Column(name = "cta_label", length = 80)
    private String ctaLabel;

    @Column(name = "cta_url", length = 255)
    private String ctaUrl;

    @Column(name = "hero_banner_image_url", columnDefinition = "TEXT")
    private String heroBannerImageUrl;

    @Column(name = "frame_display_seconds")
    private Integer frameDisplaySeconds = 10;

    @Column(name = "frame_repeat_minutes")
    private Integer frameRepeatMinutes = 10;

    @Column(name = "animation_display_seconds")
    private Integer animationDisplaySeconds = 0;

    @Column(name = "animation_repeat_minutes")
    private Integer animationRepeatMinutes = 10;

    @Column(name = "start_date")
    private LocalDateTime startDate;

    @Column(name = "end_date")
    private LocalDateTime endDate;

    @Column(name = "schedule_enabled", nullable = false)
    private Boolean scheduleEnabled = false;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = false;

    @Column(name = "is_system_preset", nullable = false)
    private Boolean isSystemPreset = false;

    @Column(name = "updated_by")
    private Long updatedBy;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public PlatformFestivalAnimation() {
    }

    @PrePersist
    public void prePersist() {
        if (festivalUuid == null) {
            festivalUuid = UUID.randomUUID();
        }
        if (animationType == null || animationType.trim().isEmpty()) {
            animationType = "FIREWORKS";
        }
        if (intensity == null || intensity.trim().isEmpty()) {
            intensity = "MEDIUM";
        }
        if (showOnMarketplace == null) showOnMarketplace = true;
        if (showOnUserHome == null) showOnUserHome = true;
        if (showGreetingBanner == null) showGreetingBanner = true;
        if (frameDisplaySeconds == null || frameDisplaySeconds <= 0) frameDisplaySeconds = 10;
        if (frameRepeatMinutes == null || frameRepeatMinutes <= 0) frameRepeatMinutes = 10;
        if (animationDisplaySeconds == null || animationDisplaySeconds < 0) animationDisplaySeconds = 0;
        if (animationRepeatMinutes == null || animationRepeatMinutes <= 0) animationRepeatMinutes = 10;
        if (scheduleEnabled == null) scheduleEnabled = false;
        if (isActive == null) isActive = false;
        if (isSystemPreset == null) isSystemPreset = false;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public UUID getFestivalUuid() { return festivalUuid; }
    public void setFestivalUuid(UUID festivalUuid) { this.festivalUuid = festivalUuid; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getGreetingTitle() { return greetingTitle; }
    public void setGreetingTitle(String greetingTitle) { this.greetingTitle = greetingTitle; }

    public String getGreetingSubtitle() { return greetingSubtitle; }
    public void setGreetingSubtitle(String greetingSubtitle) { this.greetingSubtitle = greetingSubtitle; }

    public String getAnimationType() { return animationType; }
    public void setAnimationType(String animationType) { this.animationType = animationType; }

    public String getIntensity() { return intensity; }
    public void setIntensity(String intensity) { this.intensity = intensity; }

    public String getAccentColor() { return accentColor; }
    public void setAccentColor(String accentColor) { this.accentColor = accentColor; }

    public Boolean getShowOnMarketplace() { return showOnMarketplace; }
    public void setShowOnMarketplace(Boolean showOnMarketplace) { this.showOnMarketplace = showOnMarketplace; }

    public Boolean getShowOnUserHome() { return showOnUserHome; }
    public void setShowOnUserHome(Boolean showOnUserHome) { this.showOnUserHome = showOnUserHome; }

    public Boolean getShowGreetingBanner() { return showGreetingBanner; }
    public void setShowGreetingBanner(Boolean showGreetingBanner) { this.showGreetingBanner = showGreetingBanner; }

    public String getCtaLabel() { return ctaLabel; }
    public void setCtaLabel(String ctaLabel) { this.ctaLabel = ctaLabel; }

    public String getCtaUrl() { return ctaUrl; }
    public void setCtaUrl(String ctaUrl) { this.ctaUrl = ctaUrl; }

    public String getHeroBannerImageUrl() { return heroBannerImageUrl; }
    public void setHeroBannerImageUrl(String heroBannerImageUrl) { this.heroBannerImageUrl = heroBannerImageUrl; }

    public Integer getFrameDisplaySeconds() { return frameDisplaySeconds; }
    public void setFrameDisplaySeconds(Integer frameDisplaySeconds) { this.frameDisplaySeconds = frameDisplaySeconds; }

    public Integer getFrameRepeatMinutes() { return frameRepeatMinutes; }
    public void setFrameRepeatMinutes(Integer frameRepeatMinutes) { this.frameRepeatMinutes = frameRepeatMinutes; }

    public Integer getAnimationDisplaySeconds() { return animationDisplaySeconds; }
    public void setAnimationDisplaySeconds(Integer animationDisplaySeconds) { this.animationDisplaySeconds = animationDisplaySeconds; }

    public Integer getAnimationRepeatMinutes() { return animationRepeatMinutes; }
    public void setAnimationRepeatMinutes(Integer animationRepeatMinutes) { this.animationRepeatMinutes = animationRepeatMinutes; }

    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }

    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }

    public Boolean getScheduleEnabled() { return scheduleEnabled; }
    public void setScheduleEnabled(Boolean scheduleEnabled) { this.scheduleEnabled = scheduleEnabled; }

    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }

    public Boolean getIsSystemPreset() { return isSystemPreset; }
    public void setIsSystemPreset(Boolean isSystemPreset) { this.isSystemPreset = isSystemPreset; }

    public Long getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(Long updatedBy) { this.updatedBy = updatedBy; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
