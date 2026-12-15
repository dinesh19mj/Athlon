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
        if (planRepository.findByPlanCode("ACADEMY_STARTER").isPresent()) {
            return;
        }

        log.info("Seeding Default Academy Organization Subscription Plans...");

        // 1. FREE PLAN
        createAcademyPlanHierarchy(
                "ACADEMY_FREE",
                "Grassroots Free",
                "Grassroots coaching for individual trainers with up to 15 students and 1 batch",
                0,
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                Map.of(
                        "MAX_STUDENTS", 15,
                        "MAX_COACHES", 1,
                        "MAX_CENTRES", 1,
                        "MAX_BATCHES", 1
                ),
                Set.of(
                        "ACADEMY_BASIC_ROSTER",
                        "ACADEMY_ATTENDANCE",
                        "ACADEMY_FEE_TRACKING"
                )
        );

        // 2. STARTER PLAN
        createAcademyPlanHierarchy(
                "ACADEMY_STARTER",
                "Academy Starter",
                "Single-campus academy with up to 60 students, 3 coaches, unlimited batches and fee reminders",
                1,
                BigDecimal.valueOf(999),
                BigDecimal.valueOf(9999),
                Map.of(
                        "MAX_STUDENTS", 60,
                        "MAX_COACHES", 3,
                        "MAX_CENTRES", 1,
                        "MAX_BATCHES", 999999
                ),
                Set.of(
                        "ACADEMY_BASIC_ROSTER",
                        "ACADEMY_ATTENDANCE",
                        "ACADEMY_FEE_TRACKING",
                        "ACADEMY_DIGITAL_ID",
                        "ACADEMY_FEE_REMINDERS",
                        "ACADEMY_PARENT_NOTICES"
                )
        );

        // 3. PROFESSIONAL PLAN
        createAcademyPlanHierarchy(
                "ACADEMY_PRO",
                "Academy Professional",
                "Multi-campus coaching institute with up to 250 students, 10 coaches, skill evaluations, and internal matches",
                2,
                BigDecimal.valueOf(2499),
                BigDecimal.valueOf(24999),
                Map.of(
                        "MAX_STUDENTS", 250,
                        "MAX_COACHES", 10,
                        "MAX_CENTRES", 3,
                        "MAX_BATCHES", 999999
                ),
                Set.of(
                        "ACADEMY_BASIC_ROSTER",
                        "ACADEMY_ATTENDANCE",
                        "ACADEMY_FEE_TRACKING",
                        "ACADEMY_DIGITAL_ID",
                        "ACADEMY_FEE_REMINDERS",
                        "ACADEMY_PARENT_NOTICES",
                        "ACADEMY_SKILL_ASSESSMENT",
                        "ACADEMY_INTERNAL_MATCHES",
                        "ACADEMY_MULTI_CENTRE",
                        "ACADEMY_EQUIPMENT_INVENTORY"
                )
        );

        // 4. BUSINESS PLAN
        createAcademyPlanHierarchy(
                "ACADEMY_BUSINESS",
                "Elite High-Performance",
                "Large-scale sports school with up to 750 students, 30 coaches, 10 campuses, coach payroll, and parent app",
                3,
                BigDecimal.valueOf(4999),
                BigDecimal.valueOf(49999),
                Map.of(
                        "MAX_STUDENTS", 750,
                        "MAX_COACHES", 30,
                        "MAX_CENTRES", 10,
                        "MAX_BATCHES", 999999
                ),
                Set.of(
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
                )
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

            dto.setMaxStudents(limitMap.getOrDefault("MAX_STUDENTS", 15));
            dto.setMaxCoaches(limitMap.getOrDefault("MAX_COACHES", 1));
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

        // 1. Resolve Active Subscription
        Optional<OrganizationSubscription> subOpt = orgSubRepository.findByOrganizationIdAndStatus(orgId, "ACTIVE");

        SubscriptionPlan plan;
        SubscriptionPlanVersion version;
        Long subscriptionId = null;

        if (subOpt.isPresent()) {
            OrganizationSubscription sub = subOpt.get();
            subscriptionId = sub.getOrganizationSubscriptionId();
            dto.setSubscriptionStatus(sub.getStatus());
            dto.setBillingCycle(sub.getBillingCycle());
            dto.setStartDate(sub.getStartDate());
            dto.setEndDate(sub.getEndDate());
            if (sub.getEndDate() != null) {
                long remaining = ChronoUnit.DAYS.between(LocalDateTime.now(), sub.getEndDate());
                dto.setDaysRemaining(Math.max(0, remaining));
                dto.setIsExpired(remaining < 0);
            } else {
                dto.setIsExpired(false);
            }

            plan = planRepository.findById(sub.getPackageId())
                    .orElseGet(() -> planRepository.findByPlanCode("ACADEMY_FREE").orElse(null));

            version = sub.getVersionId() != null
                    ? versionRepository.findById(sub.getVersionId()).orElse(null)
                    : null;
            if (version == null && plan != null) {
                version = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId()).orElse(null);
            }
        } else {
            // Default Grassroots Free
            plan = planRepository.findByPlanCode("ACADEMY_FREE").orElse(null);
            version = plan != null ? versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId()).orElse(null) : null;
            dto.setSubscriptionStatus("FREE_TIER");
            dto.setBillingCycle("MONTHLY");
            dto.setIsExpired(false);
        }

        if (plan != null) {
            dto.setActivePlanCode(plan.getPlanCode());
            dto.setActivePlanName(plan.getName());
        }

        // 2. Base Quotas
        int baseStudents = 15;
        int baseCoaches = 1;
        int baseCentres = 1;
        int baseBatches = 1;
        Map<String, Integer> limitMap = new HashMap<>();

        if (version != null) {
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
            limitMap.put("MAX_STUDENTS", baseStudents);
            limitMap.put("MAX_COACHES", baseCoaches);
            limitMap.put("MAX_CENTRES", baseCentres);
            limitMap.put("MAX_BATCHES", baseBatches);
            dto.setLimits(limitMap);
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
                    addonStudents += (addon.getQuantity() * 50); // Each pack is +50 students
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

        int effectiveMaxStudents = baseStudents + addonStudents;
        int effectiveMaxCoaches = baseCoaches + addonCoaches;
        int effectiveMaxCentres = baseCentres + addonCentres;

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
        dto.setStudentsRemaining(Math.max(0L, effectiveMaxStudents - currentStudents));
        dto.setCurrentCoaches(currentCoaches);
        dto.setCoachesRemaining(Math.max(0L, effectiveMaxCoaches - currentCoaches));
        dto.setCurrentCentres(Math.max(1L, currentCentres));
        dto.setCentresRemaining(Math.max(0L, effectiveMaxCentres - Math.max(1L, currentCentres)));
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
        if (summary.getCurrentStudents() >= summary.getMaxStudents()) {
            throw new SubscriptionEntitlementException(
                    String.format("Student capacity reached (%d/%d enrolled) on %s. Please upgrade to a higher tier or add a +50 Trainees Pack.",
                            summary.getCurrentStudents(), summary.getMaxStudents(), summary.getActivePlanName()),
                    summary.getActivePlanCode(),
                    "MAX_STUDENTS"
            );
        }
    }

    @Transactional(readOnly = true)
    public void validateStudentCapacity(UUID orgUuid) {
        AcademyEntitlementSummaryDto summary = getAcademyEntitlements(orgUuid);
        if (summary.getCurrentStudents() >= summary.getMaxStudents()) {
            throw new SubscriptionEntitlementException(
                    String.format("Student capacity reached (%d/%d enrolled) on %s. Please upgrade to a higher tier or add a +50 Trainees Pack.",
                            summary.getCurrentStudents(), summary.getMaxStudents(), summary.getActivePlanName()),
                    summary.getActivePlanCode(),
                    "MAX_STUDENTS"
            );
        }
    }

    /**
     * Validates coach invitation / account creation under active tier.
     */
    @Transactional(readOnly = true)
    public void validateCoachCapacity(Long orgId) {
        AcademyEntitlementSummaryDto summary = getAcademyEntitlements(orgId);
        if (summary.getCurrentCoaches() >= summary.getMaxCoaches()) {
            throw new SubscriptionEntitlementException(
                    String.format("Coach seat limit reached (%d/%d active coaches) on %s. Please upgrade your plan or add coach seats.",
                            summary.getCurrentCoaches(), summary.getMaxCoaches(), summary.getActivePlanName()),
                    summary.getActivePlanCode(),
                    "MAX_COACHES"
            );
        }
    }

    @Transactional(readOnly = true)
    public void validateCoachCapacity(UUID orgUuid) {
        AcademyEntitlementSummaryDto summary = getAcademyEntitlements(orgUuid);
        if (summary.getCurrentCoaches() >= summary.getMaxCoaches()) {
            throw new SubscriptionEntitlementException(
                    String.format("Coach seat limit reached (%d/%d active coaches) on %s. Please upgrade your plan or add coach seats.",
                            summary.getCurrentCoaches(), summary.getMaxCoaches(), summary.getActivePlanName()),
                    summary.getActivePlanCode(),
                    "MAX_COACHES"
            );
        }
    }

    /**
     * Validates centre / campus creation under active tier.
     */
    @Transactional(readOnly = true)
    public void validateCentreCapacity(Long orgId) {
        AcademyEntitlementSummaryDto summary = getAcademyEntitlements(orgId);
        if (summary.getCurrentCentres() >= summary.getMaxCentres()) {
            throw new SubscriptionEntitlementException(
                    String.format("Campus branch limit reached (%d/%d centres) on %s. Please upgrade to Academy Professional or Business tier.",
                            summary.getCurrentCentres(), summary.getMaxCentres(), summary.getActivePlanName()),
                    summary.getActivePlanCode(),
                    "MAX_CENTRES"
            );
        }
    }

    @Transactional(readOnly = true)
    public void validateCentreCapacity(UUID orgUuid) {
        AcademyEntitlementSummaryDto summary = getAcademyEntitlements(orgUuid);
        if (summary.getCurrentCentres() >= summary.getMaxCentres()) {
            throw new SubscriptionEntitlementException(
                    String.format("Campus branch limit reached (%d/%d centres) on %s. Please upgrade to Academy Professional or Business tier.",
                            summary.getCurrentCentres(), summary.getMaxCentres(), summary.getActivePlanName()),
                    summary.getActivePlanCode(),
                    "MAX_CENTRES"
            );
        }
    }

    /**
     * Validates batch creation under active tier.
     */
    @Transactional(readOnly = true)
    public void validateBatchCapacity(UUID orgUuid) {
        AcademyEntitlementSummaryDto summary = getAcademyEntitlements(orgUuid);
        int maxBatches = summary.getMaxBatches() != null ? summary.getMaxBatches() : 1;
        long currentBatches = summary.getCurrentBatches() != null ? summary.getCurrentBatches() : 0L;
        if (currentBatches >= maxBatches) {
            throw new SubscriptionEntitlementException(
                    String.format("Batch limit reached (%d/%d active batches) on %s. Please upgrade to Academy Starter for unlimited batches.",
                            currentBatches, maxBatches, summary.getActivePlanName()),
                    summary.getActivePlanCode(),
                    "MAX_BATCHES"
            );
        }
    }

    /**
     * Asserts that a specific Academy feature flag is enabled for the organization.
     */
    @Transactional(readOnly = true)
    public void assertFeature(UUID orgUuid, String featureCode) {
        AcademyEntitlementSummaryDto summary = getAcademyEntitlements(orgUuid);
        boolean enabled = summary.getFeatures() != null && Boolean.TRUE.equals(summary.getFeatures().get(featureCode));
        if (!enabled) {
            throw new SubscriptionEntitlementException(
                    String.format("Feature '%s' is not included in your current plan (%s). Please upgrade your Academy plan to unlock it.",
                            featureCode, summary.getActivePlanName()),
                    summary.getActivePlanCode(),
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

        boolean isFree = planPrice.compareTo(BigDecimal.ZERO) == 0 || plan.getPlanCode().toUpperCase().contains("FREE");

        if (!isFree) {
            // Paid upgrade: submit PENDING PlatformSubscriptionRequest for Admin verification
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

        // Free plan: directly activate immediately
        orgSubRepository.findByOrganizationIdAndStatus(org.getOrganizationId(), "ACTIVE")
                .ifPresent(oldSub -> {
                    oldSub.setStatus("SUPERSEDED");
                    orgSubRepository.save(oldSub);
                });

        LocalDateTime startDate = LocalDateTime.now();
        LocalDateTime endDate = startDate.plusYears(10);

        OrganizationSubscription newSub = new OrganizationSubscription();
        newSub.setOrganizationId(org.getOrganizationId());
        newSub.setPackageId(plan.getPlanId());
        newSub.setVersionId(version.getVersionId());
        newSub.setBillingCycle(cycle);
        newSub.setStatus("ACTIVE");
        newSub.setStartDate(startDate);
        newSub.setEndDate(endDate);
        newSub.setPaymentReference("FREE_PLAN_INIT");

        orgSubRepository.save(newSub);

        log.info("Organization {} subscribed to Academy Plan {} ({})", org.getOrganizationId(), plan.getPlanCode(), request.getBillingCycle());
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
