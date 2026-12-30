package com.athlon.identityservice.subscription.service;

import com.athlon.identityservice.community.entity.CommunityDetails;
import com.athlon.identityservice.community.entity.CommunityMember;
import com.athlon.identityservice.community.enums.CommunityMemberStatus;
import com.athlon.identityservice.community.enums.CommunityPlanType;
import com.athlon.identityservice.community.enums.CommunityRole;
import com.athlon.identityservice.community.repository.CommunityDetailsRepository;
import com.athlon.identityservice.community.repository.CommunityMatchRepository;
import com.athlon.identityservice.community.repository.CommunityMemberRepository;
import com.athlon.identityservice.community.repository.CommunityPostRepository;
import com.athlon.identityservice.community.repository.CommunitySessionRepository;
import com.athlon.identityservice.exception.ResourceNotFoundException;
import com.athlon.identityservice.exception.SubscriptionEntitlementException;
import com.athlon.identityservice.oganizationsubscription.entity.OrganizationSubscription;
import com.athlon.identityservice.organizationsubscription.repository.OrganizationSubscriptionRepository;
import com.athlon.identityservice.organization.entity.Organization;
import com.athlon.identityservice.organization.repository.OrganizationRepository;
import com.athlon.identityservice.subscription.dto.CommunityEntitlementSummaryDto;
import com.athlon.identityservice.subscription.dto.CommunitySubscriptionPlanDto;
import com.athlon.identityservice.subscription.dto.request.SubscribeCommunityPlanRequest;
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
public class CommunityEntitlementService {

    private static final Logger log = LoggerFactory.getLogger(CommunityEntitlementService.class);

    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionPlanVersionRepository versionRepository;
    private final SubscriptionPlanPriceRepository priceRepository;
    private final SubscriptionPlanLimitRepository limitRepository;
    private final SubscriptionPlanFeatureRepository featureRepository;
    private final OrganizationSubscriptionRepository orgSubRepository;
    private final OrganizationRepository organizationRepository;
    private final CommunityDetailsRepository communityDetailsRepository;
    private final CommunityMemberRepository communityMemberRepository;
    private final CommunitySessionRepository communitySessionRepository;
    private final CommunityMatchRepository communityMatchRepository;
    private final CommunityPostRepository communityPostRepository;
    private final PlatformSubscriptionRequestRepository requestRepository;
    private final AdminSubscriptionRequestService adminSubscriptionRequestService;

    public CommunityEntitlementService(
            SubscriptionPlanRepository planRepository,
            SubscriptionPlanVersionRepository versionRepository,
            SubscriptionPlanPriceRepository priceRepository,
            SubscriptionPlanLimitRepository limitRepository,
            SubscriptionPlanFeatureRepository featureRepository,
            OrganizationSubscriptionRepository orgSubRepository,
            OrganizationRepository organizationRepository,
            CommunityDetailsRepository communityDetailsRepository,
            CommunityMemberRepository communityMemberRepository,
            CommunitySessionRepository communitySessionRepository,
            CommunityMatchRepository communityMatchRepository,
            CommunityPostRepository communityPostRepository,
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
        this.communityDetailsRepository = communityDetailsRepository;
        this.communityMemberRepository = communityMemberRepository;
        this.communitySessionRepository = communitySessionRepository;
        this.communityMatchRepository = communityMatchRepository;
        this.communityPostRepository = communityPostRepository;
        this.requestRepository = requestRepository;
        this.adminSubscriptionRequestService = adminSubscriptionRequestService;
    }

    @PostConstruct
    @Transactional
    public void init() {
        seedDefaultCommunityPlans();
    }

    @Transactional
    public void seedDefaultCommunityPlans() {
        List<SubscriptionPlan> existingPlans = planRepository.findByTargetModuleOrderByDisplayOrderAsc("COMMUNITY");

        boolean alreadyRestructured = false;
        if (existingPlans.size() == 3) {
            Optional<SubscriptionPlan> freeOpt = planRepository.findByPlanCode("COMMUNITY_FREE");
            Optional<SubscriptionPlan> starterOpt = planRepository.findByPlanCode("COMMUNITY_STARTER");
            Optional<SubscriptionPlan> proOpt = planRepository.findByPlanCode("COMMUNITY_PRO");
            if (freeOpt.isPresent() && starterOpt.isPresent() && proOpt.isPresent()) {
                Optional<SubscriptionPlanVersion> freeVer = versionRepository
                        .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(freeOpt.get().getPlanId());
                Optional<SubscriptionPlanVersion> starterVer = versionRepository
                        .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(starterOpt.get().getPlanId());
                Optional<SubscriptionPlanVersion> proVer = versionRepository
                        .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(proOpt.get().getPlanId());
                if (freeVer.isPresent() && starterVer.isPresent() && proVer.isPresent()) {
                    boolean freeMatches = limitRepository
                            .findByVersionIdAndLimitCode(freeVer.get().getVersionId(), "MAX_SESSIONS")
                            .map(l -> l.getLimitValue() != null && l.getLimitValue() == 5)
                            .orElse(false)
                            && limitRepository
                                    .findByVersionIdAndLimitCode(freeVer.get().getVersionId(), "MAX_MATCHES")
                                    .map(l -> l.getLimitValue() != null && l.getLimitValue() == 20)
                                    .orElse(false);
                    boolean starterPriceMatches = priceRepository
                            .findByVersionIdAndBillingCycle(starterVer.get().getVersionId(), "MONTHLY")
                            .map(p -> p.getAmount() != null && p.getAmount().compareTo(BigDecimal.valueOf(399)) == 0)
                            .orElse(false);
                    boolean proPriceMatches = priceRepository
                            .findByVersionIdAndBillingCycle(proVer.get().getVersionId(), "MONTHLY")
                            .map(p -> p.getAmount() != null && p.getAmount().compareTo(BigDecimal.valueOf(799)) == 0)
                            .orElse(false);
                    alreadyRestructured = freeMatches && starterPriceMatches && proPriceMatches;
                }
            }
        }

        if (alreadyRestructured) {
            return;
        }

        // Remove all legacy COMMUNITY plans and their child rows before seeding the 3 new plans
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

        log.info("Seeding Restructured 3-Tier Community Subscription Plans (Free ₹0, Starter ₹399, Pro ₹799)...");

        // 1. FREE PLAN — Single sport, unlimited members, max 5 sessions, max 20 matches, all modules except Tournament & Feed
        Map<String, Integer> freeLimits = new LinkedHashMap<>();
        freeLimits.put("MAX_SPORTS", 1);
        freeLimits.put("MAX_MEMBERS", -1);
        freeLimits.put("MAX_COORDINATORS", -1);
        freeLimits.put("MAX_SESSIONS", 5);
        freeLimits.put("MAX_MATCHES", 20);
        freeLimits.put("MAX_FEEDS", 0);
        freeLimits.put("MAX_TOURNAMENTS", 0);

        Map<String, Boolean> freeFeatures = new LinkedHashMap<>();
        freeFeatures.put("COMMUNITY_SESSIONS", true);
        freeFeatures.put("COMMUNITY_RSVP", true);
        freeFeatures.put("COMMUNITY_POLLS", true);
        freeFeatures.put("COMMUNITY_EXPENSE_KITTY", true);
        freeFeatures.put("COMMUNITY_LEADERBOARD", true);
        freeFeatures.put("COMMUNITY_MATCH_SCORING", true);
        freeFeatures.put("COMMUNITY_AUTO_ALERTS", true);
        freeFeatures.put("COMMUNITY_FEED", false);
        freeFeatures.put("COMMUNITY_TOURNAMENT", false);

        createCommunityPlanHierarchy(
                "COMMUNITY_FREE",
                "Free Plan",
                "Single sport community with unlimited members, up to 5 sessions, 20 matches, and all modules except Tournament & Feed.",
                0,
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                freeLimits,
                freeFeatures
        );

        // 2. STARTER PLAN — Single sport, unlimited members, max 20 sessions, unlimited matches, 50 feeds, all modules except Tournament, ₹399/mo (₹3,999/yr)
        Map<String, Integer> starterLimits = new LinkedHashMap<>();
        starterLimits.put("MAX_SPORTS", 1);
        starterLimits.put("MAX_MEMBERS", -1);
        starterLimits.put("MAX_COORDINATORS", -1);
        starterLimits.put("MAX_SESSIONS", 20);
        starterLimits.put("MAX_MATCHES", -1);
        starterLimits.put("MAX_FEEDS", 50);
        starterLimits.put("MAX_TOURNAMENTS", 0);

        Map<String, Boolean> starterFeatures = new LinkedHashMap<>();
        starterFeatures.put("COMMUNITY_SESSIONS", true);
        starterFeatures.put("COMMUNITY_RSVP", true);
        starterFeatures.put("COMMUNITY_POLLS", true);
        starterFeatures.put("COMMUNITY_EXPENSE_KITTY", true);
        starterFeatures.put("COMMUNITY_LEADERBOARD", true);
        starterFeatures.put("COMMUNITY_MATCH_SCORING", true);
        starterFeatures.put("COMMUNITY_AUTO_ALERTS", true);
        starterFeatures.put("COMMUNITY_FEED", true);
        starterFeatures.put("COMMUNITY_TOURNAMENT", false);

        createCommunityPlanHierarchy(
                "COMMUNITY_STARTER",
                "Starter Plan",
                "Single sport community with unlimited members, up to 20 sessions, unlimited matches, 50 feeds, and all modules except Tournament.",
                1,
                BigDecimal.valueOf(399),
                BigDecimal.valueOf(3999),
                starterLimits,
                starterFeatures
        );

        // 3. PRO PLAN — Single sport, unlimited members/sessions/matches/feeds, 1 tournament, all modules, ₹799/mo (₹7,999/yr)
        Map<String, Integer> proLimits = new LinkedHashMap<>();
        proLimits.put("MAX_SPORTS", 1);
        proLimits.put("MAX_MEMBERS", -1);
        proLimits.put("MAX_COORDINATORS", -1);
        proLimits.put("MAX_SESSIONS", -1);
        proLimits.put("MAX_MATCHES", -1);
        proLimits.put("MAX_FEEDS", -1);
        proLimits.put("MAX_TOURNAMENTS", 1);

        Map<String, Boolean> proFeatures = new LinkedHashMap<>();
        proFeatures.put("COMMUNITY_SESSIONS", true);
        proFeatures.put("COMMUNITY_RSVP", true);
        proFeatures.put("COMMUNITY_POLLS", true);
        proFeatures.put("COMMUNITY_EXPENSE_KITTY", true);
        proFeatures.put("COMMUNITY_LEADERBOARD", true);
        proFeatures.put("COMMUNITY_MATCH_SCORING", true);
        proFeatures.put("COMMUNITY_AUTO_ALERTS", true);
        proFeatures.put("COMMUNITY_FEED", true);
        proFeatures.put("COMMUNITY_TOURNAMENT", true);

        createCommunityPlanHierarchy(
                "COMMUNITY_PRO",
                "Pro Plan",
                "Single sport community with unlimited members, sessions, matches & feeds, 1 tournament, and full access to all modules.",
                2,
                BigDecimal.valueOf(799),
                BigDecimal.valueOf(7999),
                proLimits,
                proFeatures
        );

        log.info("Community subscription plans seeded successfully: COMMUNITY_FREE, COMMUNITY_STARTER, COMMUNITY_PRO.");
    }

    private void createCommunityPlanHierarchy(
            String planCode,
            String name,
            String description,
            int displayOrder,
            BigDecimal monthlyPrice,
            BigDecimal yearlyPrice,
            Map<String, Integer> limits,
            Map<String, Boolean> features
    ) {
        SubscriptionPlan plan = new SubscriptionPlan(planCode, name, description, "COMMUNITY", displayOrder);
        plan.setIsActive(1);
        plan = planRepository.save(plan);

        SubscriptionPlanVersion ver = new SubscriptionPlanVersion();
        ver.setPlanId(plan.getPlanId());
        ver.setVersionNumber(1);
        ver.setIsPublished(true);
        ver.setMarketplaceCommissionRate(BigDecimal.ZERO);
        ver = versionRepository.save(ver);

        priceRepository.save(new SubscriptionPlanPrice(ver.getVersionId(), "MONTHLY", monthlyPrice, "INR"));
        priceRepository.save(new SubscriptionPlanPrice(ver.getVersionId(), "YEARLY", yearlyPrice, "INR"));

        for (Map.Entry<String, Integer> entry : limits.entrySet()) {
            limitRepository.save(new SubscriptionPlanLimit(ver.getVersionId(), entry.getKey(), entry.getValue()));
        }
        for (Map.Entry<String, Boolean> entry : features.entrySet()) {
            featureRepository.save(new SubscriptionPlanFeature(ver.getVersionId(), entry.getKey(), entry.getValue()));
        }
    }

    @Transactional(readOnly = true)
    public List<CommunitySubscriptionPlanDto> getAllCommunityPlans() {
        List<SubscriptionPlan> plans = planRepository.findByTargetModuleOrderByDisplayOrderAsc("COMMUNITY");
        return plans.stream()
                .filter(p -> p.getIsActive() != null && p.getIsActive() == 1)
                .map(this::mapToCommunityPlanDto)
                .collect(Collectors.toList());
    }

    private CommunitySubscriptionPlanDto mapToCommunityPlanDto(SubscriptionPlan plan) {
        CommunitySubscriptionPlanDto dto = new CommunitySubscriptionPlanDto();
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

            dto.setMaxMembers(limitMap.getOrDefault("MAX_MEMBERS", -1));
            dto.setMaxCoordinators(limitMap.getOrDefault("MAX_COORDINATORS", -1));

            List<SubscriptionPlanFeature> features = featureRepository.findByVersionId(version.getVersionId());
            Map<String, Boolean> featMap = new HashMap<>();
            features.forEach(f -> featMap.put(f.getFeatureCode(), f.getIsEnabled() != null && f.getIsEnabled()));
            dto.setFeatures(featMap);
        }

        return dto;
    }

    @Transactional(readOnly = true)
    public CommunityEntitlementSummaryDto getCommunityEntitlements(UUID communityUuid) {
        Organization org = organizationRepository.findByOrganizationUuid(communityUuid)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found with UUID: " + communityUuid));
        return getCommunityEntitlements(org);
    }

    @Transactional(readOnly = true)
    public CommunityEntitlementSummaryDto getCommunityEntitlements(Long orgId) {
        Organization org = organizationRepository.findById(orgId)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found with ID: " + orgId));
        return getCommunityEntitlements(org);
    }

    private CommunityEntitlementSummaryDto getCommunityEntitlements(Organization org) {
        CommunityEntitlementSummaryDto dto = new CommunityEntitlementSummaryDto();
        dto.setOrganizationId(org.getOrganizationId());
        dto.setOrganizationUuid(org.getOrganizationUuid().toString());
        dto.setOrganizationName(org.getName());

        LocalDateTime now = LocalDateTime.now();
        Optional<OrganizationSubscription> subOpt = orgSubRepository.findByOrganizationIdAndStatus(org.getOrganizationId(), "ACTIVE");

        SubscriptionPlan activePlan = null;
        SubscriptionPlanVersion activeVersion = null;

        if (subOpt.isPresent()) {
            OrganizationSubscription sub = subOpt.get();
            dto.setSubscriptionStatus(sub.getStatus());
            dto.setBillingCycle(sub.getBillingCycle());
            dto.setStartDate(sub.getStartDate());
            dto.setEndDate(sub.getEndDate());
            dto.setIsTrialActive(false);

            if (sub.getEndDate() != null) {
                long remaining = ChronoUnit.DAYS.between(now, sub.getEndDate());
                dto.setDaysRemaining(Math.max(0, remaining));
                dto.setIsExpired(remaining < 0);
            } else {
                dto.setDaysRemaining(365L);
                dto.setIsExpired(false);
            }

            activePlan = planRepository.findById(sub.getPackageId()).orElse(null);
            if (activePlan != null) {
                activeVersion = versionRepository.findById(sub.getVersionId()).orElse(null);
            }
        } else {
            // Free Tier Default
            dto.setSubscriptionStatus("ACTIVE");
            dto.setIsTrialActive(false);
            dto.setIsExpired(false);
            dto.setBillingCycle("MONTHLY");
            dto.setStartDate(org.getCreatedAt() != null ? org.getCreatedAt() : now);
            dto.setEndDate(now.plusYears(10));
            dto.setDaysRemaining(3650L);

            activePlan = planRepository.findByPlanCode("COMMUNITY_FREE").orElse(null);
            if (activePlan != null) {
                activeVersion = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(activePlan.getPlanId()).orElse(null);
            }
        }

        if (activePlan != null) {
            dto.setActivePlanCode(activePlan.getPlanCode());
            dto.setActivePlanName(activePlan.getName());

            if (activeVersion != null) {
                List<SubscriptionPlanLimit> limits = limitRepository.findByVersionId(activeVersion.getVersionId());
                Map<String, Integer> limitMap = new HashMap<>();
                limits.forEach(l -> limitMap.put(l.getLimitCode(), l.getLimitValue()));
                dto.setLimits(limitMap);
                dto.setMaxMembers(limitMap.getOrDefault("MAX_MEMBERS", -1));
                dto.setMaxCoordinators(limitMap.getOrDefault("MAX_COORDINATORS", -1));

                List<SubscriptionPlanFeature> features = featureRepository.findByVersionId(activeVersion.getVersionId());
                Map<String, Boolean> featMap = new HashMap<>();
                features.forEach(f -> featMap.put(f.getFeatureCode(), f.getIsEnabled() != null && f.getIsEnabled()));
                dto.setFeatures(featMap);
            }
        } else {
            dto.setActivePlanCode("COMMUNITY_FREE");
            dto.setActivePlanName("Free Plan");
            dto.setMaxMembers(-1);
            dto.setMaxCoordinators(-1);
            dto.setLimits(Map.of(
                    "MAX_SPORTS", 1,
                    "MAX_MEMBERS", -1,
                    "MAX_COORDINATORS", -1,
                    "MAX_SESSIONS", 5,
                    "MAX_MATCHES", 20,
                    "MAX_FEEDS", 0,
                    "MAX_TOURNAMENTS", 0
            ));
            dto.setFeatures(Map.of(
                    "COMMUNITY_SESSIONS", true,
                    "COMMUNITY_RSVP", true,
                    "COMMUNITY_POLLS", true,
                    "COMMUNITY_EXPENSE_KITTY", true,
                    "COMMUNITY_LEADERBOARD", true,
                    "COMMUNITY_MATCH_SCORING", true,
                    "COMMUNITY_AUTO_ALERTS", true,
                    "COMMUNITY_FEED", false,
                    "COMMUNITY_TOURNAMENT", false
            ));
        }

        // Active Members, Coordinators, Sessions, Matches & Feeds Count
        long currentMembers = communityMemberRepository.countByCommunityUuidAndStatus(org.getOrganizationUuid(), CommunityMemberStatus.ACTIVE);
        dto.setCurrentMembers(currentMembers);
        int maxM = dto.getMaxMembers() != null ? dto.getMaxMembers() : -1;
        dto.setMembersRemaining(maxM < 0 ? -1L : Math.max(0L, (long) maxM - currentMembers));

        List<CommunityMember> activeList = communityMemberRepository.findByCommunityUuidAndStatus(org.getOrganizationUuid(), CommunityMemberStatus.ACTIVE);
        long currentCoordinators = activeList.stream()
                .filter(m -> m.getRole() != null && m.getRole() != CommunityRole.MEMBER)
                .count();
        dto.setCurrentCoordinators(currentCoordinators);

        dto.setCurrentSessions(communitySessionRepository.countByCommunityUuid(org.getOrganizationUuid()));
        dto.setCurrentMatches(communityMatchRepository.countByCommunityUuid(org.getOrganizationUuid()));
        dto.setCurrentFeeds(communityPostRepository.countByCommunityUuid(org.getOrganizationUuid()));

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
    public void validateMemberCapacity(UUID communityUuid) {
        CommunityEntitlementSummaryDto entitlements = getCommunityEntitlements(communityUuid);

        if (Boolean.TRUE.equals(entitlements.getIsExpired())) {
            throw new SubscriptionEntitlementException(
                    "Your community subscription has expired. Please renew to continue accepting member join requests.",
                    entitlements.getActivePlanCode(),
                    "SUBSCRIPTION_EXPIRED"
            );
        }

        if (entitlements.getMaxMembers() != null && entitlements.getMaxMembers() > 0 && entitlements.getCurrentMembers() >= entitlements.getMaxMembers()) {
            throw new SubscriptionEntitlementException(
                    "Community member limit reached (" + entitlements.getMaxMembers() + " members).",
                    "COMMUNITY_PRO",
                    "MAX_MEMBERS"
            );
        }
    }

    @Transactional(readOnly = true)
    public void validateCoordinatorCapacity(UUID communityUuid) {
        CommunityEntitlementSummaryDto entitlements = getCommunityEntitlements(communityUuid);
        if (entitlements.getMaxCoordinators() != null && entitlements.getMaxCoordinators() > 0 && entitlements.getCurrentCoordinators() >= entitlements.getMaxCoordinators()) {
            throw new SubscriptionEntitlementException(
                    "Community coordinator limit reached (" + entitlements.getMaxCoordinators() + " coordinators).",
                    "COMMUNITY_PRO",
                    "MAX_COORDINATORS"
            );
        }
    }

    @Transactional(readOnly = true)
    public void validateSessionCapacity(UUID communityUuid) {
        CommunityEntitlementSummaryDto entitlements = getCommunityEntitlements(communityUuid);
        int maxSessions = entitlements.getLimits() != null ? entitlements.getLimits().getOrDefault("MAX_SESSIONS", -1) : -1;
        long currentSessions = entitlements.getCurrentSessions() != null ? entitlements.getCurrentSessions() : 0L;
        if (maxSessions >= 0 && currentSessions >= maxSessions) {
            String recCode = maxSessions <= 5 ? "COMMUNITY_STARTER" : "COMMUNITY_PRO";
            String recName = maxSessions <= 5 ? "Starter Plan (₹399/month)" : "Pro Plan (₹799/month)";
            throw new SubscriptionEntitlementException(
                    "Session limit reached (" + currentSessions + "/" + maxSessions + " sessions on " + entitlements.getActivePlanName() + "). Upgrade to " + recName + " for more sessions.",
                    recCode,
                    "MAX_SESSIONS"
            );
        }
    }

    @Transactional(readOnly = true)
    public void validateMatchCapacity(UUID communityUuid) {
        CommunityEntitlementSummaryDto entitlements = getCommunityEntitlements(communityUuid);
        int maxMatches = entitlements.getLimits() != null ? entitlements.getLimits().getOrDefault("MAX_MATCHES", -1) : -1;
        long currentMatches = entitlements.getCurrentMatches() != null ? entitlements.getCurrentMatches() : 0L;
        if (maxMatches >= 0 && currentMatches >= maxMatches) {
            throw new SubscriptionEntitlementException(
                    "Match limit reached (" + currentMatches + "/" + maxMatches + " matches on " + entitlements.getActivePlanName() + "). Upgrade to Starter Plan (₹399/month) for unlimited matches.",
                    "COMMUNITY_STARTER",
                    "MAX_MATCHES"
            );
        }
    }

    @Transactional(readOnly = true)
    public void validateFeedCapacity(UUID communityUuid) {
        CommunityEntitlementSummaryDto entitlements = getCommunityEntitlements(communityUuid);
        boolean feedEnabled = entitlements.getFeatures() != null && Boolean.TRUE.equals(entitlements.getFeatures().get("COMMUNITY_FEED"));
        if (!feedEnabled) {
            throw new SubscriptionEntitlementException(
                    "Community Feed is not included in the Free Plan. Upgrade to Starter Plan (₹399/month) to unlock up to 50 feed posts.",
                    "COMMUNITY_STARTER",
                    "COMMUNITY_FEED"
            );
        }
        int maxFeeds = entitlements.getLimits() != null ? entitlements.getLimits().getOrDefault("MAX_FEEDS", -1) : -1;
        long currentFeeds = entitlements.getCurrentFeeds() != null ? entitlements.getCurrentFeeds() : 0L;
        if (maxFeeds >= 0 && currentFeeds >= maxFeeds) {
            throw new SubscriptionEntitlementException(
                    "Feed post limit reached (" + currentFeeds + "/" + maxFeeds + " posts on " + entitlements.getActivePlanName() + "). Upgrade to Pro Plan (₹799/month) for unlimited feeds.",
                    "COMMUNITY_PRO",
                    "MAX_FEEDS"
            );
        }
    }

    @Transactional(readOnly = true)
    public void assertFeature(UUID communityUuid, String featureCode) {
        CommunityEntitlementSummaryDto entitlements = getCommunityEntitlements(communityUuid);
        boolean enabled = entitlements.getFeatures() != null && Boolean.TRUE.equals(entitlements.getFeatures().get(featureCode));
        if (!enabled) {
            String recCode = "COMMUNITY_FEED".equalsIgnoreCase(featureCode) ? "COMMUNITY_STARTER" : "COMMUNITY_PRO";
            String recName = "COMMUNITY_FEED".equalsIgnoreCase(featureCode) ? "Starter Plan (₹399/month)" : "Pro Plan (₹799/month)";
            throw new SubscriptionEntitlementException(
                    "Feature '" + featureCode + "' requires " + recName + ". Please upgrade your community plan to unlock it.",
                    recCode,
                    featureCode
            );
        }
    }

    @Transactional
    public CommunityEntitlementSummaryDto subscribeCommunityPlan(SubscribeCommunityPlanRequest request) {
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

        String targetCode = request.getPlanCode() != null ? request.getPlanCode() : "COMMUNITY_FREE";
        SubscriptionPlan plan = planRepository.findByPlanCode(targetCode)
                .orElseThrow(() -> new ResourceNotFoundException("Community Subscription Plan not found: " + targetCode));

        SubscriptionPlanVersion version = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId())
                .orElseThrow(() -> new ResourceNotFoundException("No published version for plan: " + targetCode));

        boolean isFree = "COMMUNITY_FREE".equalsIgnoreCase(targetCode);

        if (!isFree) {
            String cycle = request.getBillingCycle() != null ? request.getBillingCycle().toUpperCase() : "MONTHLY";
            int months = "YEARLY".equalsIgnoreCase(cycle) ? 12 : 1;
            BigDecimal fallbackAmount = "COMMUNITY_STARTER".equalsIgnoreCase(targetCode)
                    ? ("YEARLY".equalsIgnoreCase(cycle) ? BigDecimal.valueOf(3999) : BigDecimal.valueOf(399))
                    : ("YEARLY".equalsIgnoreCase(cycle) ? BigDecimal.valueOf(7999) : BigDecimal.valueOf(799));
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
                    "COMMUNITY",
                    cycle,
                    months,
                    amount,
                    "MANUAL_VERIFICATION",
                    request.getPaymentReference() != null ? request.getPaymentReference() : "COMMUNITY_SUB_" + System.currentTimeMillis(),
                    null,
                    null
            );

            return getCommunityEntitlements(org);
        }

        // Close any existing active subscription for free plan activation
        orgSubRepository.findByOrganizationIdAndStatus(org.getOrganizationId(), "ACTIVE")
                .ifPresent(existing -> {
                    existing.setStatus("SUPERSEDED");
                    orgSubRepository.save(existing);
                });

        LocalDateTime now = LocalDateTime.now();
        String cycle = request.getBillingCycle() != null ? request.getBillingCycle().toUpperCase() : "MONTHLY";
        LocalDateTime endDate = now.plusYears(100);

        OrganizationSubscription sub = new OrganizationSubscription();
        sub.setOrganizationId(org.getOrganizationId());
        sub.setPackageId(plan.getPlanId());
        sub.setVersionId(version.getVersionId());
        sub.setBillingCycle(cycle);
        sub.setStartDate(now);
        sub.setEndDate(endDate);
        sub.setStatus("ACTIVE");
        sub.setPaymentReference(request.getPaymentReference() != null ? request.getPaymentReference() : "WEB_COMMUNITY_FREE");

        orgSubRepository.save(sub);

        // Sync CommunityDetails entity
        communityDetailsRepository.findByOrganizationUuid(org.getOrganizationUuid()).ifPresent(details -> {
            details.setPlanType(CommunityPlanType.COMMUNITY_FREE);
            details.setMaxMembers(50);
            communityDetailsRepository.save(details);
        });

        return getCommunityEntitlements(org);
    }
}

