package com.athlon.identityservice.admin.service;

import com.athlon.identityservice.admin.entity.PlatformSubscriptionRequest;
import com.athlon.identityservice.admin.repository.PlatformSubscriptionRequestRepository;
import com.athlon.identityservice.community.entity.CommunityDetails;
import com.athlon.identityservice.community.enums.CommunityPlanType;
import com.athlon.identityservice.community.repository.CommunityDetailsRepository;
import com.athlon.identityservice.exception.BadRequestException;
import com.athlon.identityservice.exception.ResourceNotFoundException;
import com.athlon.identityservice.oganizationsubscription.entity.OrganizationSubscription;
import com.athlon.identityservice.organization.entity.Organization;
import com.athlon.identityservice.organization.repository.OrganizationRepository;
import com.athlon.identityservice.subscription.repository.OrganizationSubscriptionAddonRepository;
import com.athlon.identityservice.organizationsubscription.repository.OrganizationSubscriptionRepository;
import com.athlon.identityservice.subscription.dto.request.TopupCreditRequest;
import com.athlon.identityservice.subscription.entity.OrganizationSubscriptionAddon;
import com.athlon.identityservice.subscription.entity.SubscriptionPlan;
import com.athlon.identityservice.subscription.entity.SubscriptionPlanVersion;
import com.athlon.identityservice.subscription.repository.SubscriptionPackageRepository;
import com.athlon.identityservice.subscription.repository.SubscriptionPlanRepository;
import com.athlon.identityservice.subscription.repository.SubscriptionPlanVersionRepository;
import com.athlon.identityservice.subscription.service.TournamentEntitlementService;
import com.athlon.identityservice.user.repository.UserProfileRepository;
import com.athlon.identityservice.user.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Lazy;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class AdminSubscriptionRequestService {

    private static final Logger log = LoggerFactory.getLogger(AdminSubscriptionRequestService.class);

    private final PlatformSubscriptionRequestRepository requestRepository;
    private final OrganizationRepository organizationRepository;
    private final SubscriptionPackageRepository packageRepository;
    private final OrganizationSubscriptionRepository subscriptionRepository;
    private final AdminAuditService adminAuditService;
    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionPlanVersionRepository versionRepository;
    private final TournamentEntitlementService tournamentEntitlementService;
    private final OrganizationSubscriptionAddonRepository addonRepository;
    private final CommunityDetailsRepository communityDetailsRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository userProfileRepository;
    private final ObjectMapper objectMapper;

    public AdminSubscriptionRequestService(PlatformSubscriptionRequestRepository requestRepository,
                                           OrganizationRepository organizationRepository,
                                           SubscriptionPackageRepository packageRepository,
                                           OrganizationSubscriptionRepository subscriptionRepository,
                                           AdminAuditService adminAuditService,
                                           SubscriptionPlanRepository planRepository,
                                           SubscriptionPlanVersionRepository versionRepository,
                                           @Lazy TournamentEntitlementService tournamentEntitlementService,
                                           OrganizationSubscriptionAddonRepository addonRepository,
                                           CommunityDetailsRepository communityDetailsRepository,
                                           UserRepository userRepository,
                                           UserProfileRepository userProfileRepository) {
        this.requestRepository = requestRepository;
        this.organizationRepository = organizationRepository;
        this.packageRepository = packageRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.adminAuditService = adminAuditService;
        this.planRepository = planRepository;
        this.versionRepository = versionRepository;
        this.tournamentEntitlementService = tournamentEntitlementService;
        this.addonRepository = addonRepository;
        this.communityDetailsRepository = communityDetailsRepository;
        this.userRepository = userRepository;
        this.userProfileRepository = userProfileRepository;
        this.objectMapper = new ObjectMapper();
    }

    @Transactional(readOnly = true)
    public Page<PlatformSubscriptionRequest> getRequests(String status, Pageable pageable) {
        Page<PlatformSubscriptionRequest> page;
        if (status != null && !status.trim().isEmpty() && !"ALL".equalsIgnoreCase(status)) {
            page = requestRepository.findByRequestStatusOrderByCreatedAtDesc(status.trim().toUpperCase(), pageable);
        } else {
            page = requestRepository.findAllByOrderByCreatedAtDesc(pageable);
        }
        page.forEach(this::enrichRequestTransientFields);
        return page;
    }

    public void enrichRequestTransientFields(PlatformSubscriptionRequest req) {
        if (req == null) return;
        boolean enrichedFromSnapshot = false;
        if (req.getPackageSnapshot() != null && !req.getPackageSnapshot().isBlank()) {
            try {
                JsonNode root = objectMapper.readTree(req.getPackageSnapshot());
                if (root.has("organizationName")) req.setOrganizationName(root.get("organizationName").asText());
                if (root.has("organizationType")) req.setOrganizationType(root.get("organizationType").asText());
                if (root.has("planCode")) req.setPlanCode(root.get("planCode").asText());
                if (root.has("planName")) req.setPlanName(root.get("planName").asText());
                if (root.has("requestType")) req.setRequestType(root.get("requestType").asText());
                enrichedFromSnapshot = true;
            } catch (Exception ignored) {}
        }

        if (!enrichedFromSnapshot || req.getOrganizationName() == null || req.getOrganizationName().isBlank()) {
            organizationRepository.findById(req.getOrganizationId()).ifPresent(org -> {
                req.setOrganizationName(org.getName());
                req.setOrganizationType(org.getType());
            });
        }
        if (!enrichedFromSnapshot || req.getPlanName() == null || req.getPlanName().isBlank()) {
            if (req.getPackageId() != null && req.getPackageId() > 0) {
                planRepository.findById(req.getPackageId()).ifPresent(plan -> {
                    req.setPlanCode(plan.getPlanCode());
                    req.setPlanName(plan.getName());
                });
            }
        }
        if (req.getRequestType() == null) {
            req.setRequestType("PLAN_SUBSCRIPTION");
        }

        // Enrich subscriber user details (name, email, phone, city)
        Long targetUserId = req.getUserId();
        UUID targetUserUuid = req.getUserUuid();
        if ((targetUserId == null || targetUserId <= 0) && req.getOrganizationId() != null) {
            Organization org = organizationRepository.findById(req.getOrganizationId()).orElse(null);
            if (org != null) {
                targetUserId = org.getUserId();
                targetUserUuid = org.getUserUuid();
            }
        }

        if (targetUserId != null && targetUserId > 0) {
            userRepository.findById(targetUserId).ifPresent(u -> req.setUserEmail(u.getEmail()));
            userProfileRepository.findByUserId(targetUserId).ifPresent(profile -> {
                String fullName = ((profile.getFirstName() != null ? profile.getFirstName().trim() : "")
                        + " " + (profile.getLastName() != null ? profile.getLastName().trim() : "")).trim();
                if (!fullName.isEmpty()) req.setUserName(fullName);
                if (profile.getPhone() != null && !profile.getPhone().isBlank()) req.setUserPhone(profile.getPhone());
                String loc = profile.getCity() != null && !profile.getCity().isBlank()
                        ? (profile.getState() != null && !profile.getState().isBlank()
                            ? profile.getCity() + ", " + profile.getState()
                            : profile.getCity())
                        : profile.getState();
                if (loc != null && !loc.isBlank()) req.setUserCity(loc);
            });
        } else if (targetUserUuid != null) {
            userProfileRepository.findByUserUuid(targetUserUuid).ifPresent(profile -> {
                String fullName = ((profile.getFirstName() != null ? profile.getFirstName().trim() : "")
                        + " " + (profile.getLastName() != null ? profile.getLastName().trim() : "")).trim();
                if (!fullName.isEmpty()) req.setUserName(fullName);
                if (profile.getPhone() != null && !profile.getPhone().isBlank()) req.setUserPhone(profile.getPhone());
            });
        }
    }

    @Transactional
    public PlatformSubscriptionRequest submitSubscriptionRequest(
            Long organizationId,
            UUID organizationUuid,
            Long userId,
            UUID userUuid,
            Long packageId,
            UUID packageUuid,
            String requestType,
            String planCode,
            String planName,
            String targetModule,
            String billingCycle,
            Integer billingPeriodMonths,
            BigDecimal amount,
            String paymentMethod,
            String paymentReference,
            String paymentProofUrl,
            String extraDetailsJson
    ) {
        // Resolve Organization details
        Organization org = null;
        if (organizationId != null && organizationId > 0) {
            org = organizationRepository.findById(organizationId).orElse(null);
        } else if (organizationUuid != null) {
            org = organizationRepository.findByOrganizationUuid(organizationUuid).orElse(null);
            if (org != null) organizationId = org.getOrganizationId();
        }

        if (org != null) {
            organizationUuid = org.getOrganizationUuid();
            if (userId == null || userId <= 0) userId = org.getUserId();
            if (userUuid == null) userUuid = org.getUserUuid();
        }

        // Reuse existing PENDING request if present for this org, to prevent duplicates
        PlatformSubscriptionRequest req = null;
        if (organizationId != null && organizationId > 0) {
            req = requestRepository.findFirstByOrganizationIdAndRequestStatusOrderByCreatedAtDesc(organizationId, "PENDING")
                    .orElse(null);
        } else if (organizationUuid != null) {
            req = requestRepository.findFirstByOrganizationUuidAndRequestStatusOrderByCreatedAtDesc(organizationUuid, "PENDING")
                    .orElse(null);
        }

        if (req == null) {
            req = new PlatformSubscriptionRequest();
            req.setRequestUuid(UUID.randomUUID());
            req.setRequestStatus("PENDING");
            req.setPaymentStatus("PENDING");
        }

        req.setOrganizationId(organizationId != null ? organizationId : 0L);
        req.setOrganizationUuid(organizationUuid != null ? organizationUuid : UUID.randomUUID());
        req.setUserId(userId != null ? userId : 0L);
        req.setUserUuid(userUuid != null ? userUuid : UUID.randomUUID());
        req.setPackageId(packageId != null ? packageId : 0L);
        req.setPackageUuid(packageUuid != null ? packageUuid : UUID.randomUUID());
        req.setBillingPeriodMonths(billingPeriodMonths != null && billingPeriodMonths > 0 ? billingPeriodMonths : 1);
        req.setAmount(amount != null ? amount : BigDecimal.ZERO);
        req.setCurrency("INR");
        req.setPaymentMethod(paymentMethod != null && !paymentMethod.isBlank() ? paymentMethod : "MANUAL_VERIFICATION");
        req.setPaymentReference(paymentReference != null ? paymentReference : "SUB_REQ_" + System.currentTimeMillis());
        req.setPaymentProofUrl(paymentProofUrl);

        // Build snapshot JSON
        String snapshotJson = buildSnapshotJson(
                requestType,
                org != null ? org.getName() : "Organization #" + organizationId,
                org != null ? org.getType() : targetModule,
                planCode,
                planName,
                targetModule,
                billingCycle,
                billingPeriodMonths,
                amount,
                extraDetailsJson
        );
        req.setPackageSnapshot(snapshotJson);

        req = requestRepository.save(req);
        enrichRequestTransientFields(req);
        return req;
    }

    private String buildSnapshotJson(
            String requestType,
            String orgName,
            String orgType,
            String planCode,
            String planName,
            String targetModule,
            String billingCycle,
            Integer billingPeriodMonths,
            BigDecimal amount,
            String extraDetailsJson
    ) {
        try {
            ObjectNode root = objectMapper.createObjectNode();
            root.put("requestType", requestType != null ? requestType : "PLAN_SUBSCRIPTION");
            root.put("organizationName", orgName != null ? orgName : "");
            root.put("organizationType", orgType != null ? orgType : "");
            root.put("planCode", planCode != null ? planCode : "");
            root.put("planName", planName != null ? planName : "");
            root.put("targetModule", targetModule != null ? targetModule : "");
            root.put("billingCycle", billingCycle != null ? billingCycle : "MONTHLY");
            root.put("billingPeriodMonths", billingPeriodMonths != null ? billingPeriodMonths : 1);
            root.put("amount", amount != null ? amount.doubleValue() : 0.0);
            if (extraDetailsJson != null && !extraDetailsJson.isBlank()) {
                try {
                    JsonNode extra = objectMapper.readTree(extraDetailsJson);
                    root.set("extraDetails", extra);
                } catch (Exception ignored) {
                    root.put("extraDetailsRaw", extraDetailsJson);
                }
            }
            return objectMapper.writeValueAsString(root);
        } catch (Exception e) {
            log.error("Failed to build snapshot JSON", e);
            return "{\"requestType\":\"" + requestType + "\",\"planCode\":\"" + planCode + "\"}";
        }
    }

    @Transactional
    public PlatformSubscriptionRequest approveRequest(UUID requestUuid,
                                                      Long adminUserId,
                                                      UUID adminUserUuid,
                                                      String adminEmail,
                                                      String requestIp) {
        PlatformSubscriptionRequest req = requestRepository.findByRequestUuid(requestUuid)
                .orElseThrow(() -> new ResourceNotFoundException("Subscription request not found: " + requestUuid));

        if (!"PENDING".equalsIgnoreCase(req.getRequestStatus()) && !"UNDER_REVIEW".equalsIgnoreCase(req.getRequestStatus())) {
            throw new BadRequestException("Request cannot be approved in status: " + req.getRequestStatus());
        }

        enrichRequestTransientFields(req);
        String requestType = req.getRequestType() != null ? req.getRequestType() : "PLAN_SUBSCRIPTION";

        Long activatedSubId = null;

        if ("TOURNAMENT_TOPUP".equalsIgnoreCase(requestType)) {
            // Case 1: Tournament Topup / Auction Credit Pack
            TopupCreditRequest topupReq = new TopupCreditRequest();
            topupReq.setOrganizationId(req.getOrganizationId());
            topupReq.setSourceType("ADMIN_APPROVED_PURCHASE");
            topupReq.setPaymentOrderId(req.getRequestId());
            topupReq.setNotes("Approved admin request #" + req.getRequestUuid() + " (" + req.getPlanName() + ")");

            int quantity = 1;
            String creditType = "TOURNAMENT_CREDIT";
            String targetTierCode = req.getPlanCode();
            int validityDays = 365;

            if (req.getPackageSnapshot() != null) {
                try {
                    JsonNode node = objectMapper.readTree(req.getPackageSnapshot());
                    if (node.has("extraDetails")) {
                        JsonNode extra = node.get("extraDetails");
                        if (extra.has("quantity")) quantity = extra.get("quantity").asInt(1);
                        if (extra.has("creditType")) creditType = extra.get("creditType").asText("TOURNAMENT_CREDIT");
                        if (extra.has("validityDays")) validityDays = extra.get("validityDays").asInt(365);
                    }
                } catch (Exception ignored) {}
            }

            topupReq.setQuantity(quantity);
            topupReq.setCreditType(creditType);
            topupReq.setTargetTierCode(targetTierCode);
            topupReq.setValidityDays(validityDays);

            tournamentEntitlementService.executeApprovedTopup(topupReq);

        } else if ("ACADEMY_ADDON".equalsIgnoreCase(requestType)) {
            // Case 2: Academy Addon Booster
            String addonType = "STUDENT_PACK";
            int quantity = 1;
            int durationMonths = req.getBillingPeriodMonths() != null ? req.getBillingPeriodMonths() : 1;

            if (req.getPackageSnapshot() != null) {
                try {
                    JsonNode node = objectMapper.readTree(req.getPackageSnapshot());
                    if (node.has("extraDetails")) {
                        JsonNode extra = node.get("extraDetails");
                        if (extra.has("addonType")) addonType = extra.get("addonType").asText("STUDENT_PACK");
                        if (extra.has("quantity")) quantity = extra.get("quantity").asInt(1);
                        if (extra.has("durationMonths")) durationMonths = extra.get("durationMonths").asInt(1);
                    }
                } catch (Exception ignored) {}
            }

            // Find or create active sub for org
            Long targetOrgId = req.getOrganizationId();
            Optional<OrganizationSubscription> activeSubOpt = subscriptionRepository.findByOrganizationIdAndStatus(targetOrgId, "ACTIVE");
            OrganizationSubscription activeSub;
            if (activeSubOpt.isPresent()) {
                activeSub = activeSubOpt.get();
            } else {
                SubscriptionPlan starter = planRepository.findByPlanCode("ACADEMY_STARTER")
                        .orElseThrow(() -> new ResourceNotFoundException("Plan not found: ACADEMY_STARTER"));
                SubscriptionPlanVersion starterVer = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(starter.getPlanId())
                        .orElseThrow(() -> new ResourceNotFoundException("No published version"));
                OrganizationSubscription s = new OrganizationSubscription(
                        targetOrgId,
                        starter.getPlanId(),
                        LocalDateTime.now(),
                        LocalDateTime.now().plusMonths(1),
                        "ACADEMY_AUTO_BOOTSTRAP"
                );
                s.setVersionId(starterVer.getVersionId());
                s.setBillingCycle("MONTHLY");
                s.setStatus("ACTIVE");
                activeSub = subscriptionRepository.save(s);
            }

            OrganizationSubscriptionAddon addon = new OrganizationSubscriptionAddon(
                    activeSub.getOrganizationSubscriptionId(),
                    addonType,
                    quantity,
                    req.getAmount(),
                    LocalDateTime.now().plusMonths(durationMonths)
            );
            addonRepository.save(addon);
            activatedSubId = activeSub.getOrganizationSubscriptionId();

        } else {
            // Case 3: Standard Plan Subscription (VENUE, TOURNAMENT, ACADEMY, CLUB, COACH, COMMUNITY)
            SubscriptionPlan plan = null;
            if (req.getPlanCode() != null && !req.getPlanCode().isBlank()) {
                plan = planRepository.findByPlanCode(req.getPlanCode()).orElse(null);
            }
            if (plan == null && req.getPackageId() != null && req.getPackageId() > 0) {
                plan = planRepository.findById(req.getPackageId()).orElse(null);
            }
            if (plan == null && req.getPackageUuid() != null) {
                plan = planRepository.findByPlanUuid(req.getPackageUuid()).orElse(null);
            }
            if (plan == null) {
                throw new ResourceNotFoundException("Cannot resolve subscription plan for request: " + requestUuid);
            }
            final SubscriptionPlan targetPlan = plan;

            SubscriptionPlanVersion version = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(targetPlan.getPlanId())
                    .orElseThrow(() -> new ResourceNotFoundException("No published version for plan: " + targetPlan.getName()));

            // Expire any existing active / trial subscription
            List<OrganizationSubscription> existingSubs = subscriptionRepository.findByOrganizationId(req.getOrganizationId());
            for (OrganizationSubscription s : existingSubs) {
                if ("ACTIVE".equalsIgnoreCase(s.getStatus()) || "TRIAL".equalsIgnoreCase(s.getStatus())) {
                    s.setStatus("SUPERSEDED");
                    subscriptionRepository.save(s);
                }
            }

            int months = req.getBillingPeriodMonths() != null && req.getBillingPeriodMonths() > 0 ? req.getBillingPeriodMonths() : 1;
            LocalDateTime startDate = LocalDateTime.now();
            LocalDateTime endDate = startDate.plusMonths(months);

            OrganizationSubscription subscription = new OrganizationSubscription(
                    req.getOrganizationId(),
                    targetPlan.getPlanId(),
                    startDate,
                    endDate,
                    req.getPaymentReference() != null ? req.getPaymentReference() : "MANUAL_VERIFIED_" + req.getRequestUuid().toString().substring(0, 8)
            );
            subscription.setVersionId(version.getVersionId());
            subscription.setBillingCycle(months >= 12 ? "YEARLY" : "MONTHLY");
            subscription.setStatus("ACTIVE");
            subscription = subscriptionRepository.save(subscription);
            activatedSubId = subscription.getOrganizationSubscriptionId();

            // Module-specific sync
            if ("TOURNAMENT".equalsIgnoreCase(targetPlan.getTargetModule()) || "ORGANIZER".equalsIgnoreCase(targetPlan.getTargetModule())) {
                tournamentEntitlementService.syncCreditAccountWithPlan(
                        req.getOrganizationId(),
                        targetPlan,
                        version,
                        subscription.getPaymentReference()
                );
            } else if ("COMMUNITY".equalsIgnoreCase(targetPlan.getTargetModule())) {
                Organization org = organizationRepository.findById(req.getOrganizationId()).orElse(null);
                if (org != null) {
                    CommunityDetails details = communityDetailsRepository.findByOrganizationUuid(org.getOrganizationUuid()).orElse(null);
                    if (details != null) {
                        boolean isPro = "COMMUNITY_PRO".equalsIgnoreCase(targetPlan.getPlanCode());
                        details.setPlanType(isPro ? CommunityPlanType.COMMUNITY_PRO : CommunityPlanType.COMMUNITY_FREE);
                        details.setMaxMembers(isPro ? 250 : 50);
                        communityDetailsRepository.save(details);
                    }
                }
            }
        }

        req.setRequestStatus("APPROVED");
        req.setPaymentStatus("VERIFIED");
        req.setReviewedByAdminId(adminUserId);
        req.setReviewedAt(LocalDateTime.now());
        if (activatedSubId != null) {
            req.setActivatedSubscriptionId(activatedSubId);
        }
        req = requestRepository.save(req);
        enrichRequestTransientFields(req);

        adminAuditService.record(
                adminUserId,
                adminUserUuid,
                adminEmail,
                "SUBSCRIPTION_REQUEST_APPROVED",
                "SUBSCRIPTION_REQUEST",
                req.getRequestUuid().toString(),
                "{\"status\":\"PENDING\"}",
                "{\"status\":\"APPROVED\",\"subscriptionId\":" + activatedSubId + "}",
                "Payment verified and " + req.getPlanName() + " activated",
                requestIp
        );

        return req;
    }

    @Transactional
    public PlatformSubscriptionRequest rejectRequest(UUID requestUuid,
                                                     String reason,
                                                     Long adminUserId,
                                                     UUID adminUserUuid,
                                                     String adminEmail,
                                                     String requestIp) {
        PlatformSubscriptionRequest req = requestRepository.findByRequestUuid(requestUuid)
                .orElseThrow(() -> new ResourceNotFoundException("Subscription request not found: " + requestUuid));

        if (!"PENDING".equalsIgnoreCase(req.getRequestStatus()) && !"UNDER_REVIEW".equalsIgnoreCase(req.getRequestStatus())) {
            throw new BadRequestException("Request cannot be rejected in status: " + req.getRequestStatus());
        }

        req.setRequestStatus("REJECTED");
        req.setRejectionReason(reason);
        req.setReviewedByAdminId(adminUserId);
        req.setReviewedAt(LocalDateTime.now());
        req = requestRepository.save(req);
        enrichRequestTransientFields(req);

        adminAuditService.record(
                adminUserId,
                adminUserUuid,
                adminEmail,
                "SUBSCRIPTION_REQUEST_REJECTED",
                "SUBSCRIPTION_REQUEST",
                req.getRequestUuid().toString(),
                "{\"status\":\"PENDING\"}",
                "{\"status\":\"REJECTED\"}",
                reason,
                requestIp
        );

        return req;
    }
}
