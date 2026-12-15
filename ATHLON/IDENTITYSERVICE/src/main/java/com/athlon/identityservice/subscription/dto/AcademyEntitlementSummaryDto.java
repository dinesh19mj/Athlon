package com.athlon.identityservice.subscription.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class AcademyEntitlementSummaryDto {

    private Long organizationId;
    private String organizationUuid;
    private String organizationName;
    private String activePlanCode;
    private String activePlanName;
    private String subscriptionStatus;
    private String billingCycle;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private Long daysRemaining;

    // Quotas & Usages
    private Long currentStudents;
    private Integer maxStudents;
    private Long studentsRemaining;
    private Long currentCoaches;
    private Integer maxCoaches;
    private Long coachesRemaining;
    private Long currentCentres;
    private Integer maxCentres;
    private Long centresRemaining;
    private Long currentBatches;
    private Integer maxBatches;
    private Boolean isExpired;

    // Add-on allowances
    private Integer addonStudents;
    private Integer addonCoaches;
    private Integer addonCentres;

    private Map<String, Integer> limits;
    private Map<String, Boolean> features;
    private List<AddonSummaryDto> activeAddons;

    // Pending Admin Approval Request Details
    private String pendingPlanCode;
    private String pendingPlanName;
    private String pendingRequestStatus;
    private java.math.BigDecimal pendingAmount;
    private LocalDateTime pendingCreatedAt;

    public AcademyEntitlementSummaryDto() {
    }

    public static class AddonSummaryDto {
        private Long addonId;
        private String addonType;
        private Integer quantity;
        private LocalDateTime endDate;
        private String status;

        public AddonSummaryDto() {
        }

        public Long getAddonId() {
            return addonId;
        }

        public void setAddonId(Long addonId) {
            this.addonId = addonId;
        }

        public String getAddonType() {
            return addonType;
        }

        public void setAddonType(String addonType) {
            this.addonType = addonType;
        }

        public Integer getQuantity() {
            return quantity;
        }

        public void setQuantity(Integer quantity) {
            this.quantity = quantity;
        }

        public LocalDateTime getEndDate() {
            return endDate;
        }

        public void setEndDate(LocalDateTime endDate) {
            this.endDate = endDate;
        }

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }
    }

    public Long getOrganizationId() {
        return organizationId;
    }

    public void setOrganizationId(Long organizationId) {
        this.organizationId = organizationId;
    }

    public String getOrganizationUuid() {
        return organizationUuid;
    }

    public void setOrganizationUuid(String organizationUuid) {
        this.organizationUuid = organizationUuid;
    }

    public String getOrganizationName() {
        return organizationName;
    }

    public void setOrganizationName(String organizationName) {
        this.organizationName = organizationName;
    }

    public String getActivePlanCode() {
        return activePlanCode;
    }

    public void setActivePlanCode(String activePlanCode) {
        this.activePlanCode = activePlanCode;
    }

    public String getActivePlanName() {
        return activePlanName;
    }

    public void setActivePlanName(String activePlanName) {
        this.activePlanName = activePlanName;
    }

    public String getSubscriptionStatus() {
        return subscriptionStatus;
    }

    public void setSubscriptionStatus(String subscriptionStatus) {
        this.subscriptionStatus = subscriptionStatus;
    }

    public String getBillingCycle() {
        return billingCycle;
    }

    public void setBillingCycle(String billingCycle) {
        this.billingCycle = billingCycle;
    }

    public LocalDateTime getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDateTime startDate) {
        this.startDate = startDate;
    }

    public LocalDateTime getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDateTime endDate) {
        this.endDate = endDate;
    }

    public Long getDaysRemaining() {
        return daysRemaining;
    }

    public void setDaysRemaining(Long daysRemaining) {
        this.daysRemaining = daysRemaining;
    }

    public Long getCurrentStudents() {
        return currentStudents;
    }

    public void setCurrentStudents(Long currentStudents) {
        this.currentStudents = currentStudents;
    }

    public Integer getMaxStudents() {
        return maxStudents;
    }

    public void setMaxStudents(Integer maxStudents) {
        this.maxStudents = maxStudents;
    }

    public Long getCurrentCoaches() {
        return currentCoaches;
    }

    public void setCurrentCoaches(Long currentCoaches) {
        this.currentCoaches = currentCoaches;
    }

    public Integer getMaxCoaches() {
        return maxCoaches;
    }

    public void setMaxCoaches(Integer maxCoaches) {
        this.maxCoaches = maxCoaches;
    }

    public Long getCurrentCentres() {
        return currentCentres;
    }

    public void setCurrentCentres(Long currentCentres) {
        this.currentCentres = currentCentres;
    }

    public Integer getMaxCentres() {
        return maxCentres;
    }

    public void setMaxCentres(Integer maxCentres) {
        this.maxCentres = maxCentres;
    }

    public Integer getAddonStudents() {
        return addonStudents;
    }

    public void setAddonStudents(Integer addonStudents) {
        this.addonStudents = addonStudents;
    }

    public Integer getAddonCoaches() {
        return addonCoaches;
    }

    public void setAddonCoaches(Integer addonCoaches) {
        this.addonCoaches = addonCoaches;
    }

    public Integer getAddonCentres() {
        return addonCentres;
    }

    public void setAddonCentres(Integer addonCentres) {
        this.addonCentres = addonCentres;
    }

    public Map<String, Boolean> getFeatures() {
        return features;
    }

    public void setFeatures(Map<String, Boolean> features) {
        this.features = features;
    }

    public List<AddonSummaryDto> getActiveAddons() {
        return activeAddons;
    }

    public void setActiveAddons(List<AddonSummaryDto> activeAddons) {
        this.activeAddons = activeAddons;
    }

    public Long getStudentsRemaining() {
        return studentsRemaining;
    }

    public void setStudentsRemaining(Long studentsRemaining) {
        this.studentsRemaining = studentsRemaining;
    }

    public Long getCoachesRemaining() {
        return coachesRemaining;
    }

    public void setCoachesRemaining(Long coachesRemaining) {
        this.coachesRemaining = coachesRemaining;
    }

    public Long getCentresRemaining() {
        return centresRemaining;
    }

    public void setCentresRemaining(Long centresRemaining) {
        this.centresRemaining = centresRemaining;
    }

    public Long getCurrentBatches() {
        return currentBatches;
    }

    public void setCurrentBatches(Long currentBatches) {
        this.currentBatches = currentBatches;
    }

    public Integer getMaxBatches() {
        return maxBatches;
    }

    public void setMaxBatches(Integer maxBatches) {
        this.maxBatches = maxBatches;
    }

    public Boolean getIsExpired() {
        return isExpired;
    }

    public void setIsExpired(Boolean isExpired) {
        this.isExpired = isExpired;
    }

    public Map<String, Integer> getLimits() {
        return limits;
    }

    public void setLimits(Map<String, Integer> limits) {
        this.limits = limits;
    }

    public String getPendingPlanCode() {
        return pendingPlanCode;
    }

    public void setPendingPlanCode(String pendingPlanCode) {
        this.pendingPlanCode = pendingPlanCode;
    }

    public String getPendingPlanName() {
        return pendingPlanName;
    }

    public void setPendingPlanName(String pendingPlanName) {
        this.pendingPlanName = pendingPlanName;
    }

    public String getPendingRequestStatus() {
        return pendingRequestStatus;
    }

    public void setPendingRequestStatus(String pendingRequestStatus) {
        this.pendingRequestStatus = pendingRequestStatus;
    }

    public java.math.BigDecimal getPendingAmount() {
        return pendingAmount;
    }

    public void setPendingAmount(java.math.BigDecimal pendingAmount) {
        this.pendingAmount = pendingAmount;
    }

    public LocalDateTime getPendingCreatedAt() {
        return pendingCreatedAt;
    }

    public void setPendingCreatedAt(LocalDateTime pendingCreatedAt) {
        this.pendingCreatedAt = pendingCreatedAt;
    }
}

