package com.athlon.identityservice.subscription.service;

import com.athlon.identityservice.exception.ResourceNotFoundException;
import com.athlon.identityservice.exception.SubscriptionEntitlementException;
import com.athlon.identityservice.oganizationsubscription.entity.OrganizationSubscription;
import com.athlon.identityservice.organization.entity.Organization;
import com.athlon.identityservice.organization.repository.AcademyBatchRepository;
import com.athlon.identityservice.organization.repository.AcademyCentreRepository;
import com.athlon.identityservice.organization.repository.AcademyStaffRepository;
import com.athlon.identityservice.organization.repository.AcademyStudentRepository;
import com.athlon.identityservice.organization.repository.OrganizationRepository;
import com.athlon.identityservice.organizationsubscription.repository.OrganizationSubscriptionRepository;
import com.athlon.identityservice.subscription.dto.AcademyEntitlementSummaryDto;
import com.athlon.identityservice.subscription.dto.AcademySubscriptionPlanDto;
import com.athlon.identityservice.subscription.dto.request.PurchaseAcademyAddonRequest;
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
public class AcademyEntitlementService {

    private static final Logger log = LoggerFactory.getLogger(AcademyEntitlementService.class);

    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionPlanVersionRepository versionRepository;
    private final SubscriptionPlanPriceRepository priceRepository;
    private final SubscriptionPlanLimitRepository limitRepository;
    private final SubscriptionPlanFeatureRepository featureRepository;
    private final OrganizationSubscriptionRepository orgSubRepository;
    private final OrganizationSubscriptionAddonRepository addonRepository;
    private final OrganizationRepository organizationRepository;

    private final AcademyStudentRepository studentRepository;
    private final AcademyStaffRepository staffRepository;
    private final AcademyCentreRepository centreRepository;
    private final AcademyBatchRepository batchRepository;
    private final PlatformSubscriptionRequestRepository requestRepository;
    private final AdminSubscriptionRequestService adminSubscriptionRequestService;

    public AcademyEntitlementService(
            SubscriptionPlanRepository planRepository,
            SubscriptionPlanVersionRepository versionRepository,
            SubscriptionPlanPriceRepository priceRepository,
            SubscriptionPlanLimitRepository limitRepository,
            SubscriptionPlanFeatureRepository featureRepository,
            OrganizationSubscriptionRepository orgSubRepository,
            OrganizationSubscriptionAddonRepository addonRepository,
            OrganizationRepository organizationRepository,
            AcademyStudentRepository studentRepository,
            AcademyStaffRepository staffRepository,
            AcademyCentreRepository centreRepository,
            AcademyBatchRepository batchRepository,
            PlatformSubscriptionRequestRepository requestRepository,
            @Lazy AdminSubscriptionRequestService adminSubscriptionRequestService
    ) {
        this.planRepository = planRepository;
        this.versionRepository = versionRepository;
        this.priceRepository = priceRepository;
        this.limitRepository = limitRepository;
        this.featureRepository = featureRepository;
        this.orgSubRepository = orgSubRepository;
        this.addonRepository = addonRepository;
        this.organizationRepository = organizationRepository;
        this.studentRepository = studentRepository;
        this.staffRepository = staffRepository;
        this.centreRepository = centreRepository;
        this.batchRepository = batchRepository;
        this.requestRepository = requestRepository;
        this.adminSubscriptionRequestService = adminSubscriptionRequestService;
    }

    @PostConstruct
    @Transactional
    public void init() {
        seedDefaultAcademyPlans();
    }

    @Transactional
    public void seedDefaultAcademyPlans() {
        boolean hasFreePlan = planRepository.findByPlanCode("ACADEMY_FREE").isPresent();
        List<SubscriptionPlan> existingPlans = planRepository.findByTargetModuleOrderByDisplayOrderAsc("ACADEMY");

        boolean alreadyRestructured = false;
        if (!hasFreePlan && existingPlans.size() == 4) {
            Optional<SubscriptionPlan> starterOpt = planRepository.findByPlanCode("ACADEMY_STARTER");
            Optional<SubscriptionPlan> enterpriseOpt = planRepository.findByPlanCode("ACADEMY_ENTERPRISE");
            if (starterOpt.isPresent() && enterpriseOpt.isPresent()) {
                Optional<SubscriptionPlanVersion> starterVer = versionRepository
                        .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(starterOpt.get().getPlanId());
                Optional<SubscriptionPlanVersion> entVer = versionRepository
                        .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(enterpriseOpt.get().getPlanId());
                if (starterVer.isPresent() && entVer.isPresent()) {
                    boolean starterPriceMatches = priceRepository
                            .findByVersionIdAndBillingCycle(starterVer.get().getVersionId(), "MONTHLY")
                            .map(p -> p.getAmount() != null && p.getAmount().compareTo(BigDecimal.valueOf(499)) == 0)
                            .orElse(false);
                    boolean starterStudentsMatches = limitRepository
                            .findByVersionIdAndLimitCode(starterVer.get().getVersionId(), "MAX_STUDENTS")
                            .map(l -> l.getLimitValue() != null && l.getLimitValue() == 50)
                            .orElse(false);
                    boolean hasMaxSports = limitRepository
                            .findByVersionIdAndLimitCode(starterVer.get().getVersionId(), "MAX_SPORTS")
                            .isPresent();
                    alreadyRestructured = starterPriceMatches && starterStudentsMatches && hasMaxSports;
                }
            }
        }

        if (alreadyRestructured) {
            return;
        }

        // Remove all legacy ACADEMY plans and their child rows before seeding the 4 new paid plans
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

        log.info("Seeding Restructured 4-Tier Academy Subscription Plans (Starter ₹499, Pro ₹999, Business ₹1499, Enterprise ₹2499)...");

        Set<String> allModules = Set.of(
                "ACADEMY_BASIC_ROSTER",
                "ACADEMY_ATTENDANCE",
                "ACADEMY_FEE_TRACKING",
                "ACADEMY_DIGITAL_ID",
                "ACADEMY_FEE_REMINDERS",
                "ACADEMY_PARENT_NOTICES",
                "ACADEMY_SKILL_ASSESSMENT",
                "ACADEMY_INTERNAL_MATCHES",
                "ACADEMY_MULTI_CENTRE",
                "ACADEMY_EQUIPMENT_INVENTORY",
                "ACADEMY_COACH_PAYROLL",
                "ACADEMY_PARENT_PORTAL",
                "ACADEMY_CUSTOM_BRANDING"
        );

        // 1. STARTER PLAN — Single sport, max 50 students, 1 centre, all modules, ₹499/mo (₹4,999/yr)
        Map<String, Integer> starterLimits = new LinkedHashMap<>();
        starterLimits.put("MAX_SPORTS", 1);
        starterLimits.put("MAX_STUDENTS", 50);
        starterLimits.put("MAX_CENTRES", 1);
        starterLimits.put("MAX_COACHES", -1);
        starterLimits.put("MAX_BATCHES", -1);
        createAcademyPlanHierarchy(
                "ACADEMY_STARTER",
                "Starter Plan",
                "Single sport academy with up to 50 students, 1 centre, and full access to all modules",
                1,
                BigDecimal.valueOf(499),
                BigDecimal.valueOf(4999),
                starterLimits,
                allModules
        );

        // 2. PRO PLAN — Single sport, max 150 students, 2 centres, all modules, ₹999/mo (₹9,999/yr)
        Map<String, Integer> proLimits = new LinkedHashMap<>();
        proLimits.put("MAX_SPORTS", 1);
        proLimits.put("MAX_STUDENTS", 150);
        proLimits.put("MAX_CENTRES", 2);
        proLimits.put("MAX_COACHES", -1);
        proLimits.put("MAX_BATCHES", -1);
        createAcademyPlanHierarchy(
                "ACADEMY_PRO",
                "Pro Plan",
                "Single sport academy with up to 150 students, 2 centres, and full access to all modules",
                2,
                BigDecimal.valueOf(999),
                BigDecimal.valueOf(9999),
                proLimits,
                allModules
        );

        // 3. BUSINESS PLAN — Single sport, max 250 students, max 5 centres, all modules, ₹1,499/mo (₹14,999/yr)
        Map<String, Integer> businessLimits = new LinkedHashMap<>();
        businessLimits.put("MAX_SPORTS", 1);
        businessLimits.put("MAX_STUDENTS", 250);
        businessLimits.put("MAX_CENTRES", 5);
        businessLimits.put("MAX_COACHES", -1);
        businessLimits.put("MAX_BATCHES", -1);
        createAcademyPlanHierarchy(
                "ACADEMY_BUSINESS",
                "Business Plan",
                "Single sport academy with up to 250 students, up to 5 centres, and full access to all modules",
                3,
                BigDecimal.valueOf(1499),
                BigDecimal.valueOf(14999),
                businessLimits,
                allModules
        );

        // 4. ENTERPRISE PLAN — Single sport, unlimited students, unlimited centres, all modules, ₹2,499/mo (₹24,999/yr)
        Map<String, Integer> enterpriseLimits = new LinkedHashMap<>();
        enterpriseLimits.put("MAX_SPORTS", 1);
        enterpriseLimits.put("MAX_STUDENTS", -1);
        enterpriseLimits.put("MAX_CENTRES", -1);
        enterpriseLimits.put("MAX_COACHES", -1);
        enterpriseLimits.put("MAX_BATCHES", -1);
        createAcademyPlanHierarchy(
                "ACADEMY_ENTERPRISE",
                "Enterprise Plan",
                "Single sport academy with unlimited students, unlimited centres, and full access to all modules",
                4,
                BigDecimal.valueOf(2499),
                BigDecimal.valueOf(24999),
                enterpriseLimits,
                allModules
        );

        log.info("Academy Organization Plans seeded successfully.");
    }

    private void createAcademyPlanHierarchy(
            String planCode,
            String name,
            String description,
            int displayOrder,
            BigDecimal monthlyPrice,
            BigDecimal yearlyPrice,
            Map<String, Integer> limits,
            Set<String> features
    ) {
        SubscriptionPlan plan = new SubscriptionPlan();
        plan.setPlanCode(planCode);
        plan.setName(name);
        plan.setDescription(description);
        plan.setTargetModule("ACADEMY");
        plan.setDisplayOrder(displayOrder);
        plan.setIsActive(1);
        plan = planRepository.save(plan);

        SubscriptionPlanVersion version = new SubscriptionPlanVersion();
        version.setPlanId(plan.getPlanId());
        version.setVersionNumber(1);
        version.setIsPublished(true);
        version.setMarketplaceCommissionRate(BigDecimal.ZERO);
        version = versionRepository.save(version);

        // Monthly Price
        SubscriptionPlanPrice mPrice = new SubscriptionPlanPrice(version.getVersionId(), "MONTHLY", monthlyPrice, "INR");
        priceRepository.save(mPrice);

        // Yearly Price
        SubscriptionPlanPrice yPrice = new SubscriptionPlanPrice(version.getVersionId(), "YEARLY", yearlyPrice, "INR");
        priceRepository.save(yPrice);

        // Limits
        for (Map.Entry<String, Integer> entry : limits.entrySet()) {
            SubscriptionPlanLimit limit = new SubscriptionPlanLimit(version.getVersionId(), entry.getKey(), entry.getValue());
            limitRepository.save(limit);
        }

        // Features
        for (String featCode : features) {
            SubscriptionPlanFeature feat = new SubscriptionPlanFeature(version.getVersionId(), featCode, true);
            featureRepository.save(feat);
        }
    }

    @Transactional(readOnly = true)
    public List<AcademySubscriptionPlanDto> getAllAcademyPlans() {
        List<SubscriptionPlan> plans = planRepository.findByTargetModuleOrderByDisplayOrderAsc("ACADEMY");
        return plans.stream()
                .filter(p -> p.getIsActive() != null && p.getIsActive() == 1)
                .map(this::mapToAcademyPlanDto)
                .collect(Collectors.toList());
    }

    private AcademySubscriptionPlanDto mapToAcademyPlanDto(SubscriptionPlan plan) {
        AcademySubscriptionPlanDto dto = new AcademySubscriptionPlanDto();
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

            dto.setMaxStudents(limitMap.getOrDefault("MAX_STUDENTS", 50));
            dto.setMaxCoaches(limitMap.getOrDefault("MAX_COACHES", -1));
            dto.setMaxCentres(limitMap.getOrDefault("MAX_CENTRES", 1));

            List<SubscriptionPlanFeature> features = featureRepository.findByVersionId(version.getVersionId());
            Map<String, Boolean> featMap = new HashMap<>();
            features.forEach(f -> featMap.put(f.getFeatureCode(), f.getIsEnabled() != null && f.getIsEnabled()));
            dto.setFeatures(featMap);
        }

        return dto;
    }

    @Transactional(readOnly = true)
    public AcademyEntitlementSummaryDto getAcademyEntitlements(UUID orgUuid) {
        Organization org = organizationRepository.findByOrganizationUuid(orgUuid)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found: " + orgUuid));
        return getAcademyEntitlements(org.getOrganizationId());
    }

    @Transactional(readOnly = true)
    public AcademyEntitlementSummaryDto getAcademyEntitlements(Long orgId) {
        Organization org = organizationRepository.findById(orgId)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found: " + orgId));

        AcademyEntitlementSummaryDto dto = new AcademyEntitlementSummaryDto();
        dto.setOrganizationId(org.getOrganizationId());
        dto.setOrganizationUuid(org.getOrganizationUuid().toString());
        dto.setOrganizationName(org.getName());

        // 1. Resolve Active Paid Subscription (No Free / No Trial Plan)
        Optional<OrganizationSubscription> subOpt = orgSubRepository.findByOrganizationIdAndStatus(orgId, "ACTIVE");

        SubscriptionPlan plan = null;
        SubscriptionPlanVersion version = null;
        Long subscriptionId = null;
        boolean hasValidActiveSub = false;

        if (subOpt.isPresent()) {
            OrganizationSubscription sub = subOpt.get();
            boolean isFreeOrExpired = "FREE_PLAN_INIT".equals(sub.getPaymentReference())
                    || (sub.getEndDate() != null && sub.getEndDate().isBefore(LocalDateTime.now()));

            if (!isFreeOrExpired) {
                plan = sub.getPackageId() != null ? planRepository.findById(sub.getPackageId()).orElse(null) : null;
                version = sub.getVersionId() != null ? versionRepository.findById(sub.getVersionId()).orElse(null) : null;
                if (version == null && plan != null) {
                    version = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId()).orElse(null);
                }
            }

            if (plan != null && version != null && !isFreeOrExpired) {
                hasValidActiveSub = true;
                subscriptionId = sub.getOrganizationSubscriptionId();
                dto.setSubscriptionStatus("ACTIVE");
                dto.setBillingCycle(sub.getBillingCycle() != null ? sub.getBillingCycle() : "MONTHLY");
                dto.setStartDate(sub.getStartDate());
                dto.setEndDate(sub.getEndDate());
                if (sub.getEndDate() != null) {
                    long remaining = ChronoUnit.DAYS.between(LocalDateTime.now(), sub.getEndDate());
                    dto.setDaysRemaining(Math.max(0, remaining));
                    dto.setIsExpired(remaining < 0);
                } else {
                    dto.setDaysRemaining(30L);
                    dto.setIsExpired(false);
                }
            } else {
                dto.setSubscriptionStatus("EXPIRED");
                dto.setBillingCycle("MONTHLY");
                dto.setDaysRemaining(0L);
                dto.setIsExpired(true);
            }
        } else {
            dto.setSubscriptionStatus("INACTIVE");
            dto.setBillingCycle("MONTHLY");
            dto.setDaysRemaining(0L);
            dto.setIsExpired(true);
        }

        // 2. Base Quotas & Features
        int baseStudents = 0;
        int baseCoaches = 0;
        int baseCentres = 0;
        int baseBatches = 0;
        Map<String, Integer> limitMap = new HashMap<>();

        if (hasValidActiveSub && plan != null && version != null) {
            dto.setActivePlanCode(plan.getPlanCode());
            dto.setActivePlanName(plan.getName());

            List<SubscriptionPlanLimit> limits = limitRepository.findByVersionId(version.getVersionId());
            for (SubscriptionPlanLimit lim : limits) {
                limitMap.put(lim.getLimitCode(), lim.getLimitValue());
                if ("MAX_STUDENTS".equalsIgnoreCase(lim.getLimitCode())) baseStudents = lim.getLimitValue();
                if ("MAX_COACHES".equalsIgnoreCase(lim.getLimitCode())) baseCoaches = lim.getLimitValue();
                if ("MAX_CENTRES".equalsIgnoreCase(lim.getLimitCode())) baseCentres = lim.getLimitValue();
                if ("MAX_BATCHES".equalsIgnoreCase(lim.getLimitCode())) baseBatches = lim.getLimitValue();
            }
            dto.setLimits(limitMap);

            List<SubscriptionPlanFeature> features = featureRepository.findByVersionId(version.getVersionId());
            Map<String, Boolean> featMap = new HashMap<>();
            features.forEach(f -> featMap.put(f.getFeatureCode(), f.getIsEnabled() != null && f.getIsEnabled()));
            dto.setFeatures(featMap);
        } else {
            dto.setActivePlanCode("NONE");
            dto.setActivePlanName("No Active Plan");
            limitMap.put("MAX_SPORTS", 0);
            limitMap.put("MAX_STUDENTS", 0);
            limitMap.put("MAX_COACHES", 0);
            limitMap.put("MAX_CENTRES", 0);
            limitMap.put("MAX_BATCHES", 0);
            dto.setLimits(limitMap);
            dto.setFeatures(new HashMap<>());
        }

        // 3. Add-on Allowances
        int addonStudents = 0;
        int addonCoaches = 0;
        int addonCentres = 0;
        List<AcademyEntitlementSummaryDto.AddonSummaryDto> addonDtos = new ArrayList<>();

        if (subscriptionId != null) {
            List<OrganizationSubscriptionAddon> addons = addonRepository.findBySubscriptionIdAndStatus(subscriptionId, "ACTIVE");
            for (OrganizationSubscriptionAddon addon : addons) {
                AcademyEntitlementSummaryDto.AddonSummaryDto aDto = new AcademyEntitlementSummaryDto.AddonSummaryDto();
                aDto.setAddonId(addon.getAddonId());
                aDto.setAddonType(addon.getAddonType());
                aDto.setQuantity(addon.getQuantity());
                aDto.setEndDate(addon.getEndDate());
                aDto.setStatus(addon.getStatus());
                addonDtos.add(aDto);

                if ("STUDENT_PACK".equalsIgnoreCase(addon.getAddonType())) {
                    addonStudents += (addon.getQuantity() * 50);
                } else if ("COACH".equalsIgnoreCase(addon.getAddonType())) {
                    addonCoaches += addon.getQuantity();
                } else if ("CAMPUS".equalsIgnoreCase(addon.getAddonType()) || "CENTRE".equalsIgnoreCase(addon.getAddonType())) {
                    addonCentres += addon.getQuantity();
                }
            }
        }

        dto.setAddonStudents(addonStudents);
        dto.setAddonCoaches(addonCoaches);
        dto.setAddonCentres(addonCentres);
        dto.setActiveAddons(addonDtos);

        int effectiveMaxStudents = baseStudents < 0 ? -1 : baseStudents + addonStudents;
        int effectiveMaxCoaches = baseCoaches < 0 ? -1 : baseCoaches + addonCoaches;
        int effectiveMaxCentres = baseCentres < 0 ? -1 : baseCentres + addonCentres;

        dto.setMaxStudents(effectiveMaxStudents);
        dto.setMaxCoaches(effectiveMaxCoaches);
        dto.setMaxCentres(effectiveMaxCentres);
        dto.setMaxBatches(baseBatches);

        // 4. Current Usages
        long currentStudents = studentRepository.countByOrganizationUuid(org.getOrganizationUuid());
        long currentCoaches = staffRepository.countByOrganizationUuidAndIsActive(org.getOrganizationUuid(), 1);
        long currentCentres = centreRepository.countByOrganizationUuid(org.getOrganizationUuid());
        long currentBatches = batchRepository.findByOrganizationUuidOrderByCreatedAtDesc(org.getOrganizationUuid()).size();

        dto.setCurrentStudents(currentStudents);
        dto.setStudentsRemaining(effectiveMaxStudents < 0 ? -1L : Math.max(0L, effectiveMaxStudents - currentStudents));
        dto.setCurrentCoaches(currentCoaches);
        dto.setCoachesRemaining(effectiveMaxCoaches < 0 ? -1L : Math.max(0L, effectiveMaxCoaches - currentCoaches));
        dto.setCurrentCentres(Math.max(1L, currentCentres));
        dto.setCentresRemaining(effectiveMaxCentres < 0 ? -1L : Math.max(0L, effectiveMaxCentres - Math.max(1L, currentCentres)));
        dto.setCurrentBatches(currentBatches);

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

    /**
     * Validates whether a new student admission can be accepted under active tier.
     */
    @Transactional(readOnly = true)
    public void validateStudentCapacity(Long orgId) {
        AcademyEntitlementSummaryDto summary = getAcademyEntitlements(orgId);
        if (Boolean.TRUE.equals(summary.getIsExpired()) || "NONE".equalsIgnoreCase(summary.getActivePlanCode())) {
            throw new SubscriptionEntitlementException(
                    "An active Academy subscription is required to admit students. Subscribe to Starter Plan (₹499/month) to get started.",
                    "ACADEMY_STARTER",
                    "MAX_STUDENTS"
            );
        }
        if (summary.getMaxStudents() != null && summary.getMaxStudents() > 0 && summary.getCurrentStudents() >= summary.getMaxStudents()) {
            String rec = summary.getMaxStudents() <= 50 ? "ACADEMY_PRO" : summary.getMaxStudents() <= 150 ? "ACADEMY_BUSINESS" : "ACADEMY_ENTERPRISE";
            throw new SubscriptionEntitlementException(
                    String.format("Student capacity reached (%d/%d enrolled) on %s. Please upgrade your Academy plan.",
                            summary.getCurrentStudents(), summary.getMaxStudents(), summary.getActivePlanName()),
                    rec,
                    "MAX_STUDENTS"
            );
        }
    }

    @Transactional(readOnly = true)
    public void validateStudentCapacity(UUID orgUuid) {
        AcademyEntitlementSummaryDto summary = getAcademyEntitlements(orgUuid);
        validateStudentCapacity(summary.getOrganizationId());
    }

    @Transactional(readOnly = true)
    public void validateCoachCapacity(Long orgId) {
        AcademyEntitlementSummaryDto summary = getAcademyEntitlements(orgId);
        if (Boolean.TRUE.equals(summary.getIsExpired()) || "NONE".equalsIgnoreCase(summary.getActivePlanCode())) {
            throw new SubscriptionEntitlementException(
                    "An active Academy subscription is required to add coaches. Subscribe to Starter Plan (₹499/month) to get started.",
                    "ACADEMY_STARTER",
                    "MAX_COACHES"
            );
        }
        if (summary.getMaxCoaches() != null && summary.getMaxCoaches() > 0 && summary.getCurrentCoaches() >= summary.getMaxCoaches()) {
            throw new SubscriptionEntitlementException(
                    String.format("Coach seat limit reached (%d/%d active coaches) on %s.",
                            summary.getCurrentCoaches(), summary.getMaxCoaches(), summary.getActivePlanName()),
                    "ACADEMY_PRO",
                    "MAX_COACHES"
            );
        }
    }

    @Transactional(readOnly = true)
    public void validateCoachCapacity(UUID orgUuid) {
        AcademyEntitlementSummaryDto summary = getAcademyEntitlements(orgUuid);
        validateCoachCapacity(summary.getOrganizationId());
    }

    @Transactional(readOnly = true)
    public void validateCentreCapacity(Long orgId) {
        AcademyEntitlementSummaryDto summary = getAcademyEntitlements(orgId);
        if (Boolean.TRUE.equals(summary.getIsExpired()) || "NONE".equalsIgnoreCase(summary.getActivePlanCode())) {
            throw new SubscriptionEntitlementException(
                    "An active Academy subscription is required to add centres. Subscribe to Starter Plan (₹499/month) to get started.",
                    "ACADEMY_STARTER",
                    "MAX_CENTRES"
            );
        }
        if (summary.getMaxCentres() != null && summary.getMaxCentres() > 0 && summary.getCurrentCentres() >= summary.getMaxCentres()) {
            String rec = summary.getMaxCentres() <= 1 ? "ACADEMY_PRO" : summary.getMaxCentres() <= 2 ? "ACADEMY_BUSINESS" : "ACADEMY_ENTERPRISE";
            throw new SubscriptionEntitlementException(
                    String.format("Centre limit reached (%d/%d centres) on %s. Please upgrade your Academy plan for more centres.",
                            summary.getCurrentCentres(), summary.getMaxCentres(), summary.getActivePlanName()),
                    rec,
                    "MAX_CENTRES"
            );
        }
    }

    @Transactional(readOnly = true)
    public void validateCentreCapacity(UUID orgUuid) {
        AcademyEntitlementSummaryDto summary = getAcademyEntitlements(orgUuid);
        validateCentreCapacity(summary.getOrganizationId());
    }

    @Transactional(readOnly = true)
    public void validateBatchCapacity(UUID orgUuid) {
        AcademyEntitlementSummaryDto summary = getAcademyEntitlements(orgUuid);
        if (Boolean.TRUE.equals(summary.getIsExpired()) || "NONE".equalsIgnoreCase(summary.getActivePlanCode())) {
            throw new SubscriptionEntitlementException(
                    "An active Academy subscription is required to create batches. Subscribe to Starter Plan (₹499/month) to get started.",
                    "ACADEMY_STARTER",
                    "MAX_BATCHES"
            );
        }
        int maxBatches = summary.getMaxBatches() != null ? summary.getMaxBatches() : -1;
        long currentBatches = summary.getCurrentBatches() != null ? summary.getCurrentBatches() : 0L;
        if (maxBatches > 0 && currentBatches >= maxBatches) {
            throw new SubscriptionEntitlementException(
                    String.format("Batch limit reached (%d/%d active batches) on %s.",
                            currentBatches, maxBatches, summary.getActivePlanName()),
                    "ACADEMY_PRO",
                    "MAX_BATCHES"
            );
        }
    }

    @Transactional(readOnly = true)
    public void assertFeature(UUID orgUuid, String featureCode) {
        AcademyEntitlementSummaryDto summary = getAcademyEntitlements(orgUuid);
        if (Boolean.TRUE.equals(summary.getIsExpired()) || "NONE".equalsIgnoreCase(summary.getActivePlanCode())) {
            throw new SubscriptionEntitlementException(
                    "An active Academy subscription is required to access this module. Subscribe to Starter Plan (₹499/month) to unlock all modules.",
                    "ACADEMY_STARTER",
                    featureCode
            );
        }
        boolean enabled = summary.getFeatures() != null && Boolean.TRUE.equals(summary.getFeatures().get(featureCode));
        if (!enabled) {
            throw new SubscriptionEntitlementException(
                    String.format("Feature '%s' is not included in your current plan (%s). Please upgrade your Academy plan to unlock it.",
                            featureCode, summary.getActivePlanName()),
                    "ACADEMY_STARTER",
                    featureCode
            );
        }
    }

    private Organization resolveOrganization(Long orgId, String orgUuid) {
        if (orgId != null) {
            return organizationRepository.findById(orgId)
                    .orElseThrow(() -> new ResourceNotFoundException("Organization not found: " + orgId));
        }
        if (orgUuid != null && !orgUuid.isBlank()) {
            return organizationRepository.findByOrganizationUuid(UUID.fromString(orgUuid.trim()))
                    .orElseThrow(() -> new ResourceNotFoundException("Organization not found: " + orgUuid));
        }
        throw new IllegalArgumentException("Organization ID or UUID must be provided.");
    }

    /**
     * Subscribes or upgrades an organization to an Academy subscription tier.
     * Paid plans require Admin confirmation before activation.
     * Free grassroots plans activate immediately.
     */
    @Transactional
    public AcademyEntitlementSummaryDto subscribeAcademyPlan(com.athlon.identityservice.subscription.dto.request.SubscribeAcademyPlanRequest request) {
        Organization org = resolveOrganization(request.getOrganizationId(), request.getOrganizationUuid());

        SubscriptionPlan plan = planRepository.findByPlanCode(request.getPlanCode())
                .orElseThrow(() -> new ResourceNotFoundException("Plan not found: " + request.getPlanCode()));

        SubscriptionPlanVersion version = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId())
                .orElseThrow(() -> new ResourceNotFoundException("No published version for plan: " + plan.getPlanCode()));

        String cycle = request.getBillingCycle() != null ? request.getBillingCycle().toUpperCase() : "MONTHLY";
        int months = "YEARLY".equalsIgnoreCase(cycle) ? 12 : 1;

        List<SubscriptionPlanPrice> prices = priceRepository.findByVersionId(version.getVersionId());
        BigDecimal planPrice = BigDecimal.ZERO;
        for (SubscriptionPlanPrice p : prices) {
            if (cycle.equalsIgnoreCase(p.getBillingCycle()) && p.getAmount() != null) {
                planPrice = p.getAmount();
                break;
            }
        }

        // All Academy plans are paid plans → submit PENDING PlatformSubscriptionRequest for Admin verification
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
                "ACADEMY",
                cycle,
                months,
                planPrice,
                "MANUAL_VERIFICATION",
                "ACADEMY_SUB_" + System.currentTimeMillis(),
                null,
                null
        );
        return getAcademyEntitlements(org.getOrganizationId());
    }

    /**
     * Purchases an add-on booster pack (e.g., +50 Students, +1 Campus, +1 Coach).
     * Routes paid add-ons to PENDING request for Admin verification.
     */
    @Transactional
    public AcademyEntitlementSummaryDto purchaseAddon(PurchaseAcademyAddonRequest request) {
        Organization org = resolveOrganization(request.getOrganizationId(), request.getOrganizationUuid());

        BigDecimal unitPrice = BigDecimal.valueOf(499);
        if ("COACH".equalsIgnoreCase(request.getAddonType())) unitPrice = BigDecimal.valueOf(299);
        if ("CAMPUS".equalsIgnoreCase(request.getAddonType()) || "CENTRE".equalsIgnoreCase(request.getAddonType())) unitPrice = BigDecimal.valueOf(799);

        int quantity = request.getQuantity() != null && request.getQuantity() > 0 ? request.getQuantity() : 1;
        BigDecimal totalAmount = unitPrice.multiply(BigDecimal.valueOf(quantity));
        int durationMonths = request.getDurationMonths() != null && request.getDurationMonths() > 0 ? request.getDurationMonths() : 1;

        String extraDetailsJson = String.format(
                "{\"addonType\":\"%s\",\"quantity\":%d,\"durationMonths\":%d}",
                request.getAddonType(),
                quantity,
                durationMonths
        );

        adminSubscriptionRequestService.submitSubscriptionRequest(
                org.getOrganizationId(),
                org.getOrganizationUuid(),
                org.getUserId(),
                org.getUserUuid(),
                null,
                null,
                "ACADEMY_ADDON",
                "ADDON_" + request.getAddonType().toUpperCase(),
                "Academy Add-on: " + request.getAddonType() + " (x" + quantity + ")",
                "ACADEMY",
                "MONTHLY",
                durationMonths,
                totalAmount,
                "MANUAL_VERIFICATION",
                "ADDON_REQ_" + System.currentTimeMillis(),
                null,
                extraDetailsJson
        );

        log.info("Academy Add-on {} (qty: {}) requested for org {}. Pending Admin approval.", request.getAddonType(), quantity, org.getOrganizationId());
        return getAcademyEntitlements(org.getOrganizationId());
    }
}
