package com.athlon.identityservice.subscription.service;

import com.athlon.identityservice.exception.ResourceNotFoundException;
import com.athlon.identityservice.exception.SubscriptionEntitlementException;
import com.athlon.identityservice.oganizationsubscription.entity.OrganizationSubscription;
import com.athlon.identityservice.organizationsubscription.repository.OrganizationSubscriptionRepository;
import com.athlon.identityservice.organization.entity.Organization;
import com.athlon.identityservice.organization.repository.CoachFeePackageRepository;
import com.athlon.identityservice.organization.repository.CoachTraineeRepository;
import com.athlon.identityservice.organization.repository.OrganizationRepository;
import com.athlon.identityservice.subscription.dto.CoachEntitlementSummaryDto;
import com.athlon.identityservice.subscription.dto.CoachSubscriptionPlanDto;
import com.athlon.identityservice.subscription.dto.request.SubscribeCoachPlanRequest;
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
public class CoachEntitlementService {

    private static final Logger log = LoggerFactory.getLogger(CoachEntitlementService.class);

    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionPlanVersionRepository versionRepository;
    private final SubscriptionPlanPriceRepository priceRepository;
    private final SubscriptionPlanLimitRepository limitRepository;
    private final SubscriptionPlanFeatureRepository featureRepository;
    private final OrganizationSubscriptionRepository orgSubRepository;
    private final OrganizationRepository organizationRepository;
    private final CoachTraineeRepository coachTraineeRepository;
    private final CoachFeePackageRepository coachFeePackageRepository;
    private final PlatformSubscriptionRequestRepository requestRepository;
    private final AdminSubscriptionRequestService adminSubscriptionRequestService;

    public CoachEntitlementService(
            SubscriptionPlanRepository planRepository,
            SubscriptionPlanVersionRepository versionRepository,
            SubscriptionPlanPriceRepository priceRepository,
            SubscriptionPlanLimitRepository limitRepository,
            SubscriptionPlanFeatureRepository featureRepository,
            OrganizationSubscriptionRepository orgSubRepository,
            OrganizationRepository organizationRepository,
            CoachTraineeRepository coachTraineeRepository,
            CoachFeePackageRepository coachFeePackageRepository,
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
        this.coachTraineeRepository = coachTraineeRepository;
        this.coachFeePackageRepository = coachFeePackageRepository;
        this.requestRepository = requestRepository;
        this.adminSubscriptionRequestService = adminSubscriptionRequestService;
    }

    @PostConstruct
    @Transactional
    public void init() {
        seedDefaultCoachPlans();
    }

    @Transactional
    public void seedDefaultCoachPlans() {
        List<SubscriptionPlan> existingPlans = planRepository.findByTargetModuleOrderByDisplayOrderAsc("COACH");

        boolean alreadyRestructured = false;
        if (existingPlans.size() == 2) {
            Optional<SubscriptionPlan> starterOpt = planRepository.findByPlanCode("COACH_STARTER");
            Optional<SubscriptionPlan> proOpt = planRepository.findByPlanCode("COACH_PRO");
            if (starterOpt.isPresent() && proOpt.isPresent()) {
                Optional<SubscriptionPlanVersion> starterVer = versionRepository
                        .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(starterOpt.get().getPlanId());
                Optional<SubscriptionPlanVersion> proVer = versionRepository
                        .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(proOpt.get().getPlanId());
                if (starterVer.isPresent() && proVer.isPresent()) {
                    boolean starterMatches = limitRepository
                            .findByVersionIdAndLimitCode(starterVer.get().getVersionId(), "MAX_TRAINEES")
                            .map(l -> l.getLimitValue() != null && l.getLimitValue() == 50)
                            .orElse(false)
                            && limitRepository
                                    .findByVersionIdAndLimitCode(starterVer.get().getVersionId(), "TRIAL_DAYS")
                                    .map(l -> l.getLimitValue() != null && l.getLimitValue() == 0)
                                    .orElse(false)
                            && limitRepository
                                    .findByVersionIdAndLimitCode(starterVer.get().getVersionId(), "MAX_SPORTS")
                                    .isPresent();
                    boolean proPriceMatches = priceRepository
                            .findByVersionIdAndBillingCycle(proVer.get().getVersionId(), "MONTHLY")
                            .map(p -> p.getAmount() != null && p.getAmount().compareTo(BigDecimal.valueOf(999)) == 0)
                            .orElse(false);
                    boolean proUnlimited = limitRepository
                            .findByVersionIdAndLimitCode(proVer.get().getVersionId(), "MAX_TRAINEES")
                            .map(l -> l.getLimitValue() != null && l.getLimitValue() < 0)
                            .orElse(false);
                    alreadyRestructured = starterMatches && proPriceMatches && proUnlimited;
                }
            }
        }

        if (alreadyRestructured) {
            return;
        }

        // Remove all legacy COACH plans and their child rows before seeding the 2 new paid plans
        if (!existingPlans.isEmpty()) {
            for (SubscriptionPlan oldPlan : existingPlans) {
                List<SubscriptionPlanVersion> versions = versionRepository.findByPlanIdOrderByVersionNumberDesc(oldPlan.getPlanId());
                for (SubscriptionPlanVersion ver : versions) {
                    featureRepository.deleteAll(featureRepository.findByVersionId(ver.getVersionId()));
                    limitRepository.deleteAll(limitRepository.findByVersionId(ver.getVersionId()));
                    priceRepository.deleteAll(priceRepository.findByVersionId(ver.getVersionId()));
                }
                versionRepository.deleteAll(versions);
            }
            planRepository.deleteAll(existingPlans);
            planRepository.flush();
        }

        log.info("Seeding Restructured 2-Tier Coach Subscription Plans (Starter ₹299, Pro ₹999, No Free/Trial)...");

        Set<String> allModules = Set.of(
                "COACH_CALENDAR",
                "COACH_ATTENDANCE",
                "COACH_FEE_TRACKING",
                "COACH_PROFILE",
                "COACH_DRILL_CARDS",
                "COACH_AUTO_REMINDERS",
                "COACH_VERIFIED_BADGE",
                "COACH_VIDEO_ANALYSIS"
        );

        // 1. STARTER PLAN — Single sport, max 50 students, 3 package rate cards, all modules, ₹299/mo (₹2,999/yr)
        SubscriptionPlan starterPlan = new SubscriptionPlan(
                "COACH_STARTER",
                "Starter Plan",
                "Single sport coach plan with up to 50 students, 3 package rate cards, and full access to all modules.",
                "COACH",
                1
        );
        starterPlan.setIsActive(1);
        starterPlan = planRepository.save(starterPlan);

        SubscriptionPlanVersion starterVer = new SubscriptionPlanVersion();
        starterVer.setPlanId(starterPlan.getPlanId());
        starterVer.setVersionNumber(1);
        starterVer.setIsPublished(true);
        starterVer.setMarketplaceCommissionRate(BigDecimal.ZERO);
        starterVer = versionRepository.save(starterVer);

        priceRepository.save(new SubscriptionPlanPrice(starterVer.getVersionId(), "MONTHLY", BigDecimal.valueOf(299), "INR"));
        priceRepository.save(new SubscriptionPlanPrice(starterVer.getVersionId(), "YEARLY", BigDecimal.valueOf(2999), "INR"));

        Map<String, Integer> starterLimits = new LinkedHashMap<>();
        starterLimits.put("MAX_SPORTS", 1);
        starterLimits.put("MAX_TRAINEES", 50);
        starterLimits.put("MAX_PACKAGES", 3);
        starterLimits.put("MAX_SESSIONS", -1);
        starterLimits.put("TRIAL_DAYS", 0);
        for (Map.Entry<String, Integer> entry : starterLimits.entrySet()) {
            limitRepository.save(new SubscriptionPlanLimit(starterVer.getVersionId(), entry.getKey(), entry.getValue()));
        }
        for (String feat : allModules) {
            featureRepository.save(new SubscriptionPlanFeature(starterVer.getVersionId(), feat, true));
        }

        // 2. PRO PLAN — Single sport, unlimited students, unlimited package rate cards, all modules, ₹999/mo (₹9,999/yr)
        SubscriptionPlan proPlan = new SubscriptionPlan(
                "COACH_PRO",
                "Pro Plan",
                "Single sport coach plan with unlimited students, unlimited package rate cards, and full access to all modules.",
                "COACH",
                2
        );
        proPlan.setIsActive(1);
        proPlan = planRepository.save(proPlan);

        SubscriptionPlanVersion proVer = new SubscriptionPlanVersion();
        proVer.setPlanId(proPlan.getPlanId());
        proVer.setVersionNumber(1);
        proVer.setIsPublished(true);
        proVer.setMarketplaceCommissionRate(BigDecimal.ZERO);
        proVer = versionRepository.save(proVer);

        priceRepository.save(new SubscriptionPlanPrice(proVer.getVersionId(), "MONTHLY", BigDecimal.valueOf(999), "INR"));
        priceRepository.save(new SubscriptionPlanPrice(proVer.getVersionId(), "YEARLY", BigDecimal.valueOf(9999), "INR"));

        Map<String, Integer> proLimits = new LinkedHashMap<>();
        proLimits.put("MAX_SPORTS", 1);
        proLimits.put("MAX_TRAINEES", -1);
        proLimits.put("MAX_PACKAGES", -1);
        proLimits.put("MAX_SESSIONS", -1);
        proLimits.put("TRIAL_DAYS", 0);
        for (Map.Entry<String, Integer> entry : proLimits.entrySet()) {
            limitRepository.save(new SubscriptionPlanLimit(proVer.getVersionId(), entry.getKey(), entry.getValue()));
        }
        for (String feat : allModules) {
            featureRepository.save(new SubscriptionPlanFeature(proVer.getVersionId(), feat, true));
        }

        log.info("Coach subscription plans seeded successfully: COACH_STARTER, COACH_PRO.");
    }

    @Transactional(readOnly = true)
    public List<CoachSubscriptionPlanDto> getAllCoachPlans() {
        List<SubscriptionPlan> plans = planRepository.findByTargetModuleOrderByDisplayOrderAsc("COACH");
        return plans.stream()
                .filter(p -> p.getIsActive() != null && p.getIsActive() == 1)
                .map(this::mapToCoachPlanDto)
                .collect(Collectors.toList());
    }

    private CoachSubscriptionPlanDto mapToCoachPlanDto(SubscriptionPlan plan) {
        CoachSubscriptionPlanDto dto = new CoachSubscriptionPlanDto();
        dto.setPlanId(plan.getPlanId());
        dto.setPlanUuid(plan.getPlanUuid() != null ? plan.getPlanUuid().toString() : null);
        dto.setPlanCode(plan.getPlanCode());
        dto.setName(plan.getName());
        dto.setDescription(plan.getDescription());
        dto.setDisplayOrder(plan.getDisplayOrder());

        Optional<SubscriptionPlanVersion> verOpt = versionRepository
                .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId());

        if (verOpt.isPresent()) {
            SubscriptionPlanVersion version = verOpt.get();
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

            dto.setMaxTrainees(limitMap.getOrDefault("MAX_TRAINEES", "COACH_PRO".equalsIgnoreCase(plan.getPlanCode()) ? -1 : 50));
            dto.setTrialDays(limitMap.getOrDefault("TRIAL_DAYS", 0));

            List<SubscriptionPlanFeature> features = featureRepository.findByVersionId(version.getVersionId());
            Map<String, Boolean> featMap = new HashMap<>();
            features.forEach(f -> featMap.put(f.getFeatureCode(), f.getIsEnabled() != null && f.getIsEnabled()));
            dto.setFeatures(featMap);
        }

        return dto;
    }

    @Transactional(readOnly = true)
    public CoachEntitlementSummaryDto getCoachEntitlements(UUID orgUuid) {
        Organization org = organizationRepository.findByOrganizationUuid(orgUuid)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found with UUID: " + orgUuid));
        return getCoachEntitlements(org);
    }

    @Transactional(readOnly = true)
    public CoachEntitlementSummaryDto getCoachEntitlements(Long orgId) {
        Organization org = organizationRepository.findById(orgId)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found with ID: " + orgId));
        return getCoachEntitlements(org);
    }

    private CoachEntitlementSummaryDto getCoachEntitlements(Organization org) {
        CoachEntitlementSummaryDto dto = new CoachEntitlementSummaryDto();
        dto.setOrganizationId(org.getOrganizationId());
        dto.setOrganizationUuid(org.getOrganizationUuid().toString());
        dto.setOrganizationName(org.getName());

        LocalDateTime now = LocalDateTime.now();
        Optional<OrganizationSubscription> subOpt = orgSubRepository.findByOrganizationIdAndStatus(org.getOrganizationId(), "ACTIVE");

        SubscriptionPlan activePlan = null;
        SubscriptionPlanVersion activeVersion = null;
        boolean hasValidActiveSub = false;

        if (subOpt.isPresent()) {
            OrganizationSubscription sub = subOpt.get();
            boolean isTimeExpired = sub.getEndDate() != null && sub.getEndDate().isBefore(now);
            if (!isTimeExpired) {
                activePlan = sub.getPackageId() != null ? planRepository.findById(sub.getPackageId()).orElse(null) : null;
                if (activePlan != null) {
                    activeVersion = sub.getVersionId() != null
                            ? versionRepository.findById(sub.getVersionId()).orElse(null)
                            : versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(activePlan.getPlanId()).orElse(null);
                }
            }

            if (activePlan != null && activeVersion != null && !isTimeExpired) {
                hasValidActiveSub = true;
                dto.setSubscriptionStatus("ACTIVE");
                dto.setBillingCycle(sub.getBillingCycle() != null ? sub.getBillingCycle() : "MONTHLY");
                dto.setStartDate(sub.getStartDate());
                dto.setEndDate(sub.getEndDate());
                dto.setIsTrialActive(false);
                dto.setDaysRemaining(sub.getEndDate() != null ? Math.max(0, ChronoUnit.DAYS.between(now, sub.getEndDate())) : 30L);
                dto.setIsExpired(false);
            } else {
                dto.setSubscriptionStatus("EXPIRED");
                dto.setBillingCycle("MONTHLY");
                dto.setStartDate(sub.getStartDate());
                dto.setEndDate(sub.getEndDate());
                dto.setDaysRemaining(0L);
                dto.setIsTrialActive(false);
                dto.setIsExpired(true);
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

        if (hasValidActiveSub && activePlan != null && activeVersion != null) {
            dto.setActivePlanCode(activePlan.getPlanCode());
            dto.setActivePlanName(activePlan.getName());

            List<SubscriptionPlanLimit> limits = limitRepository.findByVersionId(activeVersion.getVersionId());
            Map<String, Integer> limitMap = new HashMap<>();
            limits.forEach(l -> limitMap.put(l.getLimitCode(), l.getLimitValue()));
            dto.setLimits(limitMap);
            dto.setMaxTrainees(limitMap.getOrDefault("MAX_TRAINEES", "COACH_PRO".equalsIgnoreCase(activePlan.getPlanCode()) ? -1 : 50));
            dto.setMaxPackages(limitMap.getOrDefault("MAX_PACKAGES", "COACH_PRO".equalsIgnoreCase(activePlan.getPlanCode()) ? -1 : 3));

            List<SubscriptionPlanFeature> features = featureRepository.findByVersionId(activeVersion.getVersionId());
            Map<String, Boolean> featMap = new HashMap<>();
            features.forEach(f -> featMap.put(f.getFeatureCode(), f.getIsEnabled() != null && f.getIsEnabled()));
            dto.setFeatures(featMap);
        } else {
            dto.setActivePlanCode("NONE");
            dto.setActivePlanName("No Active Plan");
            dto.setMaxTrainees(0);
            dto.setMaxPackages(0);
            dto.setLimits(Map.of("MAX_SPORTS", 0, "MAX_TRAINEES", 0, "MAX_PACKAGES", 0, "TRIAL_DAYS", 0));
            dto.setFeatures(new HashMap<>());
        }

        // Active Trainee Roster Usage & Fee Packages Usage
        long currentTrainees = coachTraineeRepository.countByOrganizationUuidAndStatus(org.getOrganizationUuid(), "ACTIVE");
        long currentPackages = coachFeePackageRepository.findByOrganizationUuidOrderByCreatedAtDesc(org.getOrganizationUuid()).size();
        dto.setCurrentTrainees(currentTrainees);
        int maxTr = dto.getMaxTrainees() != null ? dto.getMaxTrainees() : 0;
        dto.setTraineesRemaining(maxTr < 0 ? -1L : Math.max(0L, maxTr - currentTrainees));
        dto.setCurrentPackages(currentPackages);

        // Check for pending admin approval requests
        requestRepository.findFirstByOrganizationIdAndRequestStatusOrderByCreatedAtDesc(org.getOrganizationId(), "PENDING")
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
    public void validateTraineeCapacity(UUID orgUuid) {
        CoachEntitlementSummaryDto entitlements = getCoachEntitlements(orgUuid);

        if (Boolean.TRUE.equals(entitlements.getIsExpired()) || "NONE".equalsIgnoreCase(entitlements.getActivePlanCode())) {
            throw new SubscriptionEntitlementException(
                    "An active Coach subscription is required to add students. Subscribe to Starter Plan (₹299/month) to get started.",
                    "COACH_STARTER",
                    "SUBSCRIPTION_REQUIRED"
            );
        }

        if (entitlements.getMaxTrainees() != null && entitlements.getMaxTrainees() > 0 && entitlements.getCurrentTrainees() >= entitlements.getMaxTrainees()) {
            throw new SubscriptionEntitlementException(
                    "Student limit reached (" + entitlements.getMaxTrainees() + " students on " + entitlements.getActivePlanName() + "). Upgrade to Pro Plan (₹999/month) for unlimited students.",
                    "COACH_PRO",
                    "MAX_TRAINEES"
            );
        }
    }

    @Transactional(readOnly = true)
    public void validatePackageCapacity(UUID orgUuid) {
        CoachEntitlementSummaryDto entitlements = getCoachEntitlements(orgUuid);

        if (Boolean.TRUE.equals(entitlements.getIsExpired()) || "NONE".equalsIgnoreCase(entitlements.getActivePlanCode())) {
            throw new SubscriptionEntitlementException(
                    "An active Coach subscription is required to create package rate cards. Subscribe to Starter Plan (₹299/month) to get started.",
                    "COACH_STARTER",
                    "SUBSCRIPTION_REQUIRED"
            );
        }

        int maxPkg = entitlements.getMaxPackages() != null ? entitlements.getMaxPackages() : -1;
        long currentPkg = entitlements.getCurrentPackages() != null ? entitlements.getCurrentPackages() : 0L;
        if (maxPkg > 0 && currentPkg >= maxPkg) {
            throw new SubscriptionEntitlementException(
                    "Package rate card limit reached (" + maxPkg + " packages on " + entitlements.getActivePlanName() + "). Upgrade to Pro Plan (₹999/month) for unlimited package rate cards.",
                    "COACH_PRO",
                    "MAX_PACKAGES"
            );
        }
    }

    @Transactional(readOnly = true)
    public void assertFeature(UUID orgUuid, String featureCode) {
        CoachEntitlementSummaryDto entitlements = getCoachEntitlements(orgUuid);
        if (Boolean.TRUE.equals(entitlements.getIsExpired()) || "NONE".equalsIgnoreCase(entitlements.getActivePlanCode())) {
            throw new SubscriptionEntitlementException(
                    "An active Coach subscription is required to access this module. Subscribe to Starter Plan (₹299/month) to unlock all modules.",
                    "COACH_STARTER",
                    featureCode
            );
        }
        boolean enabled = entitlements.getFeatures() != null && Boolean.TRUE.equals(entitlements.getFeatures().get(featureCode));
        if (!enabled) {
            throw new SubscriptionEntitlementException(
                    "Feature '" + featureCode + "' is not enabled on your current plan. Please upgrade to unlock it.",
                    "COACH_STARTER",
                    featureCode
            );
        }
    }

    @Transactional
    public CoachEntitlementSummaryDto subscribeCoachPlan(SubscribeCoachPlanRequest request) {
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

        String targetCode = request.getPlanCode() != null ? request.getPlanCode() : "COACH_STARTER";
        SubscriptionPlan plan = planRepository.findByPlanCode(targetCode)
                .orElseThrow(() -> new ResourceNotFoundException("Coach Subscription Plan not found: " + targetCode));

        SubscriptionPlanVersion version = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId())
                .orElseThrow(() -> new ResourceNotFoundException("No published version for plan: " + targetCode));

        String cycle = request.getBillingCycle() != null ? request.getBillingCycle().toUpperCase() : "MONTHLY";
        int months = "YEARLY".equalsIgnoreCase(cycle) ? 12 : 1;

        List<SubscriptionPlanPrice> prices = priceRepository.findByVersionId(version.getVersionId());
        BigDecimal planPrice = "COACH_PRO".equalsIgnoreCase(targetCode)
                ? ("YEARLY".equalsIgnoreCase(cycle) ? BigDecimal.valueOf(9999) : BigDecimal.valueOf(999))
                : ("YEARLY".equalsIgnoreCase(cycle) ? BigDecimal.valueOf(2999) : BigDecimal.valueOf(299));
        for (SubscriptionPlanPrice p : prices) {
            if (cycle.equalsIgnoreCase(p.getBillingCycle()) && p.getAmount() != null) {
                planPrice = p.getAmount();
                break;
            }
        }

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
                "COACH",
                cycle,
                months,
                planPrice,
                "MANUAL_VERIFICATION",
                request.getPaymentReference() != null ? request.getPaymentReference() : "COACH_SUB_" + System.currentTimeMillis(),
                null,
                null
        );

        return getCoachEntitlements(org);
    }
}
