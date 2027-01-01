package com.athlon.identityservice.admin.dto;

import java.time.LocalDateTime;

public class SaveFestivalAnimationRequest {

    private String code;
    private String name;
    private String greetingTitle;
    private String greetingSubtitle;
    private String animationType;
    private String intensity;
    private String accentColor;
    private Boolean showOnMarketplace;
    private Boolean showOnUserHome;
    private Boolean showGreetingBanner;
    private String ctaLabel;
    private String ctaUrl;
    private String heroBannerImageUrl;
    private Integer frameDisplaySeconds;
    private Integer frameRepeatMinutes;
    private Integer animationDisplaySeconds;
    private Integer animationRepeatMinutes;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private Boolean scheduleEnabled;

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
}
