package com.athlon.identityservice.subscription.service;

import com.athlon.identityservice.exception.ResourceNotFoundException;
import com.athlon.identityservice.exception.SubscriptionEntitlementException;
import com.athlon.identityservice.oganizationsubscription.entity.OrganizationSubscription;
import com.athlon.identityservice.organization.entity.Organization;
import com.athlon.identityservice.organization.repository.OrganizationRepository;
import com.athlon.identityservice.organizationsubscription.repository.OrganizationSubscriptionRepository;
import com.athlon.identityservice.subscription.dto.OrganizerCreditWalletDto;
import com.athlon.identityservice.subscription.dto.TournamentSubscriptionPlanDto;
import com.athlon.identityservice.subscription.dto.request.ConsumeAuctionCreditRequest;
import com.athlon.identityservice.subscription.dto.request.ConsumeTournamentCreditRequest;
import com.athlon.identityservice.subscription.dto.request.RefundTournamentCreditRequest;
import com.athlon.identityservice.subscription.dto.request.TopupCreditRequest;
import com.athlon.identityservice.subscription.dto.response.TournamentCreditTransactionDto;
import com.athlon.identityservice.subscription.entity.*;
import com.athlon.identityservice.subscription.repository.*;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import com.athlon.identityservice.admin.repository.PlatformSubscriptionRequestRepository;
import com.athlon.identityservice.admin.service.AdminSubscriptionRequestService;
import org.springframework.context.annotation.Lazy;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class TournamentEntitlementService {

    private static final Logger log = LoggerFactory.getLogger(TournamentEntitlementService.class);

    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionPlanVersionRepository versionRepository;
    private final SubscriptionPlanPriceRepository priceRepository;
    private final SubscriptionPlanLimitRepository limitRepository;
    private final SubscriptionPlanFeatureRepository featureRepository;
    private final OrganizationRepository organizationRepository;
    private final OrganizationSubscriptionRepository orgSubRepository;

    private final OrganizationCreditAccountRepository accountRepository;
    private final OrganizationCreditGrantRepository grantRepository;
    private final OrganizationCreditTransactionRepository transactionRepository;
    private final TournamentCreditAllocationRepository allocationRepository;
    private final AuctionCreditActivationRepository activationRepository;
    private final PlatformSubscriptionRequestRepository requestRepository;
    private final AdminSubscriptionRequestService adminSubscriptionRequestService;

    public TournamentEntitlementService(
            SubscriptionPlanRepository planRepository,
            SubscriptionPlanVersionRepository versionRepository,
            SubscriptionPlanPriceRepository priceRepository,
            SubscriptionPlanLimitRepository limitRepository,
            SubscriptionPlanFeatureRepository featureRepository,
            OrganizationRepository organizationRepository,
            OrganizationSubscriptionRepository orgSubRepository,
            OrganizationCreditAccountRepository accountRepository,
            OrganizationCreditGrantRepository grantRepository,
            OrganizationCreditTransactionRepository transactionRepository,
            TournamentCreditAllocationRepository allocationRepository,
            AuctionCreditActivationRepository activationRepository,
            PlatformSubscriptionRequestRepository requestRepository,
            @Lazy AdminSubscriptionRequestService adminSubscriptionRequestService
    ) {
        this.planRepository = planRepository;
        this.versionRepository = versionRepository;
        this.priceRepository = priceRepository;
        this.limitRepository = limitRepository;
        this.featureRepository = featureRepository;
        this.organizationRepository = organizationRepository;
        this.orgSubRepository = orgSubRepository;
        this.accountRepository = accountRepository;
        this.grantRepository = grantRepository;
        this.transactionRepository = transactionRepository;
        this.allocationRepository = allocationRepository;
        this.activationRepository = activationRepository;
        this.requestRepository = requestRepository;
        this.adminSubscriptionRequestService = adminSubscriptionRequestService;
    }

    @PostConstruct
    @Transactional
    public void init() {
        seedDefaultTournamentPlans();
    }

    @Transactional
    public void seedDefaultTournamentPlans() {
        List<SubscriptionPlan> existingPlans = planRepository.findByTargetModuleOrderByDisplayOrderAsc("TOURNAMENT");

        boolean alreadyRestructured = false;
        if (existingPlans.size() == 3) {
            Optional<SubscriptionPlan> starterOpt = planRepository.findByPlanCode("TOURNAMENT_STARTER");
            Optional<SubscriptionPlan> proOpt = planRepository.findByPlanCode("TOURNAMENT_PRO");
            Optional<SubscriptionPlan> auctionOpt = planRepository.findByPlanCode("TOURNAMENT_AUCTION");
            if (starterOpt.isPresent() && proOpt.isPresent() && auctionOpt.isPresent()) {
                Optional<SubscriptionPlanVersion> proVer = versionRepository
                        .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(proOpt.get().getPlanId());
                Optional<SubscriptionPlanVersion> auctionVer = versionRepository
                        .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(auctionOpt.get().getPlanId());
                if (proVer.isPresent() && auctionVer.isPresent()) {
                    boolean proPriceMatches = priceRepository
                            .findByVersionIdAndBillingCycle(proVer.get().getVersionId(), "ONETIME")
                            .map(p -> p.getAmount() != null && p.getAmount().compareTo(BigDecimal.valueOf(999)) == 0)
                            .orElse(false);
                    boolean proNoExpiry = limitRepository
                            .findByVersionIdAndLimitCode(proVer.get().getVersionId(), "VALIDITY_DAYS")
                            .map(l -> l.getLimitValue() != null && l.getLimitValue() < 0)
                            .orElse(false);
                    boolean auctionStandalone = limitRepository
                            .findByVersionIdAndLimitCode(auctionVer.get().getVersionId(), "STANDALONE_AUCTION_ONLY")
                            .map(l -> l.getLimitValue() != null && l.getLimitValue() == 1)
                            .orElse(false);
                    alreadyRestructured = proPriceMatches && proNoExpiry && auctionStandalone;
                }
            }
        }

        if (alreadyRestructured) {
            return;
        }

        log.info("Restructuring Tournament Organizer Subscription Plans (removing legacy plans and seeding 3 new no-expiry plans)...");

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

        // 1. STARTER PLAN — Single Sport, 1 Tournament, All Tournament Modules, ₹499, No Month Limit
        createTournamentPlanHierarchy(
                "TOURNAMENT_STARTER",
                "Starter Plan",
                "Single sport tournament pass — host 1 complete tournament with full access to all modules and no month limit",
                1,
                BigDecimal.valueOf(499),
                1,  // 1 tournament credit
                0,  // 0 auction credits
                -1, // No expiry / no month limit
                Map.of(
                        "MAX_SPORTS", 1,
                        "MAX_PARTICIPANTS", -1,
                        "MAX_CATEGORIES", -1,
                        "MAX_OFFICIALS", -1,
                        "MAX_COURTS", -1,
                        "AUCTION_ALLOWED", 0,
                        "STANDALONE_AUCTION_ONLY", 0
                ),
                Set.of(
                        "BASIC_SETUP",
                        "ONLINE_REGISTRATION",
                        "PAYMENT_VERIFICATION",
                        "DOUBLES_PARTNER_LINKING",
                        "KNOCKOUT_AND_LEAGUE_DRAWS",
                        "POOLED_KNOCKOUT",
                        "ADVANCED_DRAWS",
                        "ADVANCED_SCHEDULING",
                        "REST_INTERVAL_ENFORCEMENT",
                        "ADVANCED_SEEDING",
                        "LIVE_SCORING",
                        "ADVANCED_BROADCAST_OVERLAYS",
                        "SPONSOR_PLACEMENTS",
                        "SPONSOR_ROTATION",
                        "ADVANCED_FINANCIAL_REPORTING",
                        "TOURNAMENT_CERTIFICATES",
                        "TOURNAMENT_INVENTORY",
                        "ADVANCED_PERMISSIONS",
                        "OFFICIALS_STAFF_PAYROLL"
                )
        );

        // 2. PRO PLAN — Single Sport, 1 Tournament or Team Championship with Live Auction, All Modules, ₹999, No Month Limit
        createTournamentPlanHierarchy(
                "TOURNAMENT_PRO",
                "Pro Plan",
                "Single sport full pass — host 1 tournament or team championship with live player auction, full access to all modules, and no month limit",
                2,
                BigDecimal.valueOf(999),
                1,  // 1 tournament / championship credit
                1,  // 1 included live auction credit
                -1, // No expiry / no month limit
                Map.of(
                        "MAX_SPORTS", 1,
                        "MAX_PARTICIPANTS", -1,
                        "MAX_CATEGORIES", -1,
                        "MAX_OFFICIALS", -1,
                        "MAX_COURTS", -1,
                        "AUCTION_ALLOWED", 1,
                        "STANDALONE_AUCTION_ONLY", 0
                ),
                Set.of(
                        "BASIC_SETUP",
                        "ONLINE_REGISTRATION",
                        "PAYMENT_VERIFICATION",
                        "DOUBLES_PARTNER_LINKING",
                        "KNOCKOUT_AND_LEAGUE_DRAWS",
                        "POOLED_KNOCKOUT",
                        "ADVANCED_DRAWS",
                        "ADVANCED_SCHEDULING",
                        "REST_INTERVAL_ENFORCEMENT",
                        "ADVANCED_SEEDING",
                        "LIVE_SCORING",
                        "ADVANCED_BROADCAST_OVERLAYS",
                        "SPONSOR_PLACEMENTS",
                        "SPONSOR_ROTATION",
                        "ADVANCED_FINANCIAL_REPORTING",
                        "TOURNAMENT_CERTIFICATES",
                        "TOURNAMENT_INVENTORY",
                        "ADVANCED_PERMISSIONS",
                        "OFFICIALS_STAFF_PAYROLL",
                        "TEAM_CHAMPIONSHIP",
                        "AUCTION_PLAYER_REGISTRATION",
                        "FULL_AUCTION",
                        "PARTIAL_AUCTION",
                        "NO_AUCTION",
                        "FRANCHISE_SQUAD_MANAGEMENT",
                        "LIVE_AUCTION_ELIGIBLE",
                        "STANDALONE_AUCTION_MODULE",
                        "TIE_RUBBER_SCORING"
                )
        );

        // 3. AUCTION PLAN — Single Sport, Standalone Player Auction Module Only, ₹499, No Month Limit
        createTournamentPlanHierarchy(
                "TOURNAMENT_AUCTION",
                "Auction Plan",
                "Dedicated standalone player auction module for any single-sport match — team purses, live bidding console, and squad rosters with no month limit",
                3,
                BigDecimal.valueOf(499),
                0,  // 0 tournament credits (auction-only)
                1,  // 1 standalone auction credit
                -1, // No expiry / no month limit
                Map.of(
                        "MAX_SPORTS", 1,
                        "MAX_PARTICIPANTS", -1,
                        "MAX_CATEGORIES", 0,
                        "MAX_OFFICIALS", -1,
                        "MAX_COURTS", 0,
                        "AUCTION_ALLOWED", 1,
                        "STANDALONE_AUCTION_ONLY", 1
                ),
                Set.of(
                        "BASIC_SETUP",
                        "STANDALONE_AUCTION_MODULE",
                        "AUCTION_PLAYER_REGISTRATION",
                        "FULL_AUCTION",
                        "PARTIAL_AUCTION",
                        "FRANCHISE_SQUAD_MANAGEMENT",
                        "LIVE_AUCTION_ELIGIBLE"
                )
        );

        log.info("Tournament Organizer Plans (Starter ₹499, Pro ₹999, Auction ₹499) seeded successfully.");
    }

    private void createTournamentPlanHierarchy(
            String planCode,
            String name,
            String description,
            int displayOrder,
            BigDecimal packagePrice,
            int tournamentCredits,
            int includedAuctionCredits,
            int validityDays,
            Map<String, Integer> limits,
            Set<String> features
    ) {
        SubscriptionPlan plan = new SubscriptionPlan();
        plan.setPlanCode(planCode);
        plan.setName(name);
        plan.setDescription(description);
        plan.setTargetModule("TOURNAMENT");
        plan.setDisplayOrder(displayOrder);
        plan.setIsActive(1);
        plan = planRepository.save(plan);

        SubscriptionPlanVersion version = new SubscriptionPlanVersion();
        version.setPlanId(plan.getPlanId());
        version.setVersionNumber(1);
        version.setIsPublished(true);
        version.setMarketplaceCommissionRate(BigDecimal.ZERO);
        version = versionRepository.save(version);

        // Store package price under ONETIME cycle
        SubscriptionPlanPrice price = new SubscriptionPlanPrice(version.getVersionId(), "ONETIME", packagePrice, "INR");
        priceRepository.save(price);

        // Save limits (including credit metadata)
        Map<String, Integer> allLimits = new HashMap<>(limits);
        allLimits.put("TOURNAMENT_CREDITS", tournamentCredits);
        allLimits.put("INCLUDED_AUCTION_CREDITS", includedAuctionCredits);
        allLimits.put("VALIDITY_DAYS", validityDays);

        for (Map.Entry<String, Integer> entry : allLimits.entrySet()) {
            SubscriptionPlanLimit limit = new SubscriptionPlanLimit(version.getVersionId(), entry.getKey(), entry.getValue());
            limitRepository.save(limit);
        }

        // Save features
        for (String featCode : features) {
            SubscriptionPlanFeature feat = new SubscriptionPlanFeature(version.getVersionId(), featCode, true);
            featureRepository.save(feat);
        }
    }

    @Transactional(readOnly = true)
    public List<TournamentSubscriptionPlanDto> getAllTournamentPlans() {
        List<SubscriptionPlan> plans = planRepository.findByTargetModuleOrderByDisplayOrderAsc("TOURNAMENT");
        return plans.stream()
                .filter(p -> p.getIsActive() != null && p.getIsActive() == 1)
                .map(this::mapToTournamentPlanDto)
                .collect(Collectors.toList());
    }

    private TournamentSubscriptionPlanDto mapToTournamentPlanDto(SubscriptionPlan plan) {
        TournamentSubscriptionPlanDto dto = new TournamentSubscriptionPlanDto();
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
            prices.stream()
                    .filter(p -> "ONETIME".equalsIgnoreCase(p.getBillingCycle())
                            || "PACKAGE".equalsIgnoreCase(p.getBillingCycle())
                            || "MONTHLY".equalsIgnoreCase(p.getBillingCycle()))
                    .findFirst()
                    .ifPresent(p -> dto.setPackagePrice(p.getAmount()));

            List<SubscriptionPlanLimit> limits = limitRepository.findByVersionId(version.getVersionId());
            Map<String, Integer> limitMap = new HashMap<>();
            limits.forEach(l -> limitMap.put(l.getLimitCode(), l.getLimitValue()));
            dto.setLimits(limitMap);

            dto.setTournamentCredits(limitMap.getOrDefault("TOURNAMENT_CREDITS", limitMap.getOrDefault("TOURNAMENT_CREDIT", 0)));
            dto.setIncludedAuctionCredits(limitMap.getOrDefault("INCLUDED_AUCTION_CREDITS", 0));
            dto.setValidityDays(limitMap.getOrDefault("VALIDITY_DAYS", -1));

            List<SubscriptionPlanFeature> features = featureRepository.findByVersionId(version.getVersionId());
            Map<String, Boolean> featMap = new HashMap<>();
            features.forEach(f -> featMap.put(f.getFeatureCode(), f.getIsEnabled() != null && f.getIsEnabled()));
            dto.setFeatures(featMap);
        }

        return dto;
    }

    @Transactional
    public OrganizationCreditAccount getOrCreateCreditAccount(Long organizationId) {
        return accountRepository.findByOrganizationId(organizationId).orElseGet(() -> {
            // Dynamically check if the organization already has an active subscription in organization_subscriptions
            Optional<OrganizationSubscription> activeSubOpt = orgSubRepository.findByOrganizationIdAndStatus(organizationId, "ACTIVE");
            SubscriptionPlan resolvedPlan = null;
            SubscriptionPlanVersion resolvedVersion = null;

            if (activeSubOpt.isPresent() && activeSubOpt.get().getPackageId() != null) {
                resolvedPlan = planRepository.findById(activeSubOpt.get().getPackageId()).orElse(null);
                if (resolvedPlan != null && !"TOURNAMENT".equalsIgnoreCase(resolvedPlan.getTargetModule())
                        && !"ORGANIZER".equalsIgnoreCase(resolvedPlan.getTargetModule())) {
                    resolvedPlan = null;
                }
                if (resolvedPlan != null) {
                    if (activeSubOpt.get().getVersionId() != null) {
                        resolvedVersion = versionRepository.findById(activeSubOpt.get().getVersionId()).orElse(null);
                    }
                    if (resolvedVersion == null) {
                        resolvedVersion = versionRepository
                                .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(resolvedPlan.getPlanId())
                                .orElse(null);
                    }
                }
            }

            if (resolvedPlan == null) {
                // No free plan: initialize unsubscribed wallet with 0 credits
                OrganizationCreditAccount emptyAccount = new OrganizationCreditAccount(organizationId, "NONE");
                emptyAccount.setTournamentCreditsAvailable(0);
                emptyAccount.setAuctionCreditsAvailable(0);
                return accountRepository.save(emptyAccount);
            }

            String tierCode = resolvedPlan.getPlanCode();
            int tournamentCredits = 0;
            int includedAuctionCredits = 0;
            int validityDays = -1;

            if (resolvedVersion != null) {
                List<SubscriptionPlanLimit> limits = limitRepository.findByVersionId(resolvedVersion.getVersionId());
                Map<String, Integer> limitMap = new HashMap<>();
                limits.forEach(l -> limitMap.put(l.getLimitCode(), l.getLimitValue()));
                tournamentCredits = limitMap.getOrDefault("TOURNAMENT_CREDITS", limitMap.getOrDefault("TOURNAMENT_CREDIT", 0));
                includedAuctionCredits = limitMap.getOrDefault("INCLUDED_AUCTION_CREDITS", 0);
                validityDays = limitMap.getOrDefault("VALIDITY_DAYS", -1);
            }

            OrganizationCreditAccount newAccount = new OrganizationCreditAccount(organizationId, tierCode);
            newAccount.setTournamentCreditsAvailable(tournamentCredits);
            newAccount.setAuctionCreditsAvailable(includedAuctionCredits);
            newAccount = accountRepository.save(newAccount);

            String sourceType = "PACKAGE_PURCHASE";
            LocalDateTime expiresAt = validityDays > 0 ? LocalDateTime.now().plusDays(validityDays) : null;

            // Grant tournament credits dynamically from plan limits
            if (tournamentCredits > 0) {
                OrganizationCreditGrant tournamentGrant = new OrganizationCreditGrant(
                        newAccount.getAccountId(),
                        "TOURNAMENT_CREDIT",
                        tournamentCredits,
                        sourceType,
                        expiresAt
                );
                grantRepository.save(tournamentGrant);

                OrganizationCreditTransaction tx = new OrganizationCreditTransaction(
                        newAccount.getAccountId(),
                        "TOURNAMENT_CREDIT",
                        tournamentCredits,
                        "GRANT",
                        sourceType,
                        tierCode,
                        "GRANT_INIT_ORG_" + organizationId + "_" + tierCode,
                        "Initial " + resolvedPlan.getName() + " Tournament Credits (No Expiry)"
                );
                transactionRepository.save(tx);
            }

            // Grant included auction credits if configured on plan
            if (includedAuctionCredits > 0) {
                OrganizationCreditGrant auctionGrant = new OrganizationCreditGrant(
                        newAccount.getAccountId(),
                        "AUCTION_ACTIVATION_CREDIT",
                        includedAuctionCredits,
                        sourceType,
                        expiresAt
                );
                grantRepository.save(auctionGrant);

                OrganizationCreditTransaction auctionTx = new OrganizationCreditTransaction(
                        newAccount.getAccountId(),
                        "AUCTION_ACTIVATION_CREDIT",
                        includedAuctionCredits,
                        "GRANT",
                        sourceType,
                        tierCode,
                        "GRANT_INIT_AUCTION_ORG_" + organizationId + "_" + tierCode,
                        "Included Live Auction Credits with " + resolvedPlan.getName()
                );
                transactionRepository.save(auctionTx);
            }

            return newAccount;
        });
    }

    /**
     * Synchronizes OrganizationCreditAccount when an organization subscribes to or upgrades a Tournament plan
     * via OrganizationService.createOrganization() or SubscriptionService.subscribeOrganization().
     */
    @Transactional
    public OrganizationCreditAccount syncCreditAccountWithPlan(
            Long organizationId,
            SubscriptionPlan plan,
            SubscriptionPlanVersion version,
            String reference
    ) {
        if (plan == null) {
            return getOrCreateCreditAccount(organizationId);
        }

        Optional<OrganizationCreditAccount> existingOpt = accountRepository.findByOrganizationId(organizationId);
        if (existingOpt.isEmpty()) {
            return getOrCreateCreditAccount(organizationId);
        }

        OrganizationCreditAccount account = existingOpt.get();
        String newPlanCode = plan.getPlanCode();

        // If already on the exact same plan and initialized, return
        if (newPlanCode != null && newPlanCode.equalsIgnoreCase(account.getActiveTierCode())) {
            return account;
        }

        SubscriptionPlanVersion targetVersion = version;
        if (targetVersion == null) {
            targetVersion = versionRepository
                    .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId())
                    .orElse(null);
        }

        int tournamentCredits = 0;
        int includedAuctionCredits = 0;
        int validityDays = -1;

        if (targetVersion != null) {
            List<SubscriptionPlanLimit> limits = limitRepository.findByVersionId(targetVersion.getVersionId());
            Map<String, Integer> limitMap = new HashMap<>();
            limits.forEach(l -> limitMap.put(l.getLimitCode(), l.getLimitValue()));
            tournamentCredits = limitMap.getOrDefault("TOURNAMENT_CREDITS", limitMap.getOrDefault("TOURNAMENT_CREDIT", 0));
            includedAuctionCredits = limitMap.getOrDefault("INCLUDED_AUCTION_CREDITS", 0);
            validityDays = limitMap.getOrDefault("VALIDITY_DAYS", -1);
        }

        account.setActiveTierCode(newPlanCode);

        if (tournamentCredits > 0) {
            account.setTournamentCreditsAvailable(account.getTournamentCreditsAvailable() + tournamentCredits);
        }
        if (includedAuctionCredits > 0) {
            account.setAuctionCreditsAvailable(account.getAuctionCreditsAvailable() + includedAuctionCredits);
        }

        account = accountRepository.save(account);

        LocalDateTime expiresAt = validityDays > 0 ? LocalDateTime.now().plusDays(validityDays) : null;

        if (tournamentCredits > 0) {
            OrganizationCreditGrant grant = new OrganizationCreditGrant(
                    account.getAccountId(),
                    "TOURNAMENT_CREDIT",
                    tournamentCredits,
                    "PACKAGE_PURCHASE",
                    expiresAt
            );
            grantRepository.save(grant);

            OrganizationCreditTransaction tx = new OrganizationCreditTransaction(
                    account.getAccountId(),
                    "TOURNAMENT_CREDIT",
                    tournamentCredits,
                    "GRANT",
                    "PACKAGE_PURCHASE",
                    reference != null ? reference : newPlanCode,
                    "SYNC_PLAN_" + organizationId + "_" + newPlanCode + "_" + UUID.randomUUID(),
                    "Activated " + plan.getName() + " (" + tournamentCredits + " Tournament Credit)"
            );
            transactionRepository.save(tx);
        }

        if (includedAuctionCredits > 0) {
            OrganizationCreditGrant auctionGrant = new OrganizationCreditGrant(
                    account.getAccountId(),
                    "AUCTION_ACTIVATION_CREDIT",
                    includedAuctionCredits,
                    "PACKAGE_PURCHASE",
                    expiresAt
            );
            grantRepository.save(auctionGrant);

            OrganizationCreditTransaction auctionTx = new OrganizationCreditTransaction(
                    account.getAccountId(),
                    "AUCTION_ACTIVATION_CREDIT",
                    includedAuctionCredits,
                    "GRANT",
                    "PACKAGE_PURCHASE",
                    reference != null ? reference : newPlanCode,
                    "SYNC_AUCTION_" + organizationId + "_" + newPlanCode + "_" + UUID.randomUUID(),
                    "Included Live Auction Credits with " + plan.getName()
            );
            transactionRepository.save(auctionTx);
        }

        return account;
    }

    @Transactional
    public OrganizerCreditWalletDto getWalletByOrgUuid(UUID orgUuid) {
        Organization org = organizationRepository.findByOrganizationUuid(orgUuid)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found: " + orgUuid));
        return getWalletByOrgId(org.getOrganizationId());
    }

    @Transactional
    public OrganizerCreditWalletDto getWalletByOrgId(Long orgId) {
        Organization org = organizationRepository.findById(orgId)
                .orElseThrow(() -> new ResourceNotFoundException("Organization not found: " + orgId));

        boolean isReadOnly = TransactionSynchronizationManager.isCurrentTransactionReadOnly();
        OrganizationCreditAccount account;

        if (isReadOnly) {
            account = accountRepository.findByOrganizationId(orgId)
                    .orElseGet(() -> buildTransientDefaultAccount(orgId));
        } else {
            account = getOrCreateCreditAccount(orgId);

            // Self-healing sync: if organization_subscriptions has an ACTIVE tournament plan while account is still on NONE/legacy free, sync it automatically
            Optional<OrganizationSubscription> activeSubOpt = orgSubRepository.findByOrganizationIdAndStatus(orgId, "ACTIVE");
            if (activeSubOpt.isPresent() && activeSubOpt.get().getPackageId() != null) {
                SubscriptionPlan subPlan = planRepository.findById(activeSubOpt.get().getPackageId()).orElse(null);
                if (subPlan != null
                        && ("TOURNAMENT".equalsIgnoreCase(subPlan.getTargetModule()) || "ORGANIZER".equalsIgnoreCase(subPlan.getTargetModule()))
                        && !subPlan.getPlanCode().equalsIgnoreCase(account.getActiveTierCode())
                        && ("NONE".equalsIgnoreCase(account.getActiveTierCode()) || "TOURNAMENT_FREE".equalsIgnoreCase(account.getActiveTierCode()))) {
                    SubscriptionPlanVersion subVer = activeSubOpt.get().getVersionId() != null
                            ? versionRepository.findById(activeSubOpt.get().getVersionId()).orElse(null)
                            : null;
                    account = syncCreditAccountWithPlan(orgId, subPlan, subVer, "AUTO_SYNC_SUBSCRIPTION");
                }
            }
        }

        OrganizerCreditWalletDto dto = new OrganizerCreditWalletDto();
        dto.setAccountId(account.getAccountId() != null ? account.getAccountId() : 0L);
        dto.setOrganizationId(org.getOrganizationId());
        dto.setOrganizationUuid(org.getOrganizationUuid().toString());
        dto.setOrganizationName(org.getName());
        dto.setActiveTierCode(account.getActiveTierCode());
        dto.setTournamentCreditsAvailable(account.getTournamentCreditsAvailable());
        dto.setTournamentCreditsReserved(account.getTournamentCreditsReserved());
        dto.setAuctionCreditsAvailable(account.getAuctionCreditsAvailable());
        dto.setAuctionCreditsReserved(account.getAuctionCreditsReserved());
        dto.setUpdatedAt(account.getUpdatedAt() != null ? account.getUpdatedAt() : LocalDateTime.now());

        // Attach plan limits and features of active tier
        if ("NONE".equalsIgnoreCase(account.getActiveTierCode())) {
            dto.setActiveTierName("No Active Plan");
            dto.setTierLimits(Collections.emptyMap());
            dto.setTierFeatures(Collections.emptyMap());
        } else {
            planRepository.findByPlanCode(account.getActiveTierCode()).ifPresent(plan -> {
                dto.setActiveTierName(plan.getName());
                versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId())
                        .ifPresent(version -> {
                            List<SubscriptionPlanLimit> limits = limitRepository.findByVersionId(version.getVersionId());
                            Map<String, Integer> limitMap = new HashMap<>();
                            limits.forEach(l -> limitMap.put(l.getLimitCode(), l.getLimitValue()));
                            dto.setTierLimits(limitMap);

                            List<SubscriptionPlanFeature> features = featureRepository.findByVersionId(version.getVersionId());
                            Map<String, Boolean> featMap = new HashMap<>();
                            features.forEach(f -> featMap.put(f.getFeatureCode(), f.getIsEnabled() != null && f.getIsEnabled()));
                            dto.setTierFeatures(featMap);
                        });
            });
        }

        // Attach active grants
        List<OrganizationCreditGrant> grants = account.getAccountId() != null
                ? grantRepository.findActiveGrantsForConsumption(account.getAccountId(), "TOURNAMENT_CREDIT", LocalDateTime.now())
                : Collections.emptyList();
        List<OrganizerCreditWalletDto.CreditGrantSummaryDto> grantSummaries = grants.stream().map(g -> {
            OrganizerCreditWalletDto.CreditGrantSummaryDto gDto = new OrganizerCreditWalletDto.CreditGrantSummaryDto();
            gDto.setGrantId(g.getGrantId());
            gDto.setCreditType(g.getCreditType());
            gDto.setInitialQuantity(g.getInitialQuantity());
            gDto.setRemainingQuantity(g.getRemainingQuantity());
            gDto.setSourceType(g.getSourceType());
            gDto.setExpiresAt(g.getExpiresAt());
            gDto.setStatus(g.getStatus());
            return gDto;
        }).collect(Collectors.toList());
        dto.setActiveGrants(grantSummaries);

        // Attach pending subscription/topup request details if awaiting admin approval
        requestRepository.findFirstByOrganizationIdAndRequestStatusOrderByCreatedAtDesc(org.getOrganizationId(), "PENDING")
                .ifPresent(pendingReq -> {
                    adminSubscriptionRequestService.enrichRequestTransientFields(pendingReq);
                    dto.setPendingRequestStatus(pendingReq.getRequestStatus());
                    dto.setPendingAmount(pendingReq.getAmount());
                    dto.setPendingCreatedAt(pendingReq.getCreatedAt());
                    dto.setPendingTierCode(pendingReq.getPlanCode());
                    dto.setPendingTierName(pendingReq.getPlanName());
                });

        return dto;
    }

    private OrganizationCreditAccount buildTransientDefaultAccount(Long organizationId) {
        Optional<OrganizationSubscription> activeSubOpt = orgSubRepository.findByOrganizationIdAndStatus(organizationId, "ACTIVE");
        SubscriptionPlan resolvedPlan = null;
        SubscriptionPlanVersion resolvedVersion = null;

        if (activeSubOpt.isPresent() && activeSubOpt.get().getPackageId() != null) {
            resolvedPlan = planRepository.findById(activeSubOpt.get().getPackageId()).orElse(null);
            if (resolvedPlan != null) {
                resolvedVersion = activeSubOpt.get().getVersionId() != null
                        ? versionRepository.findById(activeSubOpt.get().getVersionId()).orElse(null)
                        : versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(resolvedPlan.getPlanId()).orElse(null);
            }
        }
        if (resolvedPlan == null) {
            OrganizationCreditAccount emptyAcc = new OrganizationCreditAccount(organizationId, "NONE");
            emptyAcc.setTournamentCreditsAvailable(0);
            emptyAcc.setAuctionCreditsAvailable(0);
            return emptyAcc;
        }

        String tierCode = resolvedPlan.getPlanCode();
        int tournamentCredits = 0;
        int includedAuctionCredits = 0;
        if (resolvedVersion != null) {
            for (SubscriptionPlanLimit lim : limitRepository.findByVersionId(resolvedVersion.getVersionId())) {
                if ("TOURNAMENT_CREDITS".equalsIgnoreCase(lim.getLimitCode()) || "TOURNAMENT_CREDIT".equalsIgnoreCase(lim.getLimitCode())) {
                    tournamentCredits = lim.getLimitValue();
                } else if ("INCLUDED_AUCTION_CREDITS".equalsIgnoreCase(lim.getLimitCode())) {
                    includedAuctionCredits = lim.getLimitValue();
                }
            }
        }
        OrganizationCreditAccount transientAcc = new OrganizationCreditAccount(organizationId, tierCode);
        transientAcc.setTournamentCreditsAvailable(tournamentCredits);
        transientAcc.setAuctionCreditsAvailable(includedAuctionCredits);
        return transientAcc;
    }

    /**
     * Atomically validates limits, checks balance, deducts 1 tournament credit, and saves allocation snapshot.
     */
    @Transactional
    public TournamentCreditAllocation consumeTournamentCredit(ConsumeTournamentCreditRequest request) {
        String tournamentUuid = request.getTournamentUuid();

        // 1. Idempotency Check: if tournament is already consumed, return existing record
        Optional<TournamentCreditAllocation> existingOpt = allocationRepository.findByTournamentUuid(tournamentUuid);
        if (existingOpt.isPresent() && "CONSUMED".equalsIgnoreCase(existingOpt.get().getStatus())) {
            log.info("Tournament {} already has an active allocation. Returning existing snapshot (idempotent).", tournamentUuid);
            return existingOpt.get();
        }

        // 2. Lock Credit Account
        OrganizationCreditAccount account = accountRepository.findByOrganizationIdForUpdate(request.getOrganizationId())
                .orElseGet(() -> getOrCreateCreditAccount(request.getOrganizationId()));

        // 3. Resolve active tier limits
        if ("NONE".equalsIgnoreCase(account.getActiveTierCode())) {
            throw new SubscriptionEntitlementException(
                    "No active Tournament plan. Please purchase Starter Plan (₹499) or Pro Plan (₹999) to host a tournament.",
                    "NONE",
                    "TOURNAMENT_CREDITS"
            );
        }

        SubscriptionPlan plan = planRepository.findByPlanCode(account.getActiveTierCode())
                .orElseThrow(() -> new ResourceNotFoundException("Plan not found: " + account.getActiveTierCode()));

        SubscriptionPlanVersion version = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId())
                .orElseThrow(() -> new ResourceNotFoundException("No published version for plan: " + plan.getPlanCode()));

        List<SubscriptionPlanLimit> limits = limitRepository.findByVersionId(version.getVersionId());
        Map<String, Integer> limitMap = new HashMap<>();
        limits.forEach(l -> limitMap.put(l.getLimitCode(), l.getLimitValue()));

        int maxParticipants = limitMap.getOrDefault("MAX_PARTICIPANTS", -1);
        int maxCategories = limitMap.getOrDefault("MAX_CATEGORIES", -1);
        int maxOfficials = limitMap.getOrDefault("MAX_OFFICIALS", -1);
        int maxCourts = limitMap.getOrDefault("MAX_COURTS", -1);
        boolean auctionAllowed = limitMap.getOrDefault("AUCTION_ALLOWED", 0) == 1;
        boolean standaloneAuctionOnly = limitMap.getOrDefault("STANDALONE_AUCTION_ONLY", 0) == 1;

        if (standaloneAuctionOnly) {
            throw new SubscriptionEntitlementException(
                    "Your Auction Plan (₹499) is dedicated to standalone player auctions. Purchase Starter Plan (₹499) or Pro Plan (₹999) to host a full tournament.",
                    plan.getPlanCode(),
                    "TOURNAMENT_CREDITS"
            );
        }

        // 4. Validate limits against tournament parameters (-1 means unlimited)
        if (maxParticipants > 0 && request.getParticipantCount() != null && request.getParticipantCount() > maxParticipants) {
            throw new SubscriptionEntitlementException(
                    String.format("Participant limit exceeded: %d > %d allowed by %s. Please upgrade.",
                            request.getParticipantCount(), maxParticipants, plan.getName()),
                    plan.getPlanCode(),
                    "MAX_PARTICIPANTS"
            );
        }
        if (maxCategories > 0 && request.getCategoryCount() != null && request.getCategoryCount() > maxCategories) {
            throw new SubscriptionEntitlementException(
                    String.format("Category limit exceeded: %d > %d allowed by %s. Please upgrade.",
                            request.getCategoryCount(), maxCategories, plan.getName()),
                    plan.getPlanCode(),
                    "MAX_CATEGORIES"
            );
        }
        if (maxCourts > 0 && request.getCourtCount() != null && request.getCourtCount() > maxCourts) {
            throw new SubscriptionEntitlementException(
                    String.format("Court resources limit exceeded: %d > %d allowed by %s. Please upgrade.",
                            request.getCourtCount(), maxCourts, plan.getName()),
                    plan.getPlanCode(),
                    "MAX_COURTS"
            );
        }
        if (maxOfficials > 0 && request.getOfficialCount() != null && request.getOfficialCount() > maxOfficials) {
            throw new SubscriptionEntitlementException(
                    String.format("Official staff limit exceeded: %d > %d allowed by %s. Please upgrade.",
                            request.getOfficialCount(), maxOfficials, plan.getName()),
                    plan.getPlanCode(),
                    "MAX_OFFICIALS"
            );
        }
        if (request.getIsAuctionMode() != null && request.getIsAuctionMode() && !auctionAllowed) {
            throw new SubscriptionEntitlementException(
                    String.format("Live Auction is not included in %s. Please upgrade to Pro Plan (₹999) or purchase the Auction Plan (₹499).", plan.getName()),
                    plan.getPlanCode(),
                    "AUCTION_ALLOWED"
            );
        }

        // 5. Check credit balance
        if (account.getTournamentCreditsAvailable() < 1) {
            throw new SubscriptionEntitlementException(
                    "Insufficient tournament credits. You have 0 credits available. Please purchase a credit pack to publish.",
                    plan.getPlanCode(),
                    "TOURNAMENT_CREDITS"
            );
        }

        // 6. Deduct from FIFO Grants
        List<OrganizationCreditGrant> activeGrants = grantRepository.findActiveGrantsForConsumption(
                account.getAccountId(), "TOURNAMENT_CREDIT", LocalDateTime.now()
        );

        if (activeGrants.isEmpty()) {
            throw new SubscriptionEntitlementException("All tournament credit grants have expired or been exhausted. Please top up.");
        }

        OrganizationCreditGrant earliestGrant = activeGrants.get(0);
        earliestGrant.setRemainingQuantity(earliestGrant.getRemainingQuantity() - 1);
        if (earliestGrant.getRemainingQuantity() <= 0) {
            earliestGrant.setStatus("EXHAUSTED");
        }
        grantRepository.save(earliestGrant);

        // 7. Update Account Balances
        account.setTournamentCreditsAvailable(account.getTournamentCreditsAvailable() - 1);
        accountRepository.save(account);

        // 8. Record Immutable Audit Transaction
        OrganizationCreditTransaction tx = new OrganizationCreditTransaction(
                account.getAccountId(),
                "TOURNAMENT_CREDIT",
                -1,
                "CONSUMPTION",
                "TOURNAMENT",
                tournamentUuid,
                "PUB_TX_" + tournamentUuid,
                request.getNotes() != null ? request.getNotes() : "Tournament Publication Credit Consumed"
        );
        transactionRepository.save(tx);

        // 9. Save Immutable Snapshot Allocation
        TournamentCreditAllocation allocation = existingOpt.orElse(new TournamentCreditAllocation());
        allocation.setTournamentUuid(tournamentUuid);
        allocation.setOrganizationId(request.getOrganizationId());
        allocation.setAccountId(account.getAccountId());
        allocation.setPlanCode(plan.getPlanCode());
        allocation.setPlanVersion(version.getVersionNumber());
        allocation.setMaxParticipants(maxParticipants);
        allocation.setMaxCategories(maxCategories);
        allocation.setMaxOfficials(maxOfficials);
        allocation.setMaxCourts(maxCourts);
        allocation.setAuctionAllowed(auctionAllowed);
        allocation.setStatus("CONSUMED");

        allocation = allocationRepository.save(allocation);

        log.info("Tournament Credit consumed successfully for tournament {} on plan {}", tournamentUuid, plan.getPlanCode());
        return allocation;
    }

    /**
     * Atomically validates and consumes 1 live auction activation credit.
     * Idempotent: If tournament already activated, returns existing activation with 0 deductions.
     */
    @Transactional
    public AuctionCreditActivation activateLiveAuction(ConsumeAuctionCreditRequest request) {
        String tournamentUuid = request.getTournamentUuid();

        // 1. Idempotency Check
        Optional<AuctionCreditActivation> existingOpt = activationRepository.findByTournamentUuid(tournamentUuid);
        if (existingOpt.isPresent() && "ACTIVE".equalsIgnoreCase(existingOpt.get().getStatus())) {
            log.info("Tournament {} already has an active auction activation. Free re-entry (idempotent).", tournamentUuid);
            return existingOpt.get();
        }

        // 2. Lock Credit Account
        OrganizationCreditAccount account = accountRepository.findByOrganizationIdForUpdate(request.getOrganizationId())
                .orElseGet(() -> getOrCreateCreditAccount(request.getOrganizationId()));

        // 3. Verify Tier allows Auction dynamically from database plan limits
        if ("NONE".equalsIgnoreCase(account.getActiveTierCode())) {
            throw new SubscriptionEntitlementException(
                    "No active Auction plan. Please purchase Pro Plan (₹999) or Auction Plan (₹499) to activate a live player auction.",
                    "NONE",
                    "AUCTION_ALLOWED"
            );
        }

        SubscriptionPlan plan = planRepository.findByPlanCode(account.getActiveTierCode())
                .orElseThrow(() -> new ResourceNotFoundException("Plan not found: " + account.getActiveTierCode()));

        SubscriptionPlanVersion version = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(plan.getPlanId())
                .orElse(null);

        boolean auctionAllowed = false;
        if (version != null) {
            List<SubscriptionPlanLimit> limits = limitRepository.findByVersionId(version.getVersionId());
            for (SubscriptionPlanLimit l : limits) {
                if ("AUCTION_ALLOWED".equalsIgnoreCase(l.getLimitCode()) && l.getLimitValue() != null && l.getLimitValue() >= 1) {
                    auctionAllowed = true;
                    break;
                }
            }
        }

        if (!auctionAllowed) {
            throw new SubscriptionEntitlementException(
                    "Your current plan (" + plan.getName() + ") does not include Live Player Auction. Please upgrade to Pro Plan (₹999) or purchase Auction Plan (₹499).",
                    plan.getPlanCode(),
                    "AUCTION_ALLOWED"
            );
        }

        // 4. Check Auction Credits
        if (account.getAuctionCreditsAvailable() < 1) {
            throw new SubscriptionEntitlementException(
                    "Live auction activation credit required (₹499). You have 0 activation credits available.",
                    plan.getPlanCode(),
                    "AUCTION_CREDITS"
            );
        }

        // 5. Deduct from FIFO Grants
        List<OrganizationCreditGrant> activeGrants = grantRepository.findActiveGrantsForConsumption(
                account.getAccountId(), "AUCTION_ACTIVATION_CREDIT", LocalDateTime.now()
        );

        if (activeGrants.isEmpty()) {
            throw new SubscriptionEntitlementException("All auction activation credit grants have expired or been exhausted. Please top up.");
        }

        OrganizationCreditGrant earliestGrant = activeGrants.get(0);
        earliestGrant.setRemainingQuantity(earliestGrant.getRemainingQuantity() - 1);
        if (earliestGrant.getRemainingQuantity() <= 0) {
            earliestGrant.setStatus("EXHAUSTED");
        }
        grantRepository.save(earliestGrant);

        // 6. Update Account Balances
        account.setAuctionCreditsAvailable(account.getAuctionCreditsAvailable() - 1);
        accountRepository.save(account);

        // 7. Audit Transaction
        OrganizationCreditTransaction tx = new OrganizationCreditTransaction(
                account.getAccountId(),
                "AUCTION_ACTIVATION_CREDIT",
                -1,
                "CONSUMPTION",
                "AUCTION",
                tournamentUuid,
                "ACTIVATE_AUCTION_" + tournamentUuid,
                request.getNotes() != null ? request.getNotes() : "Live Auction Activation Credit Consumed"
        );
        transactionRepository.save(tx);

        // 8. Create Activation Record
        AuctionCreditActivation activation = existingOpt.orElse(new AuctionCreditActivation());
        activation.setTournamentUuid(tournamentUuid);
        activation.setOrganizationId(request.getOrganizationId());
        activation.setAccountId(account.getAccountId());
        activation.setActivationType("PURCHASED_CREDIT");
        activation.setActivatedBy(request.getActivatedBy());
        activation.setStatus("ACTIVE");

        activation = activationRepository.save(activation);

        log.info("Auction Credit activated successfully for tournament {}", tournamentUuid);
        return activation;
    }

    /**
     * Refunds a consumed tournament publication credit upon tournament cancellation.
     */
    @Transactional
    public TournamentCreditAllocation refundTournamentCredit(RefundTournamentCreditRequest request) {
        String tournamentUuid = request.getTournamentUuid();

        TournamentCreditAllocation allocation = allocationRepository.findByTournamentUuid(tournamentUuid)
                .orElseThrow(() -> new ResourceNotFoundException("No allocation found for tournament: " + tournamentUuid));

        if ("REFUNDED".equalsIgnoreCase(allocation.getStatus())) {
            log.info("Tournament {} allocation has already been refunded.", tournamentUuid);
            return allocation;
        }

        OrganizationCreditAccount account = accountRepository.findByOrganizationIdForUpdate(request.getOrganizationId())
                .orElseThrow(() -> new ResourceNotFoundException("Account not found for org: " + request.getOrganizationId()));

        // Mark allocation as REFUNDED
        allocation.setStatus("REFUNDED");
        allocationRepository.save(allocation);

        // Restore 1 tournament credit to account
        account.setTournamentCreditsAvailable(account.getTournamentCreditsAvailable() + 1);
        accountRepository.save(account);

        // Create new active grant for restored credit (no expiry)
        OrganizationCreditGrant refundGrant = new OrganizationCreditGrant(
                account.getAccountId(),
                "TOURNAMENT_CREDIT",
                1,
                "REFUND",
                null
        );
        grantRepository.save(refundGrant);

        // Audit Transaction
        OrganizationCreditTransaction tx = new OrganizationCreditTransaction(
                account.getAccountId(),
                "TOURNAMENT_CREDIT",
                1,
                "REFUND",
                "TOURNAMENT",
                tournamentUuid,
                "REFUND_TX_" + tournamentUuid,
                "Refund for cancelled tournament: " + (request.getReason() != null ? request.getReason() : "Organizer cancellation")
        );
        transactionRepository.save(tx);

        log.info("Tournament publication credit refunded for tournament {}", tournamentUuid);
        return allocation;
    }

    /**
     * Top-up credits via package purchase, standalone pack, or Super Admin adjustment.
     * Paid purchases create a PENDING request for Admin review.
     * Free trials or Admin adjustments activate immediately.
     */
    @Transactional
    public OrganizerCreditWalletDto topupCredits(TopupCreditRequest request) {
        String sourceType = request.getSourceType();
        String targetTierCode = request.getTargetTierCode();
        boolean isAdminAdjustment = "ADMIN_APPROVED_PURCHASE".equalsIgnoreCase(sourceType)
                || "ADMIN_ADJUSTMENT".equalsIgnoreCase(sourceType)
                || "SYSTEM".equalsIgnoreCase(sourceType);

        if (isAdminAdjustment) {
            return executeApprovedTopup(request);
        }

        // Paid plan / credit purchase: route to PENDING PlatformSubscriptionRequest
        BigDecimal amount = BigDecimal.valueOf(499);
        String planName = "Tournament Plan Purchase";
        SubscriptionPlan targetPlan = null;
        SubscriptionPlanVersion targetVersion = null;

        if (targetTierCode != null && !targetTierCode.isBlank()) {
            targetPlan = planRepository.findByPlanCode(targetTierCode.trim()).orElse(null);
            if (targetPlan != null) {
                planName = targetPlan.getName();
                targetVersion = versionRepository.findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(targetPlan.getPlanId()).orElse(null);
                if (targetVersion != null) {
                    List<SubscriptionPlanPrice> prices = priceRepository.findByVersionId(targetVersion.getVersionId());
                    for (SubscriptionPlanPrice p : prices) {
                        if (p.getAmount() != null && p.getAmount().compareTo(BigDecimal.ZERO) > 0) {
                            amount = p.getAmount();
                            break;
                        }
                    }
                }
            }
        } else if ("AUCTION_ACTIVATION_CREDIT".equalsIgnoreCase(request.getCreditType())) {
            int q = request.getQuantity() != null ? request.getQuantity() : 1;
            amount = BigDecimal.valueOf(499L * q);
            planName = "Auction Plan (" + q + " Event)";
            targetTierCode = "TOURNAMENT_AUCTION";
            targetPlan = planRepository.findByPlanCode("TOURNAMENT_AUCTION").orElse(null);
        }

        int validityDays = request.getValidityDays() != null ? request.getValidityDays() : -1;
        String extraDetailsJson = String.format(
                "{\"quantity\":%d,\"creditType\":\"%s\",\"targetTierCode\":\"%s\",\"validityDays\":%d}",
                request.getQuantity() != null ? request.getQuantity() : 1,
                request.getCreditType() != null ? request.getCreditType() : "TOURNAMENT_CREDIT",
                targetTierCode != null ? targetTierCode : "",
                validityDays
        );

        adminSubscriptionRequestService.submitSubscriptionRequest(
                request.getOrganizationId(),
                null,
                null,
                null,
                targetPlan != null ? targetPlan.getPlanId() : null,
                targetPlan != null ? targetPlan.getPlanUuid() : null,
                "TOURNAMENT_TOPUP",
                targetTierCode != null ? targetTierCode : "TOURNAMENT_AUCTION",
                planName,
                "TOURNAMENT",
                "ONETIME",
                0,
                amount,
                "MANUAL_VERIFICATION",
                request.getNotes() != null ? request.getNotes() : "TOPUP_REQ_" + System.currentTimeMillis(),
                null,
                extraDetailsJson
        );

        return getWalletByOrgId(request.getOrganizationId());
    }

    /**
     * Executes the actual credit addition and tier upgrade upon Admin Approval.
     */
    @Transactional
    public OrganizerCreditWalletDto executeApprovedTopup(TopupCreditRequest request) {
        OrganizationCreditAccount account = accountRepository.findByOrganizationIdForUpdate(request.getOrganizationId())
                .orElseGet(() -> getOrCreateCreditAccount(request.getOrganizationId()));

        int validityDays = request.getValidityDays() != null ? request.getValidityDays() : -1;
        LocalDateTime expiresAt = validityDays > 0 ? LocalDateTime.now().plusDays(validityDays) : null;

        int qty = request.getQuantity() != null ? request.getQuantity() : 1;
        boolean isAuctionCreditRequest = "AUCTION_ACTIVATION_CREDIT".equalsIgnoreCase(request.getCreditType())
                || "TOURNAMENT_AUCTION".equalsIgnoreCase(request.getTargetTierCode());

        // Update balances
        if (isAuctionCreditRequest) {
            account.setAuctionCreditsAvailable(account.getAuctionCreditsAvailable() + Math.max(qty, 1));
        } else {
            account.setTournamentCreditsAvailable(account.getTournamentCreditsAvailable() + Math.max(qty, 1));
        }

        SubscriptionPlan targetPlan = null;
        SubscriptionPlanVersion targetVersion = null;
        int includedAuctionCredits = 0;

        // If tier upgrade requested, update tier and sync organization_subscriptions table
        if (request.getTargetTierCode() != null && !request.getTargetTierCode().isBlank()) {
            String targetCode = request.getTargetTierCode().trim();
            account.setActiveTierCode(targetCode);

            targetPlan = planRepository.findByPlanCode(targetCode).orElse(null);
            if (targetPlan != null) {
                targetVersion = versionRepository
                        .findFirstByPlanIdAndIsPublishedTrueOrderByVersionNumberDesc(targetPlan.getPlanId())
                        .orElse(null);

                if (targetVersion != null && !isAuctionCreditRequest) {
                    List<SubscriptionPlanLimit> limits = limitRepository.findByVersionId(targetVersion.getVersionId());
                    for (SubscriptionPlanLimit l : limits) {
                        if ("INCLUDED_AUCTION_CREDITS".equalsIgnoreCase(l.getLimitCode()) && l.getLimitValue() != null) {
                            includedAuctionCredits = l.getLimitValue();
                            break;
                        }
                    }
                    if (includedAuctionCredits > 0) {
                        account.setAuctionCreditsAvailable(account.getAuctionCreditsAvailable() + includedAuctionCredits);
                    }
                }

                // Sync organization_subscriptions so both tables reflect the active tier
                List<OrganizationSubscription> existingSubs = orgSubRepository.findByOrganizationId(request.getOrganizationId());
                for (OrganizationSubscription s : existingSubs) {
                    if ("ACTIVE".equalsIgnoreCase(s.getStatus())) {
                        s.setStatus("EXPIRED");
                        orgSubRepository.save(s);
                    }
                }

                LocalDateTime start = LocalDateTime.now();
                LocalDateTime subEndDate = expiresAt != null ? expiresAt : start.plusYears(100);
                OrganizationSubscription newSub = new OrganizationSubscription(
                        request.getOrganizationId(),
                        targetPlan.getPlanId(),
                        start,
                        subEndDate,
                        request.getPaymentOrderId() != null ? "ORDER_" + request.getPaymentOrderId() : "PACKAGE_TOPUP"
                );
                if (targetVersion != null) {
                    newSub.setVersionId(targetVersion.getVersionId());
                }
                newSub.setBillingCycle("ONETIME");
                newSub.setStatus("ACTIVE");
                orgSubRepository.save(newSub);
            }
        }

        account = accountRepository.save(account);

        String effectiveCreditType = isAuctionCreditRequest ? "AUCTION_ACTIVATION_CREDIT" : "TOURNAMENT_CREDIT";
        int effectiveQty = Math.max(qty, 1);

        // Save FIFO Grant (expiresAt = null => no month limit)
        OrganizationCreditGrant grant = new OrganizationCreditGrant(
                account.getAccountId(),
                effectiveCreditType,
                effectiveQty,
                request.getSourceType(),
                expiresAt
        );
        grant.setPaymentOrderId(request.getPaymentOrderId());
        grantRepository.save(grant);

        // Record Audit Transaction
        String idempotency = "TOPUP_" + UUID.randomUUID();
        OrganizationCreditTransaction tx = new OrganizationCreditTransaction(
                account.getAccountId(),
                effectiveCreditType,
                effectiveQty,
                "GRANT",
                request.getSourceType(),
                request.getPaymentOrderId() != null ? request.getPaymentOrderId().toString() : "ADMIN",
                idempotency,
                request.getNotes() != null ? request.getNotes() : ("Topup of " + effectiveQty + " " + effectiveCreditType)
        );
        transactionRepository.save(tx);

        // If target tier includes bundled auction credits (e.g. TOURNAMENT_PRO), grant and log them too
        if (includedAuctionCredits > 0) {
            OrganizationCreditGrant auctionGrant = new OrganizationCreditGrant(
                    account.getAccountId(),
                    "AUCTION_ACTIVATION_CREDIT",
                    includedAuctionCredits,
                    request.getSourceType(),
                    expiresAt
            );
            auctionGrant.setPaymentOrderId(request.getPaymentOrderId());
            grantRepository.save(auctionGrant);

            OrganizationCreditTransaction auctionTx = new OrganizationCreditTransaction(
                    account.getAccountId(),
                    "AUCTION_ACTIVATION_CREDIT",
                    includedAuctionCredits,
                    "GRANT",
                    request.getSourceType(),
                    request.getPaymentOrderId() != null ? request.getPaymentOrderId().toString() : "PACKAGE_INCLUDED",
                    "TOPUP_INC_AUCTION_" + UUID.randomUUID(),
                    "Included Live Auction Credits with " + (targetPlan != null ? targetPlan.getName() : request.getTargetTierCode())
            );
            transactionRepository.save(auctionTx);
        }

        return getWalletByOrgId(request.getOrganizationId());
    }

    @Transactional(readOnly = true)
    public Optional<TournamentCreditAllocation> getTournamentAllocation(String tournamentUuid) {
        return allocationRepository.findByTournamentUuid(tournamentUuid);
    }

    @Transactional(readOnly = true)
    public Optional<AuctionCreditActivation> getAuctionActivation(String tournamentUuid) {
        return activationRepository.findByTournamentUuid(tournamentUuid);
    }

    @Transactional(readOnly = true)
    public Page<TournamentCreditTransactionDto> getTransactions(Long organizationId, Pageable pageable) {
        OrganizationCreditAccount account = accountRepository.findByOrganizationId(organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Account not found for org: " + organizationId));

        Page<OrganizationCreditTransaction> txPage = transactionRepository.findByAccountIdOrderByCreatedAtDesc(account.getAccountId(), pageable);
        return txPage.map(tx -> {
            TournamentCreditTransactionDto dto = new TournamentCreditTransactionDto();
            dto.setTransactionId(tx.getTransactionId());
            dto.setAccountId(tx.getAccountId());
            dto.setCreditType(tx.getCreditType());
            dto.setAmount(tx.getAmount());
            dto.setTransactionType(tx.getTransactionType());
            dto.setReferenceType(tx.getReferenceType());
            dto.setReferenceId(tx.getReferenceId());
            dto.setIdempotencyKey(tx.getIdempotencyKey());
            dto.setNotes(tx.getNotes());
            dto.setCreatedAt(tx.getCreatedAt());
            return dto;
        });
    }
}

