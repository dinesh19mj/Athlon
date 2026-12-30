package com.athlon.identityservice.subscription.service;

import com.athlon.identityservice.exception.ResourceNotFoundException;
import com.athlon.identityservice.exception.SubscriptionEntitlementException;
import com.athlon.identityservice.oganizationsubscription.entity.OrganizationSubscription;
import com.athlon.identityservice.organizationsubscription.repository.OrganizationSubscriptionRepository;
import com.athlon.identityservice.organization.entity.Organization;
import com.athlon.identityservice.organization.repository.OrganizationMemberRepository;
import com.athlon.identityservice.organization.repository.OrganizationRepository;
import com.athlon.identityservice.subscription.dto.ClubEntitlementSummaryDto;
import com.athlon.identityservice.subscription.dto.ClubSubscriptionPlanDto;
import com.athlon.identityservice.subscription.dto.request.SubscribeClubPlanRequest;
import com.athlon.identityservice.subscription.entity.*;
import com.athlon.identityservice.subscription.repository.*;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import com.athlon.identityservice.admin.repository.PlatformSubscriptionRequestRepository;
import com.athlon.identityservice.admin.service.AdminSubscriptionRequestService;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ClubEntitlementService {

    private static final Logger log = LoggerFactory.getLogger(ClubEntitlementService.class);

    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionPlanVersionRepository versionRepository;
    private final SubscriptionPlanPriceRepository priceRepository;
    private final SubscriptionPlanLimitRepository limitRepository;
    private final SubscriptionPlanFeatureRepository featureRepository;
    private final OrganizationSubscriptionRepository orgSubRepository;
    private final OrganizationRepository organizationRepository;
    private final OrganizationMemberRepository memberRepository;
    private final PlatformSubscriptionRequestRepository requestRepository;
    private final AdminSubscriptionRequestService adminSubscriptionRequestService;

    public ClubEntitlementService(
            SubscriptionPlanRepository planRepository,
            SubscriptionPlanVersionRepository versionRepository,
            SubscriptionPlanPriceRepository priceRepository,
            SubscriptionPlanLimitRepository limitRepository,
            SubscriptionPlanFeatureRepository featureRepository,
            OrganizationSubscriptionRepository orgSubRepository,
            OrganizationRepository organizationRepository,
            OrganizationMemberRepository memberRepository,
            PlatformSubscriptionRequestRepository requestRepository,
            @Lazy AdminSubscriptionRequestService adminSubscriptionRequestService
    ) {
        this.planRepository = planRepository;
        this.versionRepository = versionRepository;
        this.priceRepository = priceRepository;
        this.limitRepository = limitRepository;
        this.featureRepository = featureRepository;
        this.orgSubRepository = orgSubRepository;
        this.organizationRepository = organizationRepository;
        this.memberRepository = memberRepository;
        this.requestRepository = requestRepository;
        this.adminSubscriptionRequestService = adminSubscriptionRequestService;
    }

    @PostConstruct
    @Transactional
    public void init() {
        seedDefaultClubPlan();
    }

    @Transactional
    public void seedDefaultClubPlan() {
        List<SubscriptionPlan> existingClubPlans = planRepository.findByTargetModuleOrderByDisplayOrderAsc("CLUB");

        boolean alreadyRestructured = false;
        if (existingClubPlans.size() == 1 && "CLUB_PLAN".equalsIgnoreCase(existingClubPlans.get(0).getPlanCode())) {
            Optional<SubscriptionPlanVersion> verOpt = versionRepository
                    .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(existingClubPlans.get(0).getPlanId());
            if (verOpt.isPresent()) {
                Long verId = verOpt.get().getVersionId();
                boolean priceMatches = priceRepository.findByVersionIdAndBillingCycle(verId, "MONTHLY")
                        .map(p -> p.getAmount() != null && p.getAmount().compareTo(BigDecimal.valueOf(299)) == 0)
                        .orElse(false);
                boolean hasMaxSports = limitRepository.findByVersionIdAndLimitCode(verId, "MAX_SPORTS").isPresent();
                boolean noTrial = limitRepository.findByVersionIdAndLimitCode(verId, "TRIAL_DAYS")
                        .map(l -> l.getLimitValue() != null && l.getLimitValue() == 0)
                        .orElse(false);
                alreadyRestructured = priceMatches && hasMaxSports && noTrial;
            }
        }

        if (alreadyRestructured) {
            return;
        }

        // Remove all legacy CLUB plans and their child rows before seeding the single new Club Plan
        if (!existingClubPlans.isEmpty()) {
            for (SubscriptionPlan oldPlan : existingClubPlans) {
                List<SubscriptionPlanVersion> versions = versionRepository.findByPlanIdOrderByVersionNumberDesc(oldPlan.getPlanId());
                for (SubscriptionPlanVersion ver : versions) {
                    featureRepository.deleteAll(featureRepository.findByVersionId(ver.getVersionId()));
                    limitRepository.deleteAll(limitRepository.findByVersionId(ver.getVersionId()));
                    priceRepository.deleteAll(priceRepository.findByVersionId(ver.getVersionId()));
                }
                versionRepository.deleteAll(versions);
            }
            planRepository.deleteAll(existingClubPlans);
            planRepository.flush();
        }

        log.info("Seeding Restructured Single Sports Club Plan (₹299/month, ₹2,999/year, Single Sport, All Modules)...");

        SubscriptionPlan plan = new SubscriptionPlan(
                "CLUB_PLAN",
                "Club Plan",
                "Single sport club management with full access to all modules — members, attendance, matches, leaderboards, finances & inventory.",
                "CLUB",
                1
        );
        plan.setIsActive(1);
        plan = planRepository.save(plan);

        SubscriptionPlanVersion version = new SubscriptionPlanVersion();
        version.setPlanId(plan.getPlanId());
        version.setVersionNumber(1);
        version.setIsPublished(true);
        version.setMarketplaceCommissionRate(BigDecimal.ZERO);
        version = versionRepository.save(version);

        // Prices: ₹299 / month, ₹2,999 / year
        priceRepository.save(new SubscriptionPlanPrice(version.getVersionId(), "MONTHLY", BigDecimal.valueOf(299), "INR"));
        priceRepository.save(new SubscriptionPlanPrice(version.getVersionId(), "YEARLY", BigDecimal.valueOf(2999), "INR"));

        // Limits: Single Sport (1), Unlimited Members/Managers/Batches (-1), No Free Trial (0)
        Map<String, Integer> limits = new LinkedHashMap<>();
        limits.put("MAX_SPORTS", 1);
        limits.put("MAX_MEMBERS", -1);
        limits.put("MAX_MANAGERS", -1);
        limits.put("MAX_BATCHES", -1);
        limits.put("TRIAL_DAYS", 0);
        for (Map.Entry<String, Integer> entry : limits.entrySet()) {
            limitRepository.save(new SubscriptionPlanLimit(version.getVersionId(), entry.getKey(), entry.getValue()));
        }

        // All Club Modules Enabled
        Set<String> features = Set.of(
                "CLUB_BATCH_MANAGEMENT",
                "CLUB_ATTENDANCE",
                "CLUB_FEE_TRACKING",
                "CLUB_EXPENSE_KITTY",
                "CLUB_LEADERBOARD",
                "CLUB_MATCH_SCORING",
                "CLUB_INVENTORY",
                "CLUB_PRIORITY_COURT"
        );
        for (String feat : features) {
            featureRepository.save(new SubscriptionPlanFeature(version.getVersionId(), feat, true));
        }

        log.info("Sports Club subscription plan seeded successfully: CLUB_PLAN.");
    }

    @Transactional(readOnly = true)
    public List<ClubSubscriptionPlanDto> getAllClubPlans() {
        List<SubscriptionPlan> plans = planRepository.findByTargetModuleOrderByDisplayOrderAsc("CLUB");
        return plans.stream()
                .filter(p -> p.getIsActive() != null && p.getIsActive() == 1)
                .map(this::mapToClubPlanDto)
                .collect(Collectors.toList());
    }

    private ClubSubscriptionPlanDto mapToClubPlanDto(SubscriptionPlan plan) {
        ClubSubscriptionPlanDto dto = new ClubSubscriptionPlanDto();
        dto.setPlanId(plan.getPlanId());
        dto.setPlanUuid(plan.getPlanUuid());
        dto.setPlanCode(plan.getPlanCode());
        dto.setName(plan.getName());
        dto.setDescription(plan.getDescription());
        dto.setDisplayOrder(plan.getDisplayOrder());

        Optional<SubscriptionPlanVersion> versionOpt = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(
                plan.getPlanId()
        );

        if (versionOpt.isPresent()) {
            SubscriptionPlanVersion version = versionOpt.get();
            dto.setVersionId(version.getVersionId());
            dto.setVersionNumber(version.getVersionNumber());

            List<SubscriptionPlanPrice> prices = priceRepository.findByVersionId(version.getVersionId());
            prices.forEach(p -> {
                if ("MONTHLY".equalsIgnoreCase(p.getBillingCycle())) {
                    dto.setMonthlyPrice(p.getAmount());
                } else if ("YEARLY".equalsIgnoreCase(p.getBillingCycle())) {
                    dto.setYearlyPrice(p.getAmount());
                }
            });

            List<SubscriptionPlanLimit> limits = limitRepository.findByVersionId(version.getVersionId());
            Map<String, Integer> limitMap = new HashMap<>();
            limits.forEach(l -> limitMap.put(l.getLimitCode(), l.getLimitValue()));
            dto.setLimits(limitMap);

            dto.setMaxMembers(limitMap.getOrDefault("MAX_MEMBERS", -1));
            dto.setMaxManagers(limitMap.getOrDefault("MAX_MANAGERS", -1));
            dto.setTrialDays(limitMap.getOrDefault("TRIAL_DAYS", 0));

            List<SubscriptionPlanFeature> features = featureRepository.findByVersionId(version.getVersionId());
            Map<String, Boolean> featMap = new HashMap<>();
            features.forEach(f -> featMap.put(f.getFeatureCode(), f.getIsEnabled() != null && f.getIsEnabled()));
            dto.setFeatures(featMap);
        }

        return dto;
    }

    @Transactional(readOnly = true)
    public ClubEntitlementSummaryDto getClubEntitlements(UUID orgUuid) {
        Organization org = organizationRepository.findByOrganizationUuid(orgUuid)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found with UUID: " + orgUuid));
        return getClubEntitlements(org.getOrganizationId());
    }

    @Transactional(readOnly = true)
    public ClubEntitlementSummaryDto getClubEntitlements(Long orgId) {
        Organization org = organizationRepository.findById(orgId)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found with ID: " + orgId));

        ClubEntitlementSummaryDto dto = new ClubEntitlementSummaryDto();
        dto.setOrganizationId(org.getOrganizationId());
        dto.setOrganizationUuid(org.getOrganizationUuid().toString());
        dto.setOrganizationName(org.getName());

        SubscriptionPlan plan = planRepository.findByPlanCode("CLUB_PLAN")
                .orElseGet(() -> planRepository.findByTargetModuleOrderByDisplayOrderAsc("CLUB").stream().findFirst().orElse(null));

        Optional<OrganizationSubscription> subOpt = orgSubRepository.findByOrganizationIdAndStatus(orgId, "ACTIVE");

        LocalDateTime now = LocalDateTime.now();
        boolean hasValidActiveSub = false;

        if (subOpt.isPresent()) {
            OrganizationSubscription sub = subOpt.get();
            boolean isTimeExpired = sub.getEndDate() != null && sub.getEndDate().isBefore(now);
            dto.setBillingCycle(sub.getBillingCycle() != null ? sub.getBillingCycle() : "MONTHLY");
            dto.setStartDate(sub.getStartDate());
            dto.setEndDate(sub.getEndDate());
            dto.setIsTrialActive(false);

            if (isTimeExpired) {
                dto.setSubscriptionStatus("EXPIRED");
                dto.setDaysRemaining(0L);
                dto.setIsExpired(true);
            } else {
                hasValidActiveSub = true;
                dto.setSubscriptionStatus("ACTIVE");
                dto.setDaysRemaining(sub.getEndDate() != null ? Math.max(0, ChronoUnit.DAYS.between(now, sub.getEndDate())) : 30L);
                dto.setIsExpired(false);
            }
        } else {
            // No Free Plan / No Auto-Trial
            dto.setSubscriptionStatus("INACTIVE");
            dto.setBillingCycle("MONTHLY");
            dto.setStartDate(null);
            dto.setEndDate(null);
            dto.setDaysRemaining(0L);
            dto.setIsTrialActive(false);
            dto.setIsExpired(true);
        }

        if (hasValidActiveSub && plan != null) {
            dto.setActivePlanCode(plan.getPlanCode());
            dto.setActivePlanName(plan.getName());

            Optional<SubscriptionPlanVersion> versionOpt = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId());
            if (versionOpt.isPresent()) {
                SubscriptionPlanVersion version = versionOpt.get();
                List<SubscriptionPlanFeature> features = featureRepository.findByVersionId(version.getVersionId());
                Map<String, Boolean> featMap = new HashMap<>();
                features.forEach(f -> featMap.put(f.getFeatureCode(), f.getIsEnabled() != null && f.getIsEnabled()));
                dto.setFeatures(featMap);

                List<SubscriptionPlanLimit> limits = limitRepository.findByVersionId(version.getVersionId());
                Map<String, Integer> limitMap = new HashMap<>();
                limits.forEach(l -> limitMap.put(l.getLimitCode(), l.getLimitValue()));
                dto.setMaxMembers(limitMap.getOrDefault("MAX_MEMBERS", -1));
                dto.setMaxManagers(limitMap.getOrDefault("MAX_MANAGERS", -1));
            }
        } else {
            dto.setActivePlanCode("NONE");
            dto.setActivePlanName("No Active Plan");
            dto.setMaxMembers(0);
            dto.setMaxManagers(0);
            dto.setFeatures(Map.of(
                    "CLUB_BATCH_MANAGEMENT", false,
                    "CLUB_ATTENDANCE", false,
                    "CLUB_FEE_TRACKING", false,
                    "CLUB_EXPENSE_KITTY", false,
                    "CLUB_LEADERBOARD", false,
                    "CLUB_MATCH_SCORING", false,
                    "CLUB_INVENTORY", false,
                    "CLUB_PRIORITY_COURT", false
            ));
        }

        // Current Roster Usage
        long memberCount = memberRepository.countByOrganizationIdAndIsActive(orgId, 1);
        dto.setCurrentMembers(memberCount);

        long managerCount = memberRepository.findByOrganizationId(orgId).stream()
                .filter(m -> {
                    String role = m.getRole();
                    return role != null && (
                            role.equalsIgnoreCase("OWNER") ||
                            role.equalsIgnoreCase("ADMIN") ||
                            role.equalsIgnoreCase("CAPTAIN") ||
                            role.equalsIgnoreCase("MANAGER")
                    );
                })
                .count();
        dto.setCurrentManagers(managerCount);

        // Check for pending admin approval requests
        requestRepository.findFirstByOrganizationIdAndRequestStatusOrderByCreatedAtDesc(orgId, "PENDING")
                .ifPresent(req -> {
                    adminSubscriptionRequestService.enrichRequestTransientFields(req);
                    dto.setPendingRequestStatus(req.getRequestStatus());
                    dto.setPendingAmount(req.getAmount());
                    dto.setPendingCreatedAt(req.getCreatedAt());
                    dto.setPendingPlanCode(req.getPlanCode());
                    dto.setPendingPlanName(req.getPlanName());
                });

        return dto;
    }

    @Transactional
    public void validateMemberCapacity(Long orgId) {
        ClubEntitlementSummaryDto entitlements = getClubEntitlements(orgId);

        if (Boolean.TRUE.equals(entitlements.getIsExpired())) {
            throw new SubscriptionEntitlementException(
                    "An active Club Plan (₹299/month) is required to add members and manage club modules.",
                    "CLUB_PLAN",
                    "SUBSCRIPTION_REQUIRED"
            );
        }

        if (entitlements.getMaxMembers() != null && entitlements.getMaxMembers() > 0 && entitlements.getCurrentMembers() >= entitlements.getMaxMembers()) {
            throw new SubscriptionEntitlementException(
                    "Club member limit reached (" + entitlements.getMaxMembers() + ").",
                    "CLUB_PLAN",
                    "MAX_MEMBERS"
            );
        }
    }

    @Transactional(readOnly = true)
    public void validateMemberCapacity(UUID orgUuid) {
        Organization org = organizationRepository.findByOrganizationUuid(orgUuid)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found with UUID: " + orgUuid));
        validateMemberCapacity(org.getOrganizationId());
    }

    @Transactional(readOnly = true)
    public void validateManagerCapacity(Long orgId, String role) {
        if (role == null) return;
        String r = role.trim().toUpperCase();
        boolean isManagerRole = r.equals("OWNER") || r.equals("ADMIN") || r.equals("CAPTAIN") || r.equals("MANAGER");
        if (!isManagerRole) return;

        ClubEntitlementSummaryDto entitlements = getClubEntitlements(orgId);
        if (Boolean.TRUE.equals(entitlements.getIsExpired())) {
            throw new SubscriptionEntitlementException(
                    "An active Club Plan (₹299/month) is required to manage club roles.",
                    "CLUB_PLAN",
                    "SUBSCRIPTION_REQUIRED"
            );
        }
        if (entitlements.getMaxManagers() != null && entitlements.getMaxManagers() > 0 && entitlements.getCurrentManagers() >= entitlements.getMaxManagers()) {
            throw new SubscriptionEntitlementException(
                    "Club admin/manager limit reached (" + entitlements.getMaxManagers() + " managers).",
                    "CLUB_PLAN",
                    "MAX_MANAGERS"
            );
        }
    }

    @Transactional(readOnly = true)
    public void assertActiveClubSubscription(UUID orgUuid) {
        ClubEntitlementSummaryDto entitlements = getClubEntitlements(orgUuid);
        if (Boolean.TRUE.equals(entitlements.getIsExpired())) {
            throw new SubscriptionEntitlementException(
                    "An active Club Plan (₹299/month) is required to access club modules.",
                    "CLUB_PLAN",
                    "SUBSCRIPTION_REQUIRED"
            );
        }
    }

    @Transactional
    public ClubEntitlementSummaryDto subscribeClubPlan(SubscribeClubPlanRequest request) {
        Organization org;
        if (request.getOrganizationId() != null) {
            org = organizationRepository.findById(request.getOrganizationId())
                    .orElseThrow(() -> new ResourceNotFoundException("Organization not found: " + request.getOrganizationId()));
        } else if (request.getOrganizationUuid() != null) {
            org = organizationRepository.findByOrganizationUuid(UUID.fromString(request.getOrganizationUuid()))
                    .orElseThrow(() -> new ResourceNotFoundException("Organization not found: " + request.getOrganizationUuid()));
        } else {
            throw new IllegalArgumentException("Organization ID or UUID must be provided.");
        }

        SubscriptionPlan plan = planRepository.findByPlanCode("CLUB_PLAN")
                .orElseGet(() -> planRepository.findByTargetModuleOrderByDisplayOrderAsc("CLUB").stream()
                        .findFirst()
                        .orElseThrow(() -> new ResourceNotFoundException("Club Subscription Plan not found")));

        SubscriptionPlanVersion version = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId())
                .orElseThrow(() -> new ResourceNotFoundException("No published version for plan: " + plan.getPlanCode()));

        String cycle = request.getBillingCycle() != null ? request.getBillingCycle().toUpperCase() : "MONTHLY";
        int months = "YEARLY".equalsIgnoreCase(cycle) ? 12 : 1;

        BigDecimal fallbackAmount = "YEARLY".equalsIgnoreCase(cycle) ? BigDecimal.valueOf(2999) : BigDecimal.valueOf(299);
        BigDecimal amount = priceRepository.findByVersionIdAndBillingCycle(version.getVersionId(), cycle)
                .map(SubscriptionPlanPrice::getAmount)
                .orElse(fallbackAmount);

        // Submit PENDING PlatformSubscriptionRequest for Admin verification
        adminSubscriptionRequestService.submitSubscriptionRequest(
                org.getOrganizationId(),
                org.getOrganizationUuid(),
                org.getUserId(),
                org.getUserUuid(),
                plan.getPlanId(),
                plan.getPlanUuid(),
                "PLAN_SUBSCRIPTION",
                plan.getPlanCode(),
                plan.getName(),
                "CLUB",
                cycle,
                months,
                amount,
                "MANUAL_VERIFICATION",
                request.getPaymentReference() != null ? request.getPaymentReference() : "CLUB_SUB_" + System.currentTimeMillis(),
                null,
                null
        );

        return getClubEntitlements(org.getOrganizationId());
    }
}

