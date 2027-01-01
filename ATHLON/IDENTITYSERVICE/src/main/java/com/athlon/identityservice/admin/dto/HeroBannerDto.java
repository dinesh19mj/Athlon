package com.athlon.identityservice.admin.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public class HeroBannerDto {

    private Long id;
    private UUID bannerUuid;
    private String title;
    private String subtitle;
    private String category;
    private String badgeLabel;
    private String imageUrl;
    private String ctaUrl;
    private Boolean openInNewTab;
    private Boolean showOnMarketplace;
    private Boolean showOnUserHome;
    private String targetAudience;
    private Integer displayOrder;
    private Integer displaySeconds;
    private Boolean isActive;
    private Boolean scheduleEnabled;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private Long impressionsCount;
    private Long clicksCount;
    private String effectiveStatus; // LIVE, SCHEDULED, EXPIRED, PAUSED
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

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

    public String getEffectiveStatus() { return effectiveStatus; }
    public void setEffectiveStatus(String effectiveStatus) { this.effectiveStatus = effectiveStatus; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
