import { create } from 'zustand';
import {
  SubscriptionService,
  VenueEntitlementSummary,
  VenueSubscriptionPlan,
} from '@/lib/api/subscription';

export interface VenuePaywallState {
  isOpen: boolean;
  orgId: string;
  title: string;
  description: string;
  featureCode?: string;
  limitCode?: string;
  limitLabel?: string;
  currentUsage?: number;
  maxAllowed?: number;
  isQuotaLimit?: boolean;
  recommendedPlan?: VenueSubscriptionPlan | null;
}

interface VenueEntitlementsStore {
  entitlementsByOrg: Record<string, VenueEntitlementSummary>;
  plans: VenueSubscriptionPlan[];
  loadingByOrg: Record<string, boolean>;
  plansLoaded: boolean;
  paywall: VenuePaywallState;

  fetchEntitlements: (orgId: string, force?: boolean) => Promise<VenueEntitlementSummary | null>;
  loadEntitlements: (orgId: string, force?: boolean) => Promise<VenueEntitlementSummary | null>;
  refreshEntitlements: (orgId: string) => Promise<VenueEntitlementSummary | null>;

  getEntitlements: (orgId: string) => VenueEntitlementSummary | null;
  hasFeature: (orgId: string, featureCode: string) => boolean;
  getLimit: (orgId: string, limitCode: string, fallback?: number) => number;
  getUsage: (orgId: string, usageCode: string) => number;
  canAddFacility: (orgId: string, currentCount?: number) => boolean;
  canAddStaff: (orgId: string, currentCount?: number) => boolean;
  canAddVenue: (orgId: string, currentCount?: number) => boolean;

  getRecommendedPlanForFeature: (featureCode: string) => VenueSubscriptionPlan | null;
  getRecommendedPlanForLimit: (limitCode: string, neededValue: number) => VenueSubscriptionPlan | null;

  openFeaturePaywall: (orgId: string, featureCode: string, title: string, description?: string) => void;
  openQuotaPaywall: (
    orgId: string,
    limitCode: string,
    arg3: string | number,
    arg4: number | string,
    neededValue?: number
  ) => void;
  closePaywall: () => void;
}

const initialPaywallState: VenuePaywallState = {
  isOpen: false,
  orgId: '',
  title: '',
  description: '',
};

const ALL_VENUE_FEATURES: Record<string, boolean> = {
  VENUE_FACILITY_MANAGEMENT: true,
  VENUE_DYNAMIC_PRICING: true,
  VENUE_RECURRING_BOOKINGS: true,
  VENUE_ADVANCED_CRM: true,
  VENUE_MEMBERSHIPS: true,
  VENUE_PREPAID_PACKAGES: true,
  VENUE_COUPONS: true,
  VENUE_LOYALTY: true,
  VENUE_QR_CHECKIN: true,
  VENUE_POS: true,
  VENUE_EQUIPMENT_RENTAL: true,
  VENUE_INVENTORY: true,
  VENUE_ADVANCED_INVENTORY: true,
  VENUE_EXPENSES: true,
  VENUE_ADVANCED_ANALYTICS: true,
  VENUE_STAFF_ATTENDANCE: true,
  VENUE_PAYROLL: true,
  VENUE_ASSET_MANAGEMENT: true,
  VENUE_CLEANING: true,
  VENUE_MULTI_BRANCH: true,
  VENUE_API_ACCESS: true,
};

const DEFAULT_FALLBACK_PLANS: VenueSubscriptionPlan[] = [
  {
    planId: 1,
    planUuid: 'venue-starter-plan',
    planCode: 'VENUE_STARTER',
    name: 'Starter Plan',
    description: 'Single sport venue with up to 5 courts and full access to all modules',
    displayOrder: 1,
    versionId: 1,
    versionNumber: 1,
    marketplaceCommissionRate: 0,
    monthlyPrice: 499,
    yearlyPrice: 4999,
    limits: { MAX_SPORTS: 1, MAX_FACILITIES_PER_SPORT: 5, MAX_FACILITIES: 5, MAX_VENUES: -1, MAX_STAFF: -1 },
    features: ALL_VENUE_FEATURES,
  },
  {
    planId: 2,
    planUuid: 'venue-pro-plan',
    planCode: 'VENUE_PRO',
    name: 'Pro Plan',
    description: 'Single sport venue with unlimited courts (>5) and full access to all modules',
    displayOrder: 2,
    versionId: 1,
    versionNumber: 1,
    marketplaceCommissionRate: 0,
    monthlyPrice: 999,
    yearlyPrice: 9999,
    limits: { MAX_SPORTS: 1, MAX_FACILITIES_PER_SPORT: -1, MAX_FACILITIES: -1, MAX_VENUES: -1, MAX_STAFF: -1 },
    features: ALL_VENUE_FEATURES,
  },
  {
    planId: 3,
    planUuid: 'venue-business-plan',
    planCode: 'VENUE_BUSINESS',
    name: 'Business Plan',
    description: 'Multi-sport venue handling up to 5 courts per sport with full access to all modules',
    displayOrder: 3,
    versionId: 1,
    versionNumber: 1,
    marketplaceCommissionRate: 0,
    monthlyPrice: 1499,
    yearlyPrice: 14999,
    limits: { MAX_SPORTS: -1, MAX_FACILITIES_PER_SPORT: 5, MAX_FACILITIES: -1, MAX_VENUES: -1, MAX_STAFF: -1 },
    features: ALL_VENUE_FEATURES,
  },
  {
    planId: 4,
    planUuid: 'venue-enterprise-plan',
    planCode: 'VENUE_ENTERPRISE',
    name: 'Enterprise Plan',
    description: 'Multi-sport enterprise with unlimited courts per sport and full access to all modules',
    displayOrder: 4,
    versionId: 1,
    versionNumber: 1,
    marketplaceCommissionRate: 0,
    monthlyPrice: 2499,
    yearlyPrice: 24999,
    limits: { MAX_SPORTS: -1, MAX_FACILITIES_PER_SPORT: -1, MAX_FACILITIES: -1, MAX_VENUES: -1, MAX_STAFF: -1 },
    features: ALL_VENUE_FEATURES,
  },
];

export const useVenueEntitlementsStore = create<VenueEntitlementsStore>((set, get) => ({
  entitlementsByOrg: {},
  plans: DEFAULT_FALLBACK_PLANS,
  loadingByOrg: {},
  plansLoaded: false,
  paywall: initialPaywallState,

  fetchEntitlements: async (orgId: string, force = false) => {
    if (!orgId) return null;
    const state = get();
    if (!force && state.entitlementsByOrg[orgId] && state.plansLoaded) {
      return state.entitlementsByOrg[orgId];
    }
    if (state.loadingByOrg[orgId] && !force) {
      return state.entitlementsByOrg[orgId] || null;
    }

    set((s) => ({ loadingByOrg: { ...s.loadingByOrg, [orgId]: true } }));
    try {
      const [entRes, plansRes] = await Promise.all([
        SubscriptionService.getVenueEntitlements(orgId).catch(() => null),
        !state.plansLoaded || force
          ? SubscriptionService.getVenuePlans().catch(() => null)
          : Promise.resolve(null),
      ]);

      const rawPlans = plansRes as any;
      const extractedPlans: VenueSubscriptionPlan[] = Array.isArray(rawPlans?.data?.data)
        ? rawPlans.data.data
        : Array.isArray(rawPlans?.data)
        ? rawPlans.data
        : Array.isArray(rawPlans)
        ? rawPlans
        : [];

      const sortedPlans =
        extractedPlans.length > 0
          ? [...extractedPlans].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
          : get().plans.length > 0
          ? get().plans
          : DEFAULT_FALLBACK_PLANS;

      const rawEnt = entRes as any;
      let extractedEnt: VenueEntitlementSummary | null =
        rawEnt?.data?.data &&
        typeof rawEnt.data.data === 'object' &&
        ('planName' in rawEnt.data.data || 'planCode' in rawEnt.data.data)
          ? rawEnt.data.data
          : rawEnt?.data &&
            typeof rawEnt.data === 'object' &&
            ('planName' in rawEnt.data || 'planCode' in rawEnt.data)
          ? rawEnt.data
          : rawEnt && typeof rawEnt === 'object' && ('planName' in rawEnt || 'planCode' in rawEnt)
          ? rawEnt
          : null;

      if (!extractedEnt) {
        extractedEnt = {
          planCode: 'NONE',
          planName: 'No Active Plan',
          billingCycle: 'MONTHLY',
          status: 'INACTIVE',
          startDate: null,
          endDate: null,
          daysRemaining: 0,
          marketplaceCommissionRate: 0,
          limits: { MAX_SPORTS: 0, MAX_FACILITIES_PER_SPORT: 0, MAX_FACILITIES: 0, MAX_VENUES: 0, MAX_STAFF: 0 },
          usage: { VENUES_USED: 0, FACILITIES_USED: 0, STAFF_USED: 0, SPORTS_USED: 0 },
          facilitiesBySport: {},
          features: Object.fromEntries(Object.keys(ALL_VENUE_FEATURES).map((k) => [k, false])),
          isExpired: true,
          canAddFacility: false,
          canAddStaff: false,
          canAddVenue: false,
        };
      }

      set((s) => ({
        entitlementsByOrg: extractedEnt
          ? { ...s.entitlementsByOrg, [orgId]: extractedEnt }
          : s.entitlementsByOrg,
        plans: sortedPlans,
        plansLoaded: extractedPlans.length > 0 || s.plansLoaded,
        loadingByOrg: { ...s.loadingByOrg, [orgId]: false },
      }));

      return extractedEnt;
    } catch {
      set((s) => ({ loadingByOrg: { ...s.loadingByOrg, [orgId]: false } }));
      return get().entitlementsByOrg[orgId] || null;
    }
  },

  loadEntitlements: async (orgId: string, force = false) => {
    return get().fetchEntitlements(orgId, force);
  },

  refreshEntitlements: async (orgId: string) => {
    return get().fetchEntitlements(orgId, true);
  },

  getEntitlements: (orgId: string) => {
    return get().entitlementsByOrg[orgId] || null;
  },

  hasFeature: (orgId: string, featureCode: string) => {
    const ent = get().entitlementsByOrg[orgId];
    if (!ent || !ent.features) {
      const activePlan = get().plans.find((p) => p.planCode === ent?.planCode);
      if (activePlan?.features) {
        return activePlan.features[featureCode] === true;
      }
      return true; // Optimistic while loading
    }
    return ent.features[featureCode] === true;
  },

  getLimit: (orgId: string, limitCode: string, fallback = 1) => {
    const ent = get().entitlementsByOrg[orgId];
    if (!ent || !ent.limits) {
      const activePlan = get().plans.find((p) => p.planCode === ent?.planCode);
      if (activePlan?.limits && typeof activePlan.limits[limitCode] === 'number') {
        return activePlan.limits[limitCode];
      }
      return fallback;
    }
    return typeof ent.limits[limitCode] === 'number' ? ent.limits[limitCode] : fallback;
  },

  getUsage: (orgId: string, usageCode: string) => {
    const ent = get().entitlementsByOrg[orgId];
    return ent?.usage?.[usageCode] ?? 0;
  },

  canAddFacility: (orgId: string, currentCount?: number) => {
    const ent = get().entitlementsByOrg[orgId];
    if (ent && (ent.isExpired || ent.planCode === 'NONE')) return false;
    const max = get().getLimit(orgId, 'MAX_FACILITIES', -1);
    if (max < 0) return true;
    const used = typeof currentCount === 'number' ? currentCount : get().getUsage(orgId, 'FACILITIES_USED');
    return used < max;
  },

  canAddStaff: (orgId: string, currentCount?: number) => {
    const ent = get().entitlementsByOrg[orgId];
    if (ent && (ent.isExpired || ent.planCode === 'NONE')) return false;
    const max = get().getLimit(orgId, 'MAX_STAFF', -1);
    if (max < 0) return true;
    const used = typeof currentCount === 'number' ? currentCount : get().getUsage(orgId, 'STAFF_USED');
    return used < max;
  },

  canAddVenue: (orgId: string, currentCount?: number) => {
    const ent = get().entitlementsByOrg[orgId];
    if (ent && (ent.isExpired || ent.planCode === 'NONE')) return false;
    const max = get().getLimit(orgId, 'MAX_VENUES', -1);
    if (max < 0) return true;
    const used = typeof currentCount === 'number' ? currentCount : get().getUsage(orgId, 'VENUES_USED');
    return used < max;
  },

  getRecommendedPlanForFeature: (featureCode: string) => {
    const { plans } = get();
    if (!plans.length) return null;
    return (
      plans.find((p) => p.features && p.features[featureCode] === true) ||
      plans[0] ||
      null
    );
  },

  getRecommendedPlanForLimit: (limitCode: string, neededValue: number) => {
    const { plans } = get();
    if (!plans.length) return null;
    return (
      plans.find((p) => {
        const val = p.limits?.[limitCode];
        return typeof val === 'number' && (val < 0 || val >= neededValue);
      }) ||
      plans[plans.length - 1] ||
      null
    );
  },

  openFeaturePaywall: (orgId: string, featureCode: string, title: string, description?: string) => {
    const recommendedPlan = get().getRecommendedPlanForFeature(featureCode);
    const ent = get().entitlementsByOrg[orgId];
    set({
      paywall: {
        isOpen: true,
        orgId,
        title,
        description:
          description ||
          `${title} is not included in your current ${
            ent?.planName || 'active'
          } plan. Upgrade to ${
            recommendedPlan?.name || 'Venue Professional'
          } to unlock this capability dynamically.`,
        featureCode,
        isQuotaLimit: false,
        recommendedPlan,
      },
    });
  },

  openQuotaPaywall: (
    orgId: string,
    limitCode: string,
    arg3: string | number,
    arg4: number | string,
    neededValue?: number
  ) => {
    const limitLabel = typeof arg3 === 'string' ? arg3 : String(arg4);
    const currentUsage = typeof arg3 === 'number' ? arg3 : Number(arg4);
    const maxAllowed = get().getLimit(orgId, limitCode, currentUsage);
    const targetNeeded = neededValue ?? maxAllowed + 1;
    const recommendedPlan = get().getRecommendedPlanForLimit(limitCode, targetNeeded);
    const ent = get().entitlementsByOrg[orgId];

    set({
      paywall: {
        isOpen: true,
        orgId,
        title: `${limitLabel} Limit Reached`,
        description: `Your ${
          ent?.planName || 'current'
        } plan allows up to ${maxAllowed} ${limitLabel.toLowerCase()}. Upgrade to ${
          recommendedPlan?.name || 'a higher tier'
        } to expand your capacity up to ${
          recommendedPlan?.limits?.[limitCode] ?? 'higher'
        } ${limitLabel.toLowerCase()}.`,
        limitCode,
        limitLabel,
        currentUsage,
        maxAllowed,
        isQuotaLimit: true,
        recommendedPlan,
      },
    });
  },

  closePaywall: () => {
    set({ paywall: initialPaywallState });
  },
}));

