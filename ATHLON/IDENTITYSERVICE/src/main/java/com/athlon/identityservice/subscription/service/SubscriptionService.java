package com.athlon.identityservice.subscription.service;

import com.athlon.identityservice.dto.request.SubscribeOrganizationRequest;
import com.athlon.identityservice.dto.response.OrganizationSubscriptionResponse;
import com.athlon.identityservice.subscription.dto.response.SubscriptionPackageResponse;
import com.athlon.identityservice.organization.entity.Organization;
import com.athlon.identityservice.exception.ResourceNotFoundException;
import com.athlon.identityservice.oganizationsubscription.entity.OrganizationSubscription;
import com.athlon.identityservice.organization.repository.OrganizationRepository;
import com.athlon.identityservice.organizationsubscription.repository.OrganizationSubscriptionRepository;
import com.athlon.identityservice.subscription.entity.SubscriptionPlan;
import com.athlon.identityservice.subscription.entity.SubscriptionPlanVersion;
import com.athlon.identityservice.subscription.repository.SubscriptionPlanRepository;
import com.athlon.identityservice.subscription.repository.SubscriptionPlanVersionRepository;
import com.athlon.identityservice.admin.entity.PlatformSubscriptionRequest;
import com.athlon.identityservice.admin.repository.PlatformSubscriptionRequestRepository;
import com.athlon.identityservice.admin.service.AdminSubscriptionRequestService;
import com.athlon.identityservice.subscription.entity.SubscriptionPlanPrice;
import com.athlon.identityservice.subscription.repository.SubscriptionPlanPriceRepository;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class SubscriptionService {

    private final OrganizationSubscriptionRepository organizationSubscriptionRepository;
    private final OrganizationRepository organizationRepository;
    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionPlanVersionRepository versionRepository;
    private final SubscriptionPlanPriceRepository priceRepository;
    private final TournamentEntitlementService tournamentEntitlementService;
    private final AdminSubscriptionRequestService adminSubscriptionRequestService;
    private final PlatformSubscriptionRequestRepository subscriptionRequestRepository;

    public SubscriptionService(
            OrganizationSubscriptionRepository organizationSubscriptionRepository,
            OrganizationRepository organizationRepository,
            SubscriptionPlanRepository planRepository,
            SubscriptionPlanVersionRepository versionRepository,
            SubscriptionPlanPriceRepository priceRepository,
            TournamentEntitlementService tournamentEntitlementService,
            @Lazy AdminSubscriptionRequestService adminSubscriptionRequestService,
            PlatformSubscriptionRequestRepository subscriptionRequestRepository) {
        this.organizationSubscriptionRepository = organizationSubscriptionRepository;
        this.organizationRepository = organizationRepository;
        this.planRepository = planRepository;
        this.versionRepository = versionRepository;
        this.priceRepository = priceRepository;
        this.tournamentEntitlementService = tournamentEntitlementService;
        this.adminSubscriptionRequestService = adminSubscriptionRequestService;
        this.subscriptionRequestRepository = subscriptionRequestRepository;
    }

    @Transactional
    public OrganizationSubscriptionResponse subscribeOrganization(SubscribeOrganizationRequest request) {
        Organization organization = organizationRepository.findByOrganizationUuid(request.getOrganizationUuid())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Organization not found with UUID: " + request.getOrganizationUuid()));

        String orgType = organization.getType() != null ? organization.getType().toUpperCase() : "";
        String targetModule = "VENUE";
        if ("ORGANIZER".equals(orgType) || "TOURNAMENT".equals(orgType)) {
            targetModule = "TOURNAMENT";
        } else if ("ACADEMY".equals(orgType)) {
            targetModule = "ACADEMY";
        } else if ("CLUB".equals(orgType)) {
            targetModule = "CLUB";
        } else if ("COACH".equals(orgType)) {
            targetModule = "COACH";
        } else if ("COMMUNITY".equals(orgType)) {
            targetModule = "COMMUNITY";
        }

        // Resolve SubscriptionPlan dynamically from subscription_plans table
        SubscriptionPlan resolvedPlan = null;
        if (request.getPackageUuid() != null && !request.getPackageUuid().trim().isEmpty()) {
            String pkgStr = request.getPackageUuid().trim();

            // 1. Try parsing as UUID
            try {
                UUID uuid = UUID.fromString(pkgStr);
                resolvedPlan = planRepository.findByPlanUuid(uuid).orElse(null);
            } catch (IllegalArgumentException ignored) {
                // Not a UUID string
            }

            // 2. Try exact planCode
            if (resolvedPlan == null) {
                resolvedPlan = planRepository.findByPlanCode(pkgStr).orElse(null);
            }

            // 3. Try matching planCode case-insensitively or normalized within targetModule
            if (resolvedPlan == null) {
                List<SubscriptionPlan> modulePlans = planRepository
                        .findByTargetModuleOrderByDisplayOrderAsc(targetModule);
                for (SubscriptionPlan p : modulePlans) {
                    if (p.getPlanCode() != null) {
                        String code = p.getPlanCode().toUpperCase();
                        String search = pkgStr.toUpperCase();
                        if (code.equals(search)
                                || (search.contains("PRO") && (code.contains("PRO") || code.contains("PROFESSIONAL")))
                                || (search.contains("STARTER") && code.contains("STARTER"))
                                || (search.contains("BUSINESS")
                                        && (code.contains("BUSINESS") || code.contains("ENTERPRISE")))
                                || (search.contains("FREE") && (code.contains("FREE") || code.contains("TRIAL")))) {
                            resolvedPlan = p;
                            break;
                        }
                    }
                }
            }

            // 4. Try matching planId numeric
            if (resolvedPlan == null) {
                try {
                    Long planId = Long.parseLong(pkgStr);
                    resolvedPlan = planRepository.findById(planId).orElse(null);
                } catch (NumberFormatException ignored) {
                }
            }
        }

        if (resolvedPlan == null) {
            // Dynamic fallback: lowest display order or free plan for module
            List<SubscriptionPlan> defaultPlans = planRepository.findByTargetModuleOrderByDisplayOrderAsc(targetModule);
            if (!defaultPlans.isEmpty()) {
                resolvedPlan = defaultPlans.get(0);
            } else {
                resolvedPlan = planRepository.findAll().stream().findFirst()
                        .orElseThrow(() -> new ResourceNotFoundException("No subscription plan found in database"));
            }
        }

        final SubscriptionPlan plan = resolvedPlan;
        SubscriptionPlanVersion version = versionRepository
                .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId())
                .orElseThrow(() -> new IllegalStateException("No published version found for plan: " + plan.getName()));

        String requestedCycle = (request.getBillingCycle() != null
                && "YEARLY".equalsIgnoreCase(request.getBillingCycle().trim()))
                        ? "YEARLY"
                        : "MONTHLY";
        int billingMonths = "YEARLY".equals(requestedCycle) ? 12 : 1;

        boolean isFree = plan.getPlanCode() != null && plan.getPlanCode().toUpperCase().contains("FREE");
        java.math.BigDecimal planPrice = java.math.BigDecimal.ZERO;
        List<SubscriptionPlanPrice> prices = priceRepository.findByVersionId(version.getVersionId());
        for (SubscriptionPlanPrice p : prices) {
            if (p.getAmount() != null && p.getAmount().compareTo(java.math.BigDecimal.ZERO) > 0) {
                if (requestedCycle.equalsIgnoreCase(p.getBillingCycle())) {
                    planPrice = p.getAmount();
                    break;
                } else if (planPrice.compareTo(java.math.BigDecimal.ZERO) == 0) {
                    planPrice = p.getAmount();
                }
            }
        }
        if (planPrice.compareTo(java.math.BigDecimal.ZERO) == 0
                && (plan.getPlanCode() == null || !plan.getPlanCode().toUpperCase().contains("PRO"))) {
            isFree = true;
        } else if (plan.getPlanCode() != null && (plan.getPlanCode().toUpperCase().contains("PRO")
                || plan.getPlanCode().toUpperCase().contains("STARTER")
                || plan.getPlanCode().toUpperCase().contains("BUSINESS")
                || plan.getPlanCode().toUpperCase().contains("ENTERPRISE")
                || plan.getPlanCode().toUpperCase().contains("AUCTION"))) {
            isFree = false;
        }

        if (!isFree) {
            // Paid plan selection: route through PENDING PlatformSubscriptionRequest for
            // Admin verification
            PlatformSubscriptionRequest pendingReq = adminSubscriptionRequestService.submitSubscriptionRequest(
                    organization.getOrganizationId(),
                    organization.getOrganizationUuid(),
                    organization.getUserId(),
                    organization.getUserUuid(),
                    plan.getPlanId(),
                    plan.getPlanUuid(),
                    "PLAN_SUBSCRIPTION",
                    plan.getPlanCode(),
                    plan.getName(),
                    plan.getTargetModule(),
                    requestedCycle,
                    billingMonths,
                    planPrice,
                    "MANUAL_VERIFICATION",
                    request.getPaymentReference() != null ? request.getPaymentReference()
                            : "SUB_REQ_" + System.currentTimeMillis(),
                    null,
                    null);

            OrganizationSubscriptionResponse response = new OrganizationSubscriptionResponse();
            response.setUuid(pendingReq.getRequestUuid());
            response.setOrganizationId(organization.getOrganizationId());
            response.setStatus("PENDING_APPROVAL");
            response.setPaymentReference(pendingReq.getPaymentReference());

            SubscriptionPackageResponse pkgResp = new SubscriptionPackageResponse();
            pkgResp.setUuid(plan.getPlanUuid());
            pkgResp.setName(plan.getName());
            pkgResp.setDescription(plan.getDescription());
            response.setSubscriptionPackage(pkgResp);

            return response;
        }

        // Expire previous active subscriptions in organization_subscriptions
        List<OrganizationSubscription> existingSubs = organizationSubscriptionRepository
                .findByOrganizationId(organization.getOrganizationId());
        for (OrganizationSubscription s : existingSubs) {
            if ("ACTIVE".equalsIgnoreCase(s.getStatus())) {
                s.setStatus("EXPIRED");
                organizationSubscriptionRepository.save(s);
            }
        }

        LocalDateTime startDate = LocalDateTime.now();
        LocalDateTime endDate = startDate.plusYears(10);

        OrganizationSubscription subscription = new OrganizationSubscription(
                organization.getOrganizationId(),
                plan.getPlanId(),
                startDate,
                endDate,
                request.getPaymentReference() != null ? request.getPaymentReference() : "FREE_PLAN_SUBSCRIPTION");
        subscription.setVersionId(version.getVersionId());
        subscription.setBillingCycle("MONTHLY");
        subscription.setStatus("ACTIVE");

        subscription = organizationSubscriptionRepository.save(subscription);

        if ("TOURNAMENT".equalsIgnoreCase(plan.getTargetModule())
                || "ORGANIZER".equalsIgnoreCase(plan.getTargetModule())
                || "ORGANIZER".equalsIgnoreCase(organization.getType())
                || "TOURNAMENT".equalsIgnoreCase(organization.getType())) {
            tournamentEntitlementService.syncCreditAccountWithPlan(
                    organization.getOrganizationId(),
                    plan,
                    version,
                    subscription.getPaymentReference());
        }

        OrganizationSubscriptionResponse response = new OrganizationSubscriptionResponse();
        response.setUuid(subscription.getOrganizationSubscriptionUuid());
        response.setOrganizationId(subscription.getOrganizationId());
        response.setStartDate(subscription.getStartDate());
        response.setEndDate(subscription.getEndDate());
        response.setStatus(subscription.getStatus());
        response.setPaymentReference(subscription.getPaymentReference());

        SubscriptionPackageResponse pkgResp = new SubscriptionPackageResponse();
        pkgResp.setUuid(plan.getPlanUuid());
        pkgResp.setName(plan.getName());
        pkgResp.setDescription(plan.getDescription());
        response.setSubscriptionPackage(pkgResp);

        return response;
    }

    @Transactional
    public OrganizationSubscriptionResponse getActiveSubscription(UUID organizationUuid) {
        Organization organization = organizationRepository.findByOrganizationUuid(organizationUuid)
                .orElseThrow(
                        () -> new ResourceNotFoundException("Organization not found with UUID: " + organizationUuid));

        OrganizationSubscription subscription = organizationSubscriptionRepository
                .findByOrganizationIdAndStatus(organization.getOrganizationId(), "ACTIVE")
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No active subscription found for Organization UUID: " + organizationUuid));

        if (subscription.getEndDate() != null && subscription.getEndDate().isBefore(java.time.LocalDateTime.now())) {
            subscription.setStatus("EXPIRED");
            organizationSubscriptionRepository.save(subscription);
            throw new ResourceNotFoundException(
                    "Active subscription has expired for Organization UUID: " + organizationUuid);
        }

        SubscriptionPlan plan = planRepository.findById(subscription.getPackageId()).orElse(null);

        OrganizationSubscriptionResponse response = new OrganizationSubscriptionResponse();
        response.setUuid(subscription.getOrganizationSubscriptionUuid());
        response.setOrganizationId(subscription.getOrganizationId());
        response.setStartDate(subscription.getStartDate());
        response.setEndDate(subscription.getEndDate());
        response.setStatus(subscription.getStatus());
        response.setPaymentReference(subscription.getPaymentReference());

        if (plan != null) {
            SubscriptionPackageResponse pkgResp = new SubscriptionPackageResponse();
            pkgResp.setUuid(plan.getPlanUuid());
            pkgResp.setName(plan.getName());
            pkgResp.setDescription(plan.getDescription());

            SubscriptionPlanVersion version = null;
            if (subscription.getVersionId() != null) {
                version = versionRepository.findById(subscription.getVersionId()).orElse(null);
            }
            if (version == null) {
                version = versionRepository
                        .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId()).orElse(null);
            }

            java.math.BigDecimal planPrice = null;
            String cycle = subscription.getBillingCycle() != null ? subscription.getBillingCycle() : "MONTHLY";
            if (version != null) {
                List<SubscriptionPlanPrice> prices = priceRepository.findByVersionId(version.getVersionId());
                for (SubscriptionPlanPrice p : prices) {
                    if (cycle.equalsIgnoreCase(p.getBillingCycle()) && p.getAmount() != null) {
                        planPrice = p.getAmount();
                        break;
                    } else if (planPrice == null && p.getAmount() != null) {
                        planPrice = p.getAmount();
                    }
                }
            }

            // Fallback for standard plans if database price is missing or zero for paid
            // plan
            if (planPrice == null || (planPrice.compareTo(java.math.BigDecimal.ZERO) == 0 && plan.getPlanCode() != null
                    && !plan.getPlanCode().toUpperCase().contains("FREE"))) {
                planPrice = resolveStandardPlanPrice(plan.getPlanCode(), cycle);
            }

            pkgResp.setPrice(planPrice != null ? planPrice : java.math.BigDecimal.ZERO);
            pkgResp.setDurationMonths("YEARLY".equalsIgnoreCase(cycle) ? 12 : 1);
            response.setSubscriptionPackage(pkgResp);
        }

        return response;
    }

    private java.math.BigDecimal resolveStandardPlanPrice(String planCode, String cycle) {
        if (planCode == null)
            return java.math.BigDecimal.ZERO;
        String code = planCode.toUpperCase();
        boolean isYearly = "YEARLY".equalsIgnoreCase(cycle);

        if (code.contains("FREE") || code.contains("TRIAL") || code.contains("GRASSROOTS")) {
            return java.math.BigDecimal.ZERO;
        }

        // Venue plans
        if (code.contains("VENUE")) {
            if (code.contains("PRO") || code.contains("PROFESSIONAL"))
                return isYearly ? java.math.BigDecimal.valueOf(9999) : java.math.BigDecimal.valueOf(999);
            if (code.contains("STARTER"))
                return isYearly ? java.math.BigDecimal.valueOf(4999) : java.math.BigDecimal.valueOf(499);
            if (code.contains("BUSINESS"))
                return isYearly ? java.math.BigDecimal.valueOf(24999) : java.math.BigDecimal.valueOf(2499);
            if (code.contains("ENTERPRISE"))
                return isYearly ? java.math.BigDecimal.valueOf(49999) : java.math.BigDecimal.valueOf(4999);
        }

        // Tournament / Organizer plans
        if (code.contains("TOURNAMENT") || code.contains("ORGANIZER")) {
            if (code.contains("PRO") || code.contains("PROFESSIONAL"))
                return java.math.BigDecimal.valueOf(1999);
            if (code.contains("STARTER"))
                return java.math.BigDecimal.valueOf(499);
            if (code.contains("BUSINESS") || code.contains("ENTERPRISE"))
                return java.math.BigDecimal.valueOf(4999);
        }

        // Academy plans
        if (code.contains("ACADEMY")) {
            if (code.contains("PRO"))
                return isYearly ? java.math.BigDecimal.valueOf(14990) : java.math.BigDecimal.valueOf(1499);
            if (code.contains("STARTER"))
                return isYearly ? java.math.BigDecimal.valueOf(4990) : java.math.BigDecimal.valueOf(499);
            if (code.contains("BUSINESS"))
                return isYearly ? java.math.BigDecimal.valueOf(29990) : java.math.BigDecimal.valueOf(2999);
        }

        // Club plans
        if (code.contains("CLUB")) {
            return isYearly ? java.math.BigDecimal.valueOf(2490) : java.math.BigDecimal.valueOf(249);
        }

        // Coach plans
        if (code.contains("COACH")) {
            return isYearly ? java.math.BigDecimal.valueOf(2990) : java.math.BigDecimal.valueOf(299);
        }

        // Community plans
        if (code.contains("COMMUNITY")) {
            return isYearly ? java.math.BigDecimal.valueOf(1990) : java.math.BigDecimal.valueOf(199);
        }

        // Generic PRO fallback
        if (code.contains("PRO") || code.contains("PROFESSIONAL")) {
            return isYearly ? java.math.BigDecimal.valueOf(9999) : java.math.BigDecimal.valueOf(999);
        }
        if (code.contains("STARTER")) {
            return isYearly ? java.math.BigDecimal.valueOf(4999) : java.math.BigDecimal.valueOf(499);
        }

        return java.math.BigDecimal.ZERO;
    }

    @Transactional(readOnly = true)
    public List<PlatformSubscriptionRequest> getRequestsByUserUuid(UUID userUuid) {
        if (userUuid == null) {
            return java.util.Collections.emptyList();
        }
        List<PlatformSubscriptionRequest> requests = subscriptionRequestRepository
                .findByUserUuidOrderByCreatedAtDesc(userUuid);
        requests.forEach(adminSubscriptionRequestService::enrichRequestTransientFields);
        return requests;
    }

    @Transactional(readOnly = true)
    public List<PlatformSubscriptionRequest> getRequestsByOrganizationUuid(UUID orgUuid) {
        if (orgUuid == null) {
            return java.util.Collections.emptyList();
        }
        List<PlatformSubscriptionRequest> requests = subscriptionRequestRepository
                .findByOrganizationUuidOrderByCreatedAtDesc(orgUuid);
        requests.forEach(adminSubscriptionRequestService::enrichRequestTransientFields);
        return requests;
    }
}
