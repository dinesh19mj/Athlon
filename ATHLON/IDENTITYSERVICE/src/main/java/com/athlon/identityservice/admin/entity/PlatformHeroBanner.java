package com.athlon.identityservice.admin.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "platform_hero_banners")
public class PlatformHeroBanner {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "banner_uuid", nullable = false, unique = true, updatable = false)
    private UUID bannerUuid;

    @Column(name = "title", nullable = false, length = 160)
    private String title;

    @Column(name = "subtitle", length = 300)
    private String subtitle;

    @Column(name = "category", nullable = false, length = 40)
    private String category = "ANNOUNCEMENT"; // ADVERTISEMENT, ANNOUNCEMENT, PROMOTION, IMPORTANT_NOTICE, EVENT

    @Column(name = "badge_label", length = 40)
    private String badgeLabel;

    @Column(name = "image_url", nullable = false, columnDefinition = "TEXT")
    private String imageUrl;

    @Column(name = "cta_url", length = 500)
    private String ctaUrl;

    @Column(name = "open_in_new_tab", nullable = false)
    private Boolean openInNewTab = false;

    @Column(name = "show_on_marketplace", nullable = false)
    private Boolean showOnMarketplace = true;

    @Column(name = "show_on_user_home", nullable = false)
    private Boolean showOnUserHome = true;

    @Column(name = "target_audience", nullable = false, length = 30)
    private String targetAudience = "ALL"; // ALL, PLAYERS, ORGANIZATIONS

    @Column(name = "display_order", nullable = false)
    private Integer displayOrder = 0;

    @Column(name = "display_seconds", nullable = false)
    private Integer displaySeconds = 6;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "schedule_enabled", nullable = false)
    private Boolean scheduleEnabled = false;

    @Column(name = "start_date")
    private LocalDateTime startDate;

    @Column(name = "end_date")
    private LocalDateTime endDate;

    @Column(name = "impressions_count", nullable = false)
    private Long impressionsCount = 0L;

    @Column(name = "clicks_count", nullable = false)
    private Long clicksCount = 0L;

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "updated_by")
    private Long updatedBy;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        if (bannerUuid == null) bannerUuid = UUID.randomUUID();
        if (category == null || category.trim().isEmpty()) category = "ANNOUNCEMENT";
        if (targetAudience == null || targetAudience.trim().isEmpty()) targetAudience = "ALL";
        if (openInNewTab == null) openInNewTab = false;
        if (showOnMarketplace == null) showOnMarketplace = true;
        if (showOnUserHome == null) showOnUserHome = true;
        if (displayOrder == null) displayOrder = 0;
        if (displaySeconds == null || displaySeconds < 3) displaySeconds = 6;
        if (isActive == null) isActive = true;
        if (scheduleEnabled == null) scheduleEnabled = false;
        if (impressionsCount == null) impressionsCount = 0L;
        if (clicksCount == null) clicksCount = 0L;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public UUID getBannerUuid() { return bannerUuid; }
    public void setBannerUuid(UUID bannerUuid) { this.bannerUuid = bannerUuid; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getSubtitle() { return subtitle; }
    public void setSubtitle(String subtitle) { this.subtitle = subtitle; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getBadgeLabel() { return badgeLabel; }
    public void setBadgeLabel(String badgeLabel) { this.badgeLabel = badgeLabel; }

    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }

    public String getCtaUrl() { return ctaUrl; }
    public void setCtaUrl(String ctaUrl) { this.ctaUrl = ctaUrl; }

    public Boolean getOpenInNewTab() { return openInNewTab; }
    public void setOpenInNewTab(Boolean openInNewTab) { this.openInNewTab = openInNewTab; }

    public Boolean getShowOnMarketplace() { return showOnMarketplace; }
    public void setShowOnMarketplace(Boolean showOnMarketplace) { this.showOnMarketplace = showOnMarketplace; }

    public Boolean getShowOnUserHome() { return showOnUserHome; }
    public void setShowOnUserHome(Boolean showOnUserHome) { this.showOnUserHome = showOnUserHome; }

    public String getTargetAudience() { return targetAudience; }
    public void setTargetAudience(String targetAudience) { this.targetAudience = targetAudience; }

    public Integer getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(Integer displayOrder) { this.displayOrder = displayOrder; }

    public Integer getDisplaySeconds() { return displaySeconds; }
    public void setDisplaySeconds(Integer displaySeconds) { this.displaySeconds = displaySeconds; }

    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }

    public Boolean getScheduleEnabled() { return scheduleEnabled; }
    public void setScheduleEnabled(Boolean scheduleEnabled) { this.scheduleEnabled = scheduleEnabled; }

    public LocalDateTime getStartDate() { return startDate; }
    public void setStartDate(LocalDateTime startDate) { this.startDate = startDate; }

    public LocalDateTime getEndDate() { return endDate; }
    public void setEndDate(LocalDateTime endDate) { this.endDate = endDate; }

    public Long getImpressionsCount() { return impressionsCount; }
    public void setImpressionsCount(Long impressionsCount) { this.impressionsCount = impressionsCount; }

    public Long getClicksCount() { return clicksCount; }
    public void setClicksCount(Long clicksCount) { this.clicksCount = clicksCount; }

    public Long getCreatedBy() { return createdBy; }
    public void setCreatedBy(Long createdBy) { this.createdBy = createdBy; }

    public Long getUpdatedBy() { return updatedBy; }
    public void setUpdatedBy(Long updatedBy) { this.updatedBy = updatedBy; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
