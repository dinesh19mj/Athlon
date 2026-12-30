package com.athlon.identityservice.subscription.service;

import com.athlon.identityservice.exception.ResourceNotFoundException;
import com.athlon.identityservice.exception.SubscriptionEntitlementException;
import com.athlon.identityservice.oganizationsubscription.entity.OrganizationSubscription;
import com.athlon.identityservice.organization.entity.Organization;
import com.athlon.identityservice.organization.repository.OrganizationRepository;
import com.athlon.identityservice.organization.repository.VenueStaffRepository;
import com.athlon.identityservice.organizationsubscription.repository.OrganizationSubscriptionRepository;
import com.athlon.identityservice.subscription.dto.request.SaveSubscriptionPlanRequest;
import com.athlon.identityservice.subscription.dto.VenueEntitlementSummaryDto;
import com.athlon.identityservice.subscription.dto.VenueSubscriptionPlanDto;
import com.athlon.identityservice.subscription.entity.*;
import com.athlon.identityservice.subscription.enums.VenueFeatureCode;
import com.athlon.identityservice.subscription.repository.*;
import com.athlon.identityservice.venue.entity.FacilitySport;
import com.athlon.identityservice.venue.entity.Venue;
import com.athlon.identityservice.venue.entity.VenueFacility;
import com.athlon.identityservice.venue.repository.FacilitySportRepository;
import com.athlon.identityservice.venue.repository.VenueFacilityRepository;
import com.athlon.identityservice.venue.repository.VenueRepository;
import jakarta.annotation.PostConstruct;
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
public class SubscriptionEntitlementService {

    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionPlanVersionRepository versionRepository;
    private final SubscriptionPlanPriceRepository priceRepository;
    private final SubscriptionPlanLimitRepository limitRepository;
    private final SubscriptionPlanFeatureRepository featureRepository;
    private final OrganizationSubscriptionAddonRepository addonRepository;
    private final OrganizationSubscriptionRepository orgSubRepository;
    private final OrganizationRepository organizationRepository;
    private final VenueRepository venueRepository;
    private final VenueFacilityRepository facilityRepository;
    private final FacilitySportRepository facilitySportRepository;
    private final VenueStaffRepository staffRepository;
    private final PlatformSubscriptionRequestRepository requestRepository;
    private final AdminSubscriptionRequestService adminSubscriptionRequestService;

    public SubscriptionEntitlementService(
            SubscriptionPlanRepository planRepository,
            SubscriptionPlanVersionRepository versionRepository,
            SubscriptionPlanPriceRepository priceRepository,
            SubscriptionPlanLimitRepository limitRepository,
            SubscriptionPlanFeatureRepository featureRepository,
            OrganizationSubscriptionAddonRepository addonRepository,
            OrganizationSubscriptionRepository orgSubRepository,
            OrganizationRepository organizationRepository,
            VenueRepository venueRepository,
            VenueFacilityRepository facilityRepository,
            FacilitySportRepository facilitySportRepository,
            VenueStaffRepository staffRepository,
            PlatformSubscriptionRequestRepository requestRepository,
            @Lazy AdminSubscriptionRequestService adminSubscriptionRequestService
    ) {
        this.planRepository = planRepository;
        this.versionRepository = versionRepository;
        this.priceRepository = priceRepository;
        this.limitRepository = limitRepository;
        this.featureRepository = featureRepository;
        this.addonRepository = addonRepository;
        this.orgSubRepository = orgSubRepository;
        this.organizationRepository = organizationRepository;
        this.venueRepository = venueRepository;
        this.facilityRepository = facilityRepository;
        this.facilitySportRepository = facilitySportRepository;
        this.staffRepository = staffRepository;
        this.requestRepository = requestRepository;
        this.adminSubscriptionRequestService = adminSubscriptionRequestService;
    }

    @PostConstruct
    @Transactional
    public void init() {
        seedDefaultVenuePlans();
    }

    @Transactional
    public void seedDefaultVenuePlans() {
        // Check if already migrated to the 4-tier paid Venue plan structure (no VENUE_FREE, MAX_SPORTS & MAX_FACILITIES_PER_SPORT present)
        boolean hasFreePlan = planRepository.findByPlanCode("VENUE_FREE").isPresent();
        List<SubscriptionPlan> existingVenuePlans = planRepository.findByTargetModuleOrderByDisplayOrderAsc("VENUE");

        boolean alreadyRestructured = false;
        if (!hasFreePlan && existingVenuePlans.size() == 4) {
            Optional<SubscriptionPlan> starterOpt = planRepository.findByPlanCode("VENUE_STARTER");
            Optional<SubscriptionPlan> businessOpt = planRepository.findByPlanCode("VENUE_BUSINESS");
            if (starterOpt.isPresent() && businessOpt.isPresent()) {
                Optional<SubscriptionPlanVersion> starterVer = versionRepository
                        .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(starterOpt.get().getPlanId());
                Optional<SubscriptionPlanVersion> businessVer = versionRepository
                        .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(businessOpt.get().getPlanId());
                if (starterVer.isPresent() && businessVer.isPresent()) {
                    boolean hasMaxSports = limitRepository
                            .findByVersionIdAndLimitCode(starterVer.get().getVersionId(), "MAX_SPORTS")
                            .isPresent();
                    boolean hasPerSportLimit = limitRepository
                            .findByVersionIdAndLimitCode(starterVer.get().getVersionId(), "MAX_FACILITIES_PER_SPORT")
                            .isPresent();
                    boolean businessPriceMatches = priceRepository
                            .findByVersionIdAndBillingCycle(businessVer.get().getVersionId(), "MONTHLY")
                            .map(p -> p.getAmount() != null && p.getAmount().compareTo(BigDecimal.valueOf(1499)) == 0)
                            .orElse(false);
                    alreadyRestructured = hasMaxSports && hasPerSportLimit && businessPriceMatches;
                }
            }
        }

        if (alreadyRestructured) {
            return;
        }

        // Remove all legacy VENUE plans and their child rows before seeding the 4 new plans
        if (!existingVenuePlans.isEmpty()) {
            for (SubscriptionPlan oldPlan : existingVenuePlans) {
                List<SubscriptionPlanVersion> versions = versionRepository.findByPlanIdOrderByVersionNumberDesc(oldPlan.getPlanId());
                for (SubscriptionPlanVersion ver : versions) {
                    featureRepository.deleteAll(featureRepository.findByVersionId(ver.getVersionId()));
                    limitRepository.deleteAll(limitRepository.findByVersionId(ver.getVersionId()));
                    priceRepository.deleteAll(priceRepository.findByVersionId(ver.getVersionId()));
                }
                versionRepository.deleteAll(versions);
            }
            planRepository.deleteAll(existingVenuePlans);
            planRepository.flush();
        }

        Set<VenueFeatureCode> allModules = Arrays.stream(VenueFeatureCode.values()).collect(Collectors.toSet());

        // 1. STARTER PLAN — Single sport, max 5 venues/courts, all modules, ₹499/mo (₹4,999/yr)
        Map<String, Integer> starterLimits = new LinkedHashMap<>();
        starterLimits.put("MAX_SPORTS", 1);
        starterLimits.put("MAX_FACILITIES_PER_SPORT", 5);
        starterLimits.put("MAX_FACILITIES", 5);
        starterLimits.put("MAX_VENUES", -1);
        starterLimits.put("MAX_STAFF", -1);
        createPlanHierarchy(
                "VENUE_STARTER",
                "Starter Plan",
                "Single sport venue with up to 5 courts and full access to all modules",
                1,
                BigDecimal.ZERO,
                BigDecimal.valueOf(499),
                BigDecimal.valueOf(4999),
                starterLimits,
                allModules
        );

        // 2. PRO PLAN — Single sport, >5 (unlimited) venues/courts, all modules, ₹999/mo (₹9,999/yr)
        Map<String, Integer> proLimits = new LinkedHashMap<>();
        proLimits.put("MAX_SPORTS", 1);
        proLimits.put("MAX_FACILITIES_PER_SPORT", -1);
        proLimits.put("MAX_FACILITIES", -1);
        proLimits.put("MAX_VENUES", -1);
        proLimits.put("MAX_STAFF", -1);
        createPlanHierarchy(
                "VENUE_PRO",
                "Pro Plan",
                "Single sport venue with unlimited courts (>5) and full access to all modules",
                2,
                BigDecimal.ZERO,
                BigDecimal.valueOf(999),
                BigDecimal.valueOf(9999),
                proLimits,
                allModules
        );

        // 3. BUSINESS PLAN — Multiple sports, max 5 venues/courts per sport, all modules, ₹1,499/mo (₹14,999/yr)
        Map<String, Integer> businessLimits = new LinkedHashMap<>();
        businessLimits.put("MAX_SPORTS", -1);
        businessLimits.put("MAX_FACILITIES_PER_SPORT", 5);
        businessLimits.put("MAX_FACILITIES", -1);
        businessLimits.put("MAX_VENUES", -1);
        businessLimits.put("MAX_STAFF", -1);
        createPlanHierarchy(
                "VENUE_BUSINESS",
                "Business Plan",
                "Multi-sport venue handling up to 5 courts per sport with full access to all modules",
                3,
                BigDecimal.ZERO,
                BigDecimal.valueOf(1499),
                BigDecimal.valueOf(14999),
                businessLimits,
                allModules
        );

        // 4. ENTERPRISE PLAN — Multiple sports, unlimited venues/courts per sport, all modules, ₹2,499/mo (₹24,999/yr)
        Map<String, Integer> enterpriseLimits = new LinkedHashMap<>();
        enterpriseLimits.put("MAX_SPORTS", -1);
        enterpriseLimits.put("MAX_FACILITIES_PER_SPORT", -1);
        enterpriseLimits.put("MAX_FACILITIES", -1);
        enterpriseLimits.put("MAX_VENUES", -1);
        enterpriseLimits.put("MAX_STAFF", -1);
        createPlanHierarchy(
                "VENUE_ENTERPRISE",
                "Enterprise Plan",
                "Multi-sport enterprise with unlimited courts per sport and full access to all modules",
                4,
                BigDecimal.ZERO,
                BigDecimal.valueOf(2499),
                BigDecimal.valueOf(24999),
                enterpriseLimits,
                allModules
        );
    }

    private void createPlanHierarchy(
            String planCode,
            String name,
            String description,
            int displayOrder,
            BigDecimal commissionRate,
            BigDecimal monthlyPrice,
            BigDecimal yearlyPrice,
            Map<String, Integer> limits,
            Set<VenueFeatureCode> features
    ) {
        SubscriptionPlan plan = planRepository.save(new SubscriptionPlan(planCode, name, description, "VENUE", displayOrder));
        SubscriptionPlanVersion version = versionRepository.save(new SubscriptionPlanVersion(plan.getPlanId(), 1, commissionRate, true));

        priceRepository.save(new SubscriptionPlanPrice(version.getVersionId(), "MONTHLY", monthlyPrice, "INR"));
        priceRepository.save(new SubscriptionPlanPrice(version.getVersionId(), "YEARLY", yearlyPrice, "INR"));

        for (Map.Entry<String, Integer> entry : limits.entrySet()) {
            limitRepository.save(new SubscriptionPlanLimit(version.getVersionId(), entry.getKey(), entry.getValue()));
        }

        for (VenueFeatureCode feat : VenueFeatureCode.values()) {
            boolean enabled = features.contains(feat);
            featureRepository.save(new SubscriptionPlanFeature(version.getVersionId(), feat.name(), enabled));
        }
    }

    @Transactional(readOnly = true)
    public List<VenueSubscriptionPlanDto> getAllVenuePlans() {
        List<SubscriptionPlan> plans = planRepository.findByTargetModuleOrderByDisplayOrderAsc("VENUE");
        List<VenueSubscriptionPlanDto> dtos = new ArrayList<>();

        for (SubscriptionPlan plan : plans) {
            if (plan.getIsActive() != null && plan.getIsActive() == 0) continue;
            Optional<SubscriptionPlanVersion> optVer = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId());
            if (optVer.isEmpty()) continue;
            SubscriptionPlanVersion ver = optVer.get();

            VenueSubscriptionPlanDto dto = new VenueSubscriptionPlanDto();
            dto.setPlanId(plan.getPlanId());
            dto.setPlanUuid(plan.getPlanUuid());
            dto.setPlanCode(plan.getPlanCode());
            dto.setName(plan.getName());
            dto.setDescription(plan.getDescription());
            dto.setDisplayOrder(plan.getDisplayOrder());
            dto.setVersionId(ver.getVersionId());
            dto.setVersionNumber(ver.getVersionNumber());
            dto.setMarketplaceCommissionRate(ver.getMarketplaceCommissionRate());

            List<SubscriptionPlanPrice> prices = priceRepository.findByVersionId(ver.getVersionId());
            for (SubscriptionPlanPrice p : prices) {
                if ("MONTHLY".equalsIgnoreCase(p.getBillingCycle())) dto.setMonthlyPrice(p.getAmount());
                if ("YEARLY".equalsIgnoreCase(p.getBillingCycle())) dto.setYearlyPrice(p.getAmount());
            }

            Map<String, Integer> limits = new HashMap<>();
            for (SubscriptionPlanLimit lim : limitRepository.findByVersionId(ver.getVersionId())) {
                limits.put(lim.getLimitCode(), lim.getLimitValue());
            }
            dto.setLimits(limits);

            Map<String, Boolean> feats = new HashMap<>();
            for (SubscriptionPlanFeature f : featureRepository.findByVersionId(ver.getVersionId())) {
                feats.put(f.getFeatureCode(), f.getIsEnabled());
            }
            dto.setFeatures(feats);

            dtos.add(dto);
        }

        return dtos;
    }

    private Map<String, Integer> computeFacilitiesBySport(List<Long> venueIds, Long excludingFacilityId) {
        Map<String, Integer> bySport = new LinkedHashMap<>();
        if (venueIds == null || venueIds.isEmpty()) {
            return bySport;
        }
        List<VenueFacility> facilities = facilityRepository.findByVenueIdIn(venueIds);
        if (excludingFacilityId != null) {
            facilities = facilities.stream()
                    .filter(f -> !excludingFacilityId.equals(f.getFacilityId()))
                    .collect(Collectors.toList());
        }
        if (facilities.isEmpty()) {
            return bySport;
        }
        List<Long> facIds = facilities.stream().map(VenueFacility::getFacilityId).collect(Collectors.toList());
        List<FacilitySport> allSports = facilitySportRepository.findByFacilityIdIn(facIds);
        Map<Long, List<FacilitySport>> sportsByFac = allSports.stream()
                .collect(Collectors.groupingBy(FacilitySport::getFacilityId));

        for (VenueFacility f : facilities) {
            List<FacilitySport> fsList = sportsByFac.getOrDefault(f.getFacilityId(), Collections.emptyList());
            if (fsList.isEmpty()) {
                bySport.merge("General", 1, Integer::sum);
            } else {
                Set<String> seenOnFacility = new HashSet<>();
                for (FacilitySport fs : fsList) {
                    String name = (fs.getSportName() != null && !fs.getSportName().trim().isEmpty())
                            ? fs.getSportName().trim()
                            : "General";
                    String key = name.toLowerCase(Locale.ROOT);
                    if (seenOnFacility.add(key)) {
                        // Preserve readable casing if already present
                        String displayKey = bySport.keySet().stream()
                                .filter(k -> k.equalsIgnoreCase(name))
                                .findFirst()
                                .orElse(name);
                        bySport.merge(displayKey, 1, Integer::sum);
                    }
                }
            }
        }
        return bySport;
    }

    private void populatePendingRequest(UUID organizationUuid, VenueEntitlementSummaryDto summary) {
        requestRepository.findFirstByOrganizationUuidAndRequestStatusOrderByCreatedAtDesc(organizationUuid, "PENDING")
                .ifPresent(req -> {
                    adminSubscriptionRequestService.enrichRequestTransientFields(req);
                    summary.setPendingRequestStatus(req.getRequestStatus());
                    summary.setPendingAmount(req.getAmount());
                    summary.setPendingCreatedAt(req.getCreatedAt());
                    summary.setPendingPlanCode(req.getPlanCode());
                    summary.setPendingPlanName(req.getPlanName());
                    summary.setPendingBillingCycle(req.getBillingPeriodMonths() != null && req.getBillingPeriodMonths() >= 12 ? "YEARLY" : "MONTHLY");
                });
    }

    @Transactional
    public VenueEntitlementSummaryDto getVenueEntitlements(UUID organizationUuid) {
        Organization organization = organizationRepository.findByOrganizationUuid(organizationUuid)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found with UUID: " + organizationUuid));

        // Actual Resource Usage (computed regardless of subscription state)
        Map<String, Integer> usage = new HashMap<>();
        List<Venue> venues = venueRepository.findByOrganizationUuid(organizationUuid);
        usage.put("VENUES_USED", venues.size());

        List<Long> venueIds = venues.stream().map(Venue::getVenueId).collect(Collectors.toList());
        long facilitiesCount = venueIds.isEmpty() ? 0 : facilityRepository.countByVenueIdIn(venueIds);
        usage.put("FACILITIES_USED", (int) facilitiesCount);

        Map<String, Integer> facilitiesBySport = computeFacilitiesBySport(venueIds, null);
        usage.put("SPORTS_USED", facilitiesBySport.size());

        int staffCount = staffRepository.findByOrganizationUuidAndIsActiveOrderByCreatedAtDesc(organizationUuid, 1).size();
        usage.put("STAFF_USED", staffCount);

        // Find active paid subscription (No Free plan)
        Optional<OrganizationSubscription> optSub = orgSubRepository.findByOrganizationIdAndStatus(organization.getOrganizationId(), "ACTIVE");
        OrganizationSubscription activeSub = null;
        boolean hadPriorExpiredSub = false;

        if (optSub.isPresent()) {
            OrganizationSubscription sub = optSub.get();
            boolean isLegacyOrFree = "LEGACY_GRANDFATHERED".equals(sub.getPaymentReference())
                    || "FREE_TIER_INIT".equals(sub.getPaymentReference())
                    || "FREE_PLAN_ACTIVATION".equals(sub.getPaymentReference());
            boolean isTimeExpired = sub.getEndDate() != null && sub.getEndDate().isBefore(LocalDateTime.now());

            SubscriptionPlanVersion resolvedVer = resolveSubscriptionVersionOrNull(sub);
            SubscriptionPlan resolvedPlan = resolvedVer != null
                    ? planRepository.findById(resolvedVer.getPlanId()).orElse(null)
                    : null;

            if (isLegacyOrFree || isTimeExpired || resolvedPlan == null) {
                sub.setStatus("EXPIRED");
                orgSubRepository.save(sub);
                hadPriorExpiredSub = !isLegacyOrFree;
            } else {
                activeSub = sub;
            }
        }

        // No active paid plan → return INACTIVE / EXPIRED summary (no auto-assigned free plan)
        if (activeSub == null) {
            VenueEntitlementSummaryDto summary = new VenueEntitlementSummaryDto();
            summary.setPlanCode("NONE");
            summary.setPlanName("No Active Plan");
            summary.setBillingCycle("MONTHLY");
            summary.setStatus(hadPriorExpiredSub ? "EXPIRED" : "INACTIVE");
            summary.setStartDate(null);
            summary.setEndDate(null);
            summary.setMarketplaceCommissionRate(BigDecimal.ZERO);
            summary.setExpired(true);
            summary.setDaysRemaining(0L);

            Map<String, Integer> zeroLimits = new LinkedHashMap<>();
            zeroLimits.put("MAX_SPORTS", 0);
            zeroLimits.put("MAX_FACILITIES_PER_SPORT", 0);
            zeroLimits.put("MAX_FACILITIES", 0);
            zeroLimits.put("MAX_VENUES", 0);
            zeroLimits.put("MAX_STAFF", 0);
            summary.setLimits(zeroLimits);
            summary.setUsage(usage);
            summary.setFacilitiesBySport(facilitiesBySport);

            Map<String, Boolean> disabledFeatures = new HashMap<>();
            for (VenueFeatureCode feat : VenueFeatureCode.values()) {
                disabledFeatures.put(feat.name(), false);
            }
            summary.setFeatures(disabledFeatures);
            summary.setCanAddFacility(false);
            summary.setCanAddStaff(false);
            summary.setCanAddVenue(false);

            populatePendingRequest(organizationUuid, summary);
            return summary;
        }

        // Resolve version & plan for active subscription
        SubscriptionPlanVersion version = resolveSubscriptionVersionOrNull(activeSub);
        SubscriptionPlan plan = planRepository.findById(version.getPlanId())
                .orElseThrow(() -> new IllegalStateException("Plan not found for version: " + version.getVersionId()));

        VenueEntitlementSummaryDto summary = new VenueEntitlementSummaryDto();
        summary.setPlanCode(plan.getPlanCode());
        summary.setPlanName(plan.getName());
        summary.setBillingCycle(activeSub.getBillingCycle() != null ? activeSub.getBillingCycle() : "MONTHLY");
        summary.setStatus(activeSub.getStatus());
        summary.setStartDate(activeSub.getStartDate());
        summary.setEndDate(activeSub.getEndDate());
        summary.setMarketplaceCommissionRate(version.getMarketplaceCommissionRate());

        LocalDateTime now = LocalDateTime.now();
        boolean isExpired = activeSub.getEndDate() != null && activeSub.getEndDate().isBefore(now);
        summary.setExpired(isExpired);
        summary.setDaysRemaining(activeSub.getEndDate() != null ? ChronoUnit.DAYS.between(now, activeSub.getEndDate()) : 0L);

        // Limits + active add-ons
        Map<String, Integer> limits = new HashMap<>();
        for (SubscriptionPlanLimit lim : limitRepository.findByVersionId(version.getVersionId())) {
            limits.put(lim.getLimitCode(), lim.getLimitValue());
        }

        List<OrganizationSubscriptionAddon> addons = addonRepository.findBySubscriptionIdAndStatus(activeSub.getOrganizationSubscriptionId(), "ACTIVE");
        for (OrganizationSubscriptionAddon addon : addons) {
            String targetLimitKey = "MAX_" + addon.getAddonType().toUpperCase() + "S";
            int base = limits.getOrDefault(targetLimitKey, 0);
            if (base >= 0) {
                limits.put(targetLimitKey, base + addon.getQuantity());
            }
        }
        summary.setLimits(limits);
        summary.setUsage(usage);
        summary.setFacilitiesBySport(facilitiesBySport);

        // Feature flags
        Map<String, Boolean> features = new HashMap<>();
        for (SubscriptionPlanFeature f : featureRepository.findByVersionId(version.getVersionId())) {
            features.put(f.getFeatureCode(), f.getIsEnabled());
        }
        summary.setFeatures(features);

        // Quota headroom indicators (-1 means unlimited)
        int maxFacilities = limits.getOrDefault("MAX_FACILITIES", -1);
        int maxStaff = limits.getOrDefault("MAX_STAFF", -1);
        int maxVenues = limits.getOrDefault("MAX_VENUES", -1);
        summary.setCanAddFacility(maxFacilities < 0 || (int) facilitiesCount < maxFacilities);
        summary.setCanAddStaff(maxStaff < 0 || staffCount < maxStaff);
        summary.setCanAddVenue(maxVenues < 0 || venues.size() < maxVenues);

        populatePendingRequest(organizationUuid, summary);
        return summary;
    }

    private SubscriptionPlan findDefaultVenuePlan() {
        List<SubscriptionPlan> venuePlans = planRepository.findByTargetModuleOrderByDisplayOrderAsc("VENUE");
        if (venuePlans.isEmpty()) {
            venuePlans = planRepository.findAll();
        }
        if (venuePlans.isEmpty()) {
            throw new IllegalStateException("No subscription plans found in database");
        }
        return venuePlans.stream()
                .filter(p -> "VENUE_STARTER".equalsIgnoreCase(p.getPlanCode()))
                .findFirst()
                .orElse(venuePlans.get(0));
    }

    private SubscriptionPlanVersion resolveSubscriptionVersionOrNull(OrganizationSubscription sub) {
        if (sub.getVersionId() != null) {
            Optional<SubscriptionPlanVersion> opt = versionRepository.findById(sub.getVersionId());
            if (opt.isPresent()) return opt.get();
        }
        if (sub.getPackageId() != null) {
            Optional<SubscriptionPlanVersion> opt = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(sub.getPackageId());
            if (opt.isPresent()) return opt.get();
        }
        return null;
    }

    @Transactional
    public VenueEntitlementSummaryDto subscribeVenuePlan(UUID organizationUuid, String planCodeOrUuid, String billingCycle, String paymentReference) {
        Organization organization = organizationRepository.findByOrganizationUuid(organizationUuid)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found with UUID: " + organizationUuid));

        SubscriptionPlan plan = null;
        if (planCodeOrUuid != null && !planCodeOrUuid.trim().isEmpty()) {
            try {
                UUID planUuid = UUID.fromString(planCodeOrUuid.trim());
                plan = planRepository.findByPlanUuid(planUuid).orElse(null);
            } catch (IllegalArgumentException ignored) {}

            if (plan == null) {
                plan = planRepository.findByPlanCode(planCodeOrUuid.trim()).orElse(null);
            }
        }

        if (plan == null) {
            plan = findDefaultVenuePlan();
        }

        final SubscriptionPlan targetPlan = plan;
        SubscriptionPlanVersion version = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(targetPlan.getPlanId())
                .orElseThrow(() -> new IllegalStateException("No published version for plan: " + targetPlan.getName()));

        String cycle = (billingCycle != null && "YEARLY".equalsIgnoreCase(billingCycle)) ? "YEARLY" : "MONTHLY";

        List<SubscriptionPlanPrice> prices = priceRepository.findByVersionId(version.getVersionId());
        BigDecimal planPrice = BigDecimal.ZERO;
        for (SubscriptionPlanPrice p : prices) {
            if (cycle.equalsIgnoreCase(p.getBillingCycle())) {
                planPrice = p.getAmount();
            }
        }

        // All Venue plans are paid plans → route to PENDING PlatformSubscriptionRequest for verification
        int months = "YEARLY".equalsIgnoreCase(cycle) ? 12 : 1;
        adminSubscriptionRequestService.submitSubscriptionRequest(
                organization.getOrganizationId(),
                organization.getOrganizationUuid(),
                organization.getUserId(),
                organization.getUserUuid(),
                plan.getPlanId(),
                plan.getPlanUuid(),
                "PLAN_SUBSCRIPTION",
                plan.getPlanCode(),
                plan.getName(),
                "VENUE",
                cycle,
                months,
                planPrice,
                "MANUAL_VERIFICATION",
                paymentReference != null ? paymentReference : "VENUE_SUB_" + System.currentTimeMillis(),
                null,
                null
        );
        return getVenueEntitlements(organizationUuid);
    }

    @Transactional
    public void assertFeature(UUID organizationUuid, VenueFeatureCode feature) {
        if (organizationUuid == null) return;
        VenueEntitlementSummaryDto summary = getVenueEntitlements(organizationUuid);
        if (summary.isExpired() || "NONE".equalsIgnoreCase(summary.getPlanCode())) {
            throw new SubscriptionEntitlementException(
                    "An active Venue subscription plan is required to access this module. Subscribe to Starter Plan (₹499/month) to unlock all modules.",
                    "VENUE_STARTER",
                    feature.name()
            );
        }
        Boolean isEnabled = summary.getFeatures().getOrDefault(feature.name(), false);

        if (!Boolean.TRUE.equals(isEnabled)) {
            VenueSubscriptionPlanDto recommended = resolveRecommendedPlanForFeature(feature.name());
            String recCode = recommended != null ? recommended.getPlanCode() : "VENUE_STARTER";
            String recName = recommended != null ? recommended.getName() : "Starter Plan";
            throw new SubscriptionEntitlementException(
                    "Feature '" + feature.name() + "' is not included in your current " + summary.getPlanName() + " plan. Upgrade to " + recName + " to unlock.",
                    recCode,
                    feature.name()
            );
        }
    }

    @Transactional
    public void assertQuota(UUID organizationUuid, String limitCode, int increment) {
        if (organizationUuid == null) return;
        VenueEntitlementSummaryDto summary = getVenueEntitlements(organizationUuid);

        if (summary.isExpired() || "NONE".equalsIgnoreCase(summary.getPlanCode())) {
            throw new SubscriptionEntitlementException(
                    "An active Venue subscription plan is required. Subscribe to Starter Plan (₹499/month) to get started.",
                    "VENUE_STARTER",
                    limitCode
            );
        }

        int maxLimit = summary.getLimits().getOrDefault(limitCode, -1);
        if (maxLimit < 0) {
            return; // Unlimited
        }

        int currentUsage = 0;
        if ("MAX_FACILITIES".equals(limitCode)) {
            currentUsage = summary.getUsage().getOrDefault("FACILITIES_USED", 0);
        } else if ("MAX_STAFF".equals(limitCode)) {
            currentUsage = summary.getUsage().getOrDefault("STAFF_USED", 0);
        } else if ("MAX_VENUES".equals(limitCode)) {
            currentUsage = summary.getUsage().getOrDefault("VENUES_USED", 0);
        }

        if (currentUsage + increment > maxLimit) {
            VenueSubscriptionPlanDto recommended = resolveRecommendedPlanForLimit(limitCode, currentUsage + increment);
            String recCode = recommended != null ? recommended.getPlanCode() : "VENUE_PRO";
            String recName = recommended != null ? recommended.getName() : "Pro Plan";
            throw new SubscriptionEntitlementException(
                    "Quota limit reached for " + limitCode + ". Current usage: " + currentUsage + ", Limit: " + maxLimit + ". Upgrade to " + recName + ".",
                    recCode,
                    limitCode
            );
        }
    }

    /**
     * Enforces single-sport vs multi-sport and per-sport court/facility limits:
     * - Starter (₹499): 1 sport, max 5 courts
     * - Pro (₹999): 1 sport, unlimited courts
     * - Business (₹1,499): multiple sports, max 5 courts per sport
     * - Enterprise (₹2,499): multiple sports, unlimited courts per sport
     */
    @Transactional
    public void assertFacilitySportQuota(UUID organizationUuid, List<String> requestedSportNames, Long excludingFacilityId) {
        if (organizationUuid == null) return;
        VenueEntitlementSummaryDto summary = getVenueEntitlements(organizationUuid);

        if (summary.isExpired() || "NONE".equalsIgnoreCase(summary.getPlanCode())) {
            throw new SubscriptionEntitlementException(
                    "An active Venue subscription is required to add or configure courts. Subscribe to Starter Plan (₹499/month) to get started.",
                    "VENUE_STARTER",
                    "MAX_FACILITIES_PER_SPORT"
            );
        }

        int maxSports = summary.getLimits().getOrDefault("MAX_SPORTS", -1);
        int maxPerSport = summary.getLimits().getOrDefault("MAX_FACILITIES_PER_SPORT", -1);

        List<Venue> venues = venueRepository.findByOrganizationUuid(organizationUuid);
        List<Long> venueIds = venues.stream().map(Venue::getVenueId).collect(Collectors.toList());
        Map<String, Integer> existingBySport = computeFacilitiesBySport(venueIds, excludingFacilityId);

        // Normalize requested sports (default to "General" if none provided)
        List<String> normalizedRequested = new ArrayList<>();
        Set<String> requestedLower = new LinkedHashSet<>();
        if (requestedSportNames != null) {
            for (String s : requestedSportNames) {
                if (s != null && !s.trim().isEmpty()) {
                    String trimmed = s.trim();
                    if (requestedLower.add(trimmed.toLowerCase(Locale.ROOT))) {
                        normalizedRequested.add(trimmed);
                    }
                }
            }
        }
        if (normalizedRequested.isEmpty()) {
            normalizedRequested.add("General");
            requestedLower.add("general");
        }

        // 1. Check MAX_SPORTS (Single-sport vs Multi-sport)
        if (maxSports > 0) {
            Set<String> combinedSports = new HashSet<>();
            for (String existing : existingBySport.keySet()) {
                combinedSports.add(existing.toLowerCase(Locale.ROOT));
            }
            combinedSports.addAll(requestedLower);

            if (combinedSports.size() > maxSports) {
                throw new SubscriptionEntitlementException(
                        "Your " + summary.getPlanName() + " supports a single sport only. Upgrade to Business Plan (₹1,499/month) for multi-sport venues.",
                        "VENUE_BUSINESS",
                        "MAX_SPORTS"
                );
            }
        }

        // 2. Check MAX_FACILITIES_PER_SPORT (5 courts per sport vs unlimited)
        if (maxPerSport > 0) {
            for (String sport : normalizedRequested) {
                int currentForSport = existingBySport.entrySet().stream()
                        .filter(e -> e.getKey().equalsIgnoreCase(sport))
                        .mapToInt(Map.Entry::getValue)
                        .sum();
                if (currentForSport + 1 > maxPerSport) {
                    boolean isSingleSportPlan = maxSports == 1;
                    String recCode = isSingleSportPlan ? "VENUE_PRO" : "VENUE_ENTERPRISE";
                    String recName = isSingleSportPlan ? "Pro Plan (₹999/month)" : "Enterprise Plan (₹2,499/month)";
                    throw new SubscriptionEntitlementException(
                            "Your " + summary.getPlanName() + " allows up to " + maxPerSport + " courts for " + sport + ". Upgrade to " + recName + " for unlimited courts.",
                            recCode,
                            "MAX_FACILITIES_PER_SPORT"
                    );
                }
            }
        }
    }

    private VenueSubscriptionPlanDto resolveRecommendedPlanForFeature(String featureCode) {
        List<VenueSubscriptionPlanDto> plans = getAllVenuePlans();
        for (VenueSubscriptionPlanDto p : plans) {
            if (p.getFeatures() != null && Boolean.TRUE.equals(p.getFeatures().get(featureCode))) {
                return p;
            }
        }
        return plans.isEmpty() ? null : plans.get(plans.size() - 1);
    }

    private VenueSubscriptionPlanDto resolveRecommendedPlanForLimit(String limitCode, int neededValue) {
        List<VenueSubscriptionPlanDto> plans = getAllVenuePlans();
        for (VenueSubscriptionPlanDto p : plans) {
            if (p.getLimits() != null) {
                int val = p.getLimits().getOrDefault(limitCode, 0);
                if (val < 0 || val >= neededValue) {
                    return p;
                }
            }
        }
        return plans.isEmpty() ? null : plans.get(plans.size() - 1);
    }

    @Transactional
    public Map<String, Object> createSubscriptionPlan(SaveSubscriptionPlanRequest request) {
        String module = request.getTargetModule() != null ? request.getTargetModule().toUpperCase().trim() : "VENUE";
        String rawName = request.getName() != null ? request.getName().trim() : "New Plan";

        String planCode = request.getPlanCode();
        if (planCode == null || planCode.trim().isEmpty()) {
            String sanitized = rawName.toUpperCase().replaceAll("[^A-Z0-9]+", "_");
            planCode = module + "_" + sanitized;
            if (planRepository.findByPlanCode(planCode).isPresent()) {
                planCode = planCode + "_" + (System.currentTimeMillis() % 10000);
            }
        } else {
            planCode = planCode.trim().toUpperCase();
        }

        int displayOrder = request.getDisplayOrder() != null ? request.getDisplayOrder() : 0;
        SubscriptionPlan plan = new SubscriptionPlan(
                planCode,
                rawName,
                request.getDescription(),
                module,
                displayOrder
        );
        plan.setIsActive(request.getIsActive() != null ? request.getIsActive() : 1);
        plan = planRepository.save(plan);

        BigDecimal commission = request.getMarketplaceCommissionRate() != null
                ? request.getMarketplaceCommissionRate()
                : BigDecimal.ZERO;

        SubscriptionPlanVersion version = new SubscriptionPlanVersion(plan.getPlanId(), 1, commission, true);
        version = versionRepository.save(version);

        // Prices
        if (request.getMonthlyPrice() != null) {
            priceRepository.save(new SubscriptionPlanPrice(version.getVersionId(), "MONTHLY", request.getMonthlyPrice(), "INR"));
        }
        if (request.getYearlyPrice() != null) {
            priceRepository.save(new SubscriptionPlanPrice(version.getVersionId(), "YEARLY", request.getYearlyPrice(), "INR"));
        }
        if (request.getPackagePrice() != null) {
            priceRepository.save(new SubscriptionPlanPrice(version.getVersionId(), "PACKAGE", request.getPackagePrice(), "INR"));
        }

        // Limits
        if (request.getLimits() != null) {
            for (Map.Entry<String, Integer> entry : request.getLimits().entrySet()) {
                if (entry.getKey() != null && entry.getValue() != null) {
                    limitRepository.save(new SubscriptionPlanLimit(version.getVersionId(), entry.getKey(), entry.getValue()));
                }
            }
        }

        // Features
        if (request.getFeatures() != null) {
            for (Map.Entry<String, Boolean> entry : request.getFeatures().entrySet()) {
                if (entry.getKey() != null && entry.getValue() != null) {
                    featureRepository.save(new SubscriptionPlanFeature(version.getVersionId(), entry.getKey(), entry.getValue()));
                }
            }
        }

        Map<String, Object> result = new HashMap<>();
        result.put("planId", plan.getPlanId());
        result.put("planUuid", plan.getPlanUuid());
        result.put("planCode", plan.getPlanCode());
        result.put("name", plan.getName());
        result.put("targetModule", plan.getTargetModule());
        return result;
    }

    @Transactional
    public Map<String, Object> updateSubscriptionPlan(SaveSubscriptionPlanRequest request) {
        SubscriptionPlan plan = null;
        if (request.getPlanUuid() != null) {
            plan = planRepository.findByPlanUuid(request.getPlanUuid()).orElse(null);
        }
        if (plan == null && request.getPlanCode() != null) {
            plan = planRepository.findByPlanCode(request.getPlanCode()).orElse(null);
        }
        if (plan == null && request.getPlanId() != null) {
            plan = planRepository.findById(request.getPlanId()).orElse(null);
        }
        if (plan == null) {
            throw new ResourceNotFoundException("Subscription plan not found to update.");
        }

        if (request.getName() != null && !request.getName().trim().isEmpty()) {
            plan.setName(request.getName().trim());
        }
        if (request.getDescription() != null) {
            plan.setDescription(request.getDescription().trim());
        }
        if (request.getDisplayOrder() != null) {
            plan.setDisplayOrder(request.getDisplayOrder());
        }
        if (request.getIsActive() != null) {
            plan.setIsActive(request.getIsActive());
        }
        if (request.getTargetModule() != null && !request.getTargetModule().trim().isEmpty()) {
            plan.setTargetModule(request.getTargetModule().toUpperCase().trim());
        }
        plan = planRepository.save(plan);

        // Get latest version or create
        final Long currentPlanId = plan.getPlanId();
        SubscriptionPlanVersion version = versionRepository
                .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(currentPlanId)
                .orElseGet(() -> versionRepository.save(new SubscriptionPlanVersion(currentPlanId, 1, BigDecimal.ZERO, true)));

        if (request.getMarketplaceCommissionRate() != null) {
            version.setMarketplaceCommissionRate(request.getMarketplaceCommissionRate());
            version = versionRepository.save(version);
        }

        // Prices: Update or Insert
        if (request.getMonthlyPrice() != null) {
            Optional<SubscriptionPlanPrice> opt = priceRepository.findByVersionIdAndBillingCycle(version.getVersionId(), "MONTHLY");
            if (opt.isPresent()) {
                SubscriptionPlanPrice p = opt.get();
                p.setAmount(request.getMonthlyPrice());
                priceRepository.save(p);
            } else {
                priceRepository.save(new SubscriptionPlanPrice(version.getVersionId(), "MONTHLY", request.getMonthlyPrice(), "INR"));
            }
        }
        if (request.getYearlyPrice() != null) {
            Optional<SubscriptionPlanPrice> opt = priceRepository.findByVersionIdAndBillingCycle(version.getVersionId(), "YEARLY");
            if (opt.isPresent()) {
                SubscriptionPlanPrice p = opt.get();
                p.setAmount(request.getYearlyPrice());
                priceRepository.save(p);
            } else {
                priceRepository.save(new SubscriptionPlanPrice(version.getVersionId(), "YEARLY", request.getYearlyPrice(), "INR"));
            }
        }
        if (request.getPackagePrice() != null) {
            Optional<SubscriptionPlanPrice> opt = priceRepository.findByVersionIdAndBillingCycle(version.getVersionId(), "PACKAGE");
            if (opt.isPresent()) {
                SubscriptionPlanPrice p = opt.get();
                p.setAmount(request.getPackagePrice());
                priceRepository.save(p);
            } else {
                priceRepository.save(new SubscriptionPlanPrice(version.getVersionId(), "PACKAGE", request.getPackagePrice(), "INR"));
            }
        }

        // Limits: Update or Insert
        if (request.getLimits() != null) {
            for (Map.Entry<String, Integer> entry : request.getLimits().entrySet()) {
                if (entry.getKey() != null && entry.getValue() != null) {
                    Optional<SubscriptionPlanLimit> optLim = limitRepository.findByVersionIdAndLimitCode(version.getVersionId(), entry.getKey());
                    if (optLim.isPresent()) {
                        SubscriptionPlanLimit l = optLim.get();
                        l.setLimitValue(entry.getValue());
                        limitRepository.save(l);
                    } else {
                        limitRepository.save(new SubscriptionPlanLimit(version.getVersionId(), entry.getKey(), entry.getValue()));
                    }
                }
            }
        }

        // Features: Update or Insert
        if (request.getFeatures() != null) {
            for (Map.Entry<String, Boolean> entry : request.getFeatures().entrySet()) {
                if (entry.getKey() != null && entry.getValue() != null) {
                    Optional<SubscriptionPlanFeature> optFeat = featureRepository.findByVersionIdAndFeatureCode(version.getVersionId(), entry.getKey());
                    if (optFeat.isPresent()) {
                        SubscriptionPlanFeature f = optFeat.get();
                        f.setIsEnabled(entry.getValue());
                        featureRepository.save(f);
                    } else {
                        featureRepository.save(new SubscriptionPlanFeature(version.getVersionId(), entry.getKey(), entry.getValue()));
                    }
                }
            }
        }

        Map<String, Object> result = new HashMap<>();
        result.put("planId", plan.getPlanId());
        result.put("planUuid", plan.getPlanUuid());
        result.put("planCode", plan.getPlanCode());
        result.put("name", plan.getName());
        result.put("targetModule", plan.getTargetModule());
        return result;
    }

    @Transactional
    public Map<String, Object> togglePlanStatus(UUID planUuid) {
        SubscriptionPlan plan = planRepository.findByPlanUuid(planUuid)
                .orElseThrow(() -> new ResourceNotFoundException("Plan not found with UUID: " + planUuid));

        int newStatus = (plan.getIsActive() != null && plan.getIsActive() == 1) ? 0 : 1;
        plan.setIsActive(newStatus);
        plan = planRepository.save(plan);

        Map<String, Object> result = new HashMap<>();
        result.put("planUuid", plan.getPlanUuid());
        result.put("planCode", plan.getPlanCode());
        result.put("isActive", plan.getIsActive());
        return result;
    }
}

