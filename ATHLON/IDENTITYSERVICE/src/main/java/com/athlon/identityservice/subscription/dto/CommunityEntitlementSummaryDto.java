package com.athlon.identityservice.subscription.dto;

import java.time.LocalDateTime;
import java.util.Map;

public class CommunityEntitlementSummaryDto {

    private Long organizationId;
    private String organizationUuid;
    private String organizationName;
    private String activePlanCode;
    private String activePlanName;
    private String subscriptionStatus; // 'ACTIVE', 'EXPIRED', 'TRIAL'
    private String billingCycle;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private Long daysRemaining;
    private Boolean isTrialActive;
    private Boolean isExpired;

    // Member Quotas
    private Integer maxMembers;
    private Long currentMembers;
    private Long membersRemaining;

    // Coordinator Quotas
    private Integer maxCoordinators;
    private Long currentCoordinators;

    // Session, Match & Feed Usage
    private Long currentSessions;
    private Long currentMatches;
    private Long currentFeeds;

    // Limits & Features Map
    private Map<String, Integer> limits;
    private Map<String, Boolean> features;

    // Pending Admin Approval Request Details
    private String pendingPlanCode;
    private String pendingPlanName;
    private String pendingRequestStatus;
    private java.math.BigDecimal pendingAmount;
    private LocalDateTime pendingCreatedAt;

    public CommunityEntitlementSummaryDto() {}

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

    public Boolean getIsTrialActive() {
        return isTrialActive;
    }

    public void setIsTrialActive(Boolean isTrialActive) {
        this.isTrialActive = isTrialActive;
    }

    public Boolean getIsExpired() {
        return isExpired;
    }

    public void setIsExpired(Boolean isExpired) {
        this.isExpired = isExpired;
    }

    public Integer getMaxMembers() {
        return maxMembers;
    }

    public void setMaxMembers(Integer maxMembers) {
        this.maxMembers = maxMembers;
    }

    public Long getCurrentMembers() {
        return currentMembers;
    }

    public void setCurrentMembers(Long currentMembers) {
        this.currentMembers = currentMembers;
    }

    public Long getMembersRemaining() {
        return membersRemaining;
    }

    public void setMembersRemaining(Long membersRemaining) {
        this.membersRemaining = membersRemaining;
    }

    public Integer getMaxCoordinators() {
        return maxCoordinators;
    }

    public void setMaxCoordinators(Integer maxCoordinators) {
        this.maxCoordinators = maxCoordinators;
    }

    public Long getCurrentCoordinators() {
        return currentCoordinators;
    }

    public void setCurrentCoordinators(Long currentCoordinators) {
        this.currentCoordinators = currentCoordinators;
    }

    public Long getCurrentSessions() {
        return currentSessions;
    }

    public void setCurrentSessions(Long currentSessions) {
        this.currentSessions = currentSessions;
    }

    public Long getCurrentMatches() {
        return currentMatches;
    }

    public void setCurrentMatches(Long currentMatches) {
        this.currentMatches = currentMatches;
    }

    public Long getCurrentFeeds() {
        return currentFeeds;
    }

    public void setCurrentFeeds(Long currentFeeds) {
        this.currentFeeds = currentFeeds;
    }

    public Map<String, Integer> getLimits() {
        return limits;
    }

    public void setLimits(Map<String, Integer> limits) {
        this.limits = limits;
    }

    public Map<String, Boolean> getFeatures() {
        return features;
    }

    public void setFeatures(Map<String, Boolean> features) {
        this.features = features;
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

