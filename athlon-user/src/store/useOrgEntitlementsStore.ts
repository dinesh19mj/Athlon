import { create } from 'zustand';
import {
  AcademySubscriptionService,
  AcademyEntitlements,
  AcademySubscriptionPlan,
} from '@/lib/api/academySubscription';
import {
  ClubSubscriptionService,
  ClubEntitlements,
  ClubSubscriptionPlan,
} from '@/lib/api/clubSubscription';
import {
  CoachSubscriptionService,
  CoachEntitlements,
  CoachSubscriptionPlan,
} from '@/lib/api/coachSubscription';
import {
  CommunitySubscriptionService,
  CommunityEntitlements,
  CommunitySubscriptionPlan,
} from '@/lib/api/communitySubscription';

export type SupportedOrgSubscriptionType = 'ACADEMY' | 'CLUB' | 'COACH' | 'COMMUNITY';

export interface OrgPaywallConfig {
  isOpen: boolean;
  orgId: string;
  orgType: SupportedOrgSubscriptionType;
  reason: 'FEATURE' | 'QUOTA' | 'TRIAL_EXPIRED';
  featureCode?: string;
  limitCode?: string;
  title: string;
  description: string;
  currentUsage?: number;
  maxAllowed?: number;
  recommendedPlanCode?: string;
  recommendedPlanName?: string;
  recommendedMonthlyPrice?: number;
  recommendedYearlyPrice?: number;
  recommendedAddonType?: 'STUDENT_PACK' | 'COACH' | 'CAMPUS';
  recommendedAddonLabel?: string;
  recommendedAddonPrice?: number;
}

interface OrgEntitlementsState {
  academyByOrg: Record<string, AcademyEntitlements>;
  clubByOrg: Record<string, ClubEntitlements>;
  coachByOrg: Record<string, CoachEntitlements>;
  communityByOrg: Record<string, CommunityEntitlements>;

  academyPlans: AcademySubscriptionPlan[];
  clubPlans: ClubSubscriptionPlan[];
  coachPlans: CoachSubscriptionPlan[];
  communityPlans: CommunitySubscriptionPlan[];

  loadingByOrg: Record<string, boolean>;
  paywall: OrgPaywallConfig | null;

  fetchOrgEntitlements: (orgId: string, orgType: string, force?: boolean) => Promise<void>;
  refreshOrgEntitlements: (orgId: string, orgType: string) => Promise<void>;

  hasFeature: (orgId: string, orgType: string, featureCode: string) => boolean;
  isExpired: (orgId: string, orgType: string) => boolean;

  // Academy Quota Helpers
  canAddStudent: (orgId: string, currentCountOverride?: number) => boolean;
  canAddCoach: (orgId: string, currentCountOverride?: number) => boolean;
  canAddCentre: (orgId: string, currentCountOverride?: number) => boolean;
  canAddBatch: (orgId: string, currentCountOverride?: number) => boolean;

  // Club Quota Helpers
  canAddClubMember: (orgId: string, currentCountOverride?: number) => boolean;
  canAddClubManager: (orgId: string, currentCountOverride?: number) => boolean;

  // Coach Quota Helpers
  canAddTrainee: (orgId: string, currentCountOverride?: number) => boolean;
  canAddCoachPackage: (orgId: string, currentCountOverride?: number) => boolean;

  // Community Quota Helpers
  canAddCommunityMember: (orgId: string, currentCountOverride?: number) => boolean;
  canAddCoordinator: (orgId: string, currentCountOverride?: number) => boolean;

  // Paywall Triggers
  openFeaturePaywall: (
    orgId: string,
    orgType: SupportedOrgSubscriptionType,
    featureCode: string,
    title: string,
    description?: string
  ) => void;
  openQuotaPaywall: (
    orgId: string,
    orgType: SupportedOrgSubscriptionType,
    limitCode: string,
    title: string,
    currentUsage: number,
    maxAllowed?: number,
    description?: string
  ) => void;
  openTrialExpiredPaywall: (
    orgId: string,
    orgType: SupportedOrgSubscriptionType,
    title?: string,
    description?: string
  ) => void;
  closePaywall: () => void;
}

const DEFAULT_ACADEMY_PLANS: AcademySubscriptionPlan[] = [
  {
    planId: 1,
    planUuid: 'academy-free',
    planCode: 'ACADEMY_FREE',
    name: 'Grassroots Free',
    description: 'Grassroots coaching for individual trainers with up to 15 students and 1 batch',
    displayOrder: 0,
    monthlyPrice: 0,
    yearlyPrice: 0,
    maxStudents: 15,
    maxCoaches: 1,
    maxCentres: 1,
    limits: { MAX_STUDENTS: 15, MAX_COACHES: 1, MAX_CENTRES: 1, MAX_BATCHES: 1 },
    features: {
      ACADEMY_BASIC_ROSTER: true,
      ACADEMY_ATTENDANCE: true,
      ACADEMY_FEE_TRACKING: true,
    },
  },
  {
    planId: 2,
    planUuid: 'academy-starter',
    planCode: 'ACADEMY_STARTER',
    name: 'Academy Starter',
    description: 'Single-campus academy with up to 60 students, 3 coaches, unlimited batches and fee reminders',
    displayOrder: 1,
    monthlyPrice: 999,
    yearlyPrice: 9999,
    maxStudents: 60,
    maxCoaches: 3,
    maxCentres: 1,
    limits: { MAX_STUDENTS: 60, MAX_COACHES: 3, MAX_CENTRES: 1, MAX_BATCHES: 999999 },
    features: {
      ACADEMY_BASIC_ROSTER: true,
      ACADEMY_ATTENDANCE: true,
      ACADEMY_FEE_TRACKING: true,
      ACADEMY_DIGITAL_ID: true,
      ACADEMY_FEE_REMINDERS: true,
      ACADEMY_PARENT_NOTICES: true,
    },
  },
  {
    planId: 3,
    planUuid: 'academy-pro',
    planCode: 'ACADEMY_PRO',
    name: 'Academy Professional',
    description: 'Multi-campus coaching institute with up to 250 students, 10 coaches, skill evaluations, and internal matches',
    displayOrder: 2,
    monthlyPrice: 2499,
    yearlyPrice: 24999,
    maxStudents: 250,
    maxCoaches: 10,
    maxCentres: 3,
    limits: { MAX_STUDENTS: 250, MAX_COACHES: 10, MAX_CENTRES: 3, MAX_BATCHES: 999999 },
    features: {
      ACADEMY_BASIC_ROSTER: true,
      ACADEMY_ATTENDANCE: true,
      ACADEMY_FEE_TRACKING: true,
      ACADEMY_DIGITAL_ID: true,
      ACADEMY_FEE_REMINDERS: true,
      ACADEMY_PARENT_NOTICES: true,
      ACADEMY_SKILL_ASSESSMENT: true,
      ACADEMY_INTERNAL_MATCHES: true,
      ACADEMY_MULTI_CENTRE: true,
      ACADEMY_EQUIPMENT_INVENTORY: true,
    },
  },
  {
    planId: 4,
    planUuid: 'academy-business',
    planCode: 'ACADEMY_BUSINESS',
    name: 'Elite High-Performance',
    description: 'Large-scale sports school with up to 750 students, 30 coaches, 10 campuses, coach payroll, and parent app',
    displayOrder: 3,
    monthlyPrice: 4999,
    yearlyPrice: 49999,
    maxStudents: 750,
    maxCoaches: 30,
    maxCentres: 10,
    limits: { MAX_STUDENTS: 750, MAX_COACHES: 30, MAX_CENTRES: 10, MAX_BATCHES: 999999 },
    features: {
      ACADEMY_BASIC_ROSTER: true,
      ACADEMY_ATTENDANCE: true,
      ACADEMY_FEE_TRACKING: true,
      ACADEMY_DIGITAL_ID: true,
      ACADEMY_FEE_REMINDERS: true,
      ACADEMY_PARENT_NOTICES: true,
      ACADEMY_SKILL_ASSESSMENT: true,
      ACADEMY_INTERNAL_MATCHES: true,
      ACADEMY_MULTI_CENTRE: true,
      ACADEMY_EQUIPMENT_INVENTORY: true,
      ACADEMY_COACH_PAYROLL: true,
      ACADEMY_PARENT_PORTAL: true,
      ACADEMY_CUSTOM_BRANDING: true,
    },
  },
];

export const useOrgEntitlementsStore = create<OrgEntitlementsState>((set, get) => ({
  academyByOrg: {},
  clubByOrg: {},
  coachByOrg: {},
  communityByOrg: {},

  academyPlans: DEFAULT_ACADEMY_PLANS,
  clubPlans: [],
  coachPlans: [],
  communityPlans: [],

  loadingByOrg: {},
  paywall: null,

  fetchOrgEntitlements: async (orgId: string, orgType: string, force = false) => {
    if (!orgId || !orgType) return;
    const type = orgType.toUpperCase();
    const state = get();
    if (state.loadingByOrg[orgId]) return;

    if (!force) {
      if (type === 'ACADEMY' && state.academyByOrg[orgId]) return;
      if (type === 'CLUB' && state.clubByOrg[orgId]) return;
      if (type === 'COACH' && state.coachByOrg[orgId]) return;
      if (type === 'COMMUNITY' && state.communityByOrg[orgId]) return;
    }

    set((s) => ({ loadingByOrg: { ...s.loadingByOrg, [orgId]: true } }));

    try {
      if (type === 'ACADEMY') {
        const [ent, plans] = await Promise.all([
          AcademySubscriptionService.getEntitlements(orgId).catch(() => null),
          AcademySubscriptionService.getPlans().catch(() => DEFAULT_ACADEMY_PLANS),
        ]);
        set((s) => ({
          academyPlans: plans && plans.length > 0 ? plans : s.academyPlans,
          academyByOrg: ent
            ? { ...s.academyByOrg, [orgId]: ent }
            : {
                ...s.academyByOrg,
                [orgId]: s.academyByOrg[orgId] || {
                  organizationId: 0,
                  organizationUuid: orgId,
                  organizationName: 'Academy',
                  activePlanCode: 'ACADEMY_FREE',
                  activePlanName: 'Grassroots Free',
                  subscriptionStatus: 'FREE_TIER',
                  billingCycle: 'MONTHLY',
                  startDate: null,
                  endDate: null,
                  daysRemaining: 365,
                  maxStudents: 15,
                  currentStudents: 0,
                  studentsRemaining: 15,
                  maxCoaches: 1,
                  currentCoaches: 0,
                  coachesRemaining: 1,
                  maxCentres: 1,
                  currentCentres: 1,
                  centresRemaining: 0,
                  maxBatches: 1,
                  currentBatches: 0,
                  isExpired: false,
                  activeAddons: [],
                  limits: { MAX_STUDENTS: 15, MAX_COACHES: 1, MAX_CENTRES: 1, MAX_BATCHES: 1 },
                  features: {
                    ACADEMY_BASIC_ROSTER: true,
                    ACADEMY_ATTENDANCE: true,
                    ACADEMY_FEE_TRACKING: true,
                  },
                },
              },
        }));
      } else if (type === 'CLUB') {
        const [ent, plans] = await Promise.all([
          ClubSubscriptionService.getEntitlements(orgId).catch(() => null),
          ClubSubscriptionService.getPlans().catch(() => []),
        ]);
        set((s) => ({
          clubPlans: plans && plans.length > 0 ? plans : s.clubPlans,
          clubByOrg: ent
            ? { ...s.clubByOrg, [orgId]: ent }
            : {
                ...s.clubByOrg,
                [orgId]: s.clubByOrg[orgId] || {
                  organizationId: 0,
                  organizationUuid: orgId,
                  organizationName: 'Sports Club',
                  activePlanCode: 'CLUB_ACCESS_PASS',
                  activePlanName: 'Club Batch Pass',
                  subscriptionStatus: 'TRIAL',
                  billingCycle: 'MONTHLY',
                  startDate: new Date().toISOString(),
                  endDate: new Date(Date.now() + 30 * 86400000).toISOString(),
                  daysRemaining: 30,
                  isTrialActive: true,
                  isExpired: false,
                  maxMembers: 100,
                  currentMembers: 0,
                  maxManagers: 3,
                  currentManagers: 1,
                  features: {
                    CLUB_BATCH_MANAGEMENT: true,
                    CLUB_ATTENDANCE: true,
                    CLUB_FEE_TRACKING: true,
                    CLUB_EXPENSE_KITTY: true,
                    CLUB_LEADERBOARD: true,
                    CLUB_MATCH_SCORING: true,
                    CLUB_INVENTORY: true,
                  },
                },
              },
        }));
      } else if (type === 'COACH') {
        const [ent, plans] = await Promise.all([
          CoachSubscriptionService.getEntitlements(orgId).catch(() => null),
          CoachSubscriptionService.getPlans().catch(() => []),
        ]);
        set((s) => ({
          coachPlans: plans && plans.length > 0 ? plans : s.coachPlans,
          coachByOrg: ent
            ? { ...s.coachByOrg, [orgId]: ent }
            : {
                ...s.coachByOrg,
                [orgId]: s.coachByOrg[orgId] || {
                  organizationId: 0,
                  organizationUuid: orgId,
                  organizationName: 'Coach Workspace',
                  activePlanCode: 'COACH_STARTER',
                  activePlanName: 'Coach Starter',
                  subscriptionStatus: 'TRIAL',
                  billingCycle: 'MONTHLY',
                  startDate: new Date().toISOString(),
                  endDate: new Date(Date.now() + 30 * 86400000).toISOString(),
                  daysRemaining: 30,
                  isTrialActive: true,
                  isExpired: false,
                  maxTrainees: 15,
                  currentTrainees: 0,
                  traineesRemaining: 15,
                  maxPackages: 3,
                  currentPackages: 0,
                  limits: { MAX_TRAINEES: 15, MAX_PACKAGES: 3, TRIAL_DAYS: 30 },
                  features: {
                    COACH_CALENDAR: true,
                    COACH_ATTENDANCE: true,
                    COACH_FEE_TRACKING: true,
                    COACH_PROFILE: true,
                    COACH_DRILL_CARDS: false,
                    COACH_AUTO_REMINDERS: false,
                    COACH_VERIFIED_BADGE: false,
                  },
                },
              },
        }));
      } else if (type === 'COMMUNITY') {
        const [ent, plans] = await Promise.all([
          CommunitySubscriptionService.getEntitlements(orgId).catch(() => null),
          CommunitySubscriptionService.getPlans().catch(() => []),
        ]);
        set((s) => ({
          communityPlans: plans && plans.length > 0 ? plans : s.communityPlans,
          communityByOrg: ent
            ? { ...s.communityByOrg, [orgId]: ent }
            : {
                ...s.communityByOrg,
                [orgId]: s.communityByOrg[orgId] || {
                  organizationId: 0,
                  organizationUuid: orgId,
                  organizationName: 'Community',
                  activePlanCode: 'COMMUNITY_FREE',
                  activePlanName: 'Community Free',
                  subscriptionStatus: 'ACTIVE',
                  billingCycle: 'MONTHLY',
                  startDate: new Date().toISOString(),
                  endDate: null,
                  daysRemaining: null,
                  isTrialActive: false,
                  isExpired: false,
                  maxMembers: 50,
                  currentMembers: 1,
                  membersRemaining: 49,
                  maxCoordinators: 2,
                  currentCoordinators: 1,
                  features: {
                    COMMUNITY_SESSIONS: true,
                    COMMUNITY_RSVP: true,
                    COMMUNITY_FEED: true,
                    COMMUNITY_POLLS: true,
                    COMMUNITY_EXPENSE_KITTY: false,
                    COMMUNITY_LEADERBOARD: false,
                    COMMUNITY_MATCH_SCORING: false,
                    COMMUNITY_AUTO_ALERTS: false,
                  },
                },
              },
        }));
      }
    } finally {
      set((s) => ({ loadingByOrg: { ...s.loadingByOrg, [orgId]: false } }));
    }
  },

  refreshOrgEntitlements: async (orgId: string, orgType: string) => {
    await get().fetchOrgEntitlements(orgId, orgType, true);
  },

  hasFeature: (orgId: string, orgType: string, featureCode: string) => {
    const type = (orgType || '').toUpperCase();
    const state = get();
    if (type === 'ACADEMY') {
      const ent = state.academyByOrg[orgId];
      if (!ent) return false;
      return Boolean(ent.features?.[featureCode]);
    }
    if (type === 'CLUB') {
      const ent = state.clubByOrg[orgId];
      if (!ent) return true;
      if (ent.isExpired) return false;
      return Boolean(ent.features?.[featureCode] ?? true);
    }
    if (type === 'COACH') {
      const ent = state.coachByOrg[orgId];
      if (!ent) return false;
      if (ent.isExpired) return false;
      return Boolean(ent.features?.[featureCode]);
    }
    if (type === 'COMMUNITY') {
      const ent = state.communityByOrg[orgId];
      if (!ent) return false;
      return Boolean(ent.features?.[featureCode]);
    }
    return true;
  },

  isExpired: (orgId: string, orgType: string) => {
    const type = (orgType || '').toUpperCase();
    const state = get();
    if (type === 'ACADEMY') return Boolean(state.academyByOrg[orgId]?.isExpired);
    if (type === 'CLUB') return Boolean(state.clubByOrg[orgId]?.isExpired);
    if (type === 'COACH') return Boolean(state.coachByOrg[orgId]?.isExpired);
    if (type === 'COMMUNITY') return Boolean(state.communityByOrg[orgId]?.isExpired);
    return false;
  },

  canAddStudent: (orgId: string, currentCountOverride?: number) => {
    const ent = get().academyByOrg[orgId];
    if (!ent) return true;
    const used = currentCountOverride ?? ent.currentStudents ?? 0;
    const max = ent.maxStudents ?? 15;
    return used < max;
  },

  canAddCoach: (orgId: string, currentCountOverride?: number) => {
    const ent = get().academyByOrg[orgId];
    if (!ent) return true;
    const used = currentCountOverride ?? ent.currentCoaches ?? 0;
    const max = ent.maxCoaches ?? 1;
    return used < max;
  },

  canAddCentre: (orgId: string, currentCountOverride?: number) => {
    const ent = get().academyByOrg[orgId];
    if (!ent) return true;
    const used = currentCountOverride ?? ent.currentCentres ?? 1;
    const max = ent.maxCentres ?? 1;
    return used < max;
  },

  canAddBatch: (orgId: string, currentCountOverride?: number) => {
    const ent = get().academyByOrg[orgId];
    if (!ent) return true;
    const used = currentCountOverride ?? ent.currentBatches ?? 0;
    const max = ent.maxBatches ?? ent.limits?.MAX_BATCHES ?? (ent.activePlanCode === 'ACADEMY_FREE' ? 1 : 999999);
    return used < max;
  },

  canAddClubMember: (orgId: string, currentCountOverride?: number) => {
    const ent = get().clubByOrg[orgId];
    if (!ent) return true;
    if (ent.isExpired) return false;
    const used = currentCountOverride ?? ent.currentMembers ?? 0;
    const max = ent.maxMembers ?? 100;
    return used < max;
  },

  canAddClubManager: (orgId: string, currentCountOverride?: number) => {
    const ent = get().clubByOrg[orgId];
    if (!ent) return true;
    if (ent.isExpired) return false;
    const used = currentCountOverride ?? ent.currentManagers ?? 1;
    const max = ent.maxManagers ?? 3;
    return used < max;
  },

  canAddTrainee: (orgId: string, currentCountOverride?: number) => {
    const ent = get().coachByOrg[orgId];
    if (!ent) return true;
    if (ent.isExpired) return false;
    const used = currentCountOverride ?? ent.currentTrainees ?? 0;
    const max = ent.maxTrainees ?? 15;
    return used < max;
  },

  canAddCoachPackage: (orgId: string, currentCountOverride?: number) => {
    const ent = get().coachByOrg[orgId];
    if (!ent) return true;
    if (ent.isExpired) return false;
    const used = currentCountOverride ?? ent.currentPackages ?? 0;
    const max = ent.maxPackages ?? ent.limits?.MAX_PACKAGES ?? (ent.activePlanCode === 'COACH_PRO' ? 9999 : 3);
    return used < max;
  },

  canAddCommunityMember: (orgId: string, currentCountOverride?: number) => {
    const ent = get().communityByOrg[orgId];
    if (!ent) return true;
    if (ent.isExpired) return false;
    const used = currentCountOverride ?? ent.currentMembers ?? 0;
    const max = ent.maxMembers ?? 50;
    return used < max;
  },

  canAddCoordinator: (orgId: string, currentCountOverride?: number) => {
    const ent = get().communityByOrg[orgId];
    if (!ent) return true;
    const used = currentCountOverride ?? ent.currentCoordinators ?? 1;
    const max = ent.maxCoordinators ?? 2;
    return used < max;
  },

  openFeaturePaywall: (orgId, orgType, featureCode, title, description) => {
    const state = get();
    let recCode = '';
    let recName = '';
    let recMonthly = 0;
    let recYearly = 0;

    if (orgType === 'ACADEMY') {
      const sorted = [...(state.academyPlans.length ? state.academyPlans : DEFAULT_ACADEMY_PLANS)].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
      );
      const match = sorted.find((p) => Boolean(p.features?.[featureCode])) || sorted[2] || sorted[1];
      if (match) {
        recCode = match.planCode;
        recName = match.name;
        recMonthly = Number(match.monthlyPrice || 0);
        recYearly = Number(match.yearlyPrice || 0);
      }
    } else if (orgType === 'CLUB') {
      recCode = 'CLUB_ACCESS_PASS';
      recName = 'Club Batch Pass';
      recMonthly = 249;
      recYearly = 2490;
    } else if (orgType === 'COACH') {
      recCode = 'COACH_PRO';
      recName = 'Coach Professional';
      recMonthly = 499;
      recYearly = 4990;
    } else if (orgType === 'COMMUNITY') {
      recCode = 'COMMUNITY_PRO';
      recName = 'Community Pro';
      recMonthly = 199;
      recYearly = 1990;
    }

    set({
      paywall: {
        isOpen: true,
        orgId,
        orgType,
        reason: 'FEATURE',
        featureCode,
        title,
        description:
          description ||
          `Unlock ${title} by upgrading your ${orgType.toLowerCase()} subscription to ${recName}.`,
        recommendedPlanCode: recCode,
        recommendedPlanName: recName,
        recommendedMonthlyPrice: recMonthly,
        recommendedYearlyPrice: recYearly,
      },
    });
  },

  openQuotaPaywall: (orgId, orgType, limitCode, title, currentUsage, maxAllowed, description) => {
    const state = get();
    let recCode = '';
    let recName = '';
    let recMonthly = 0;
    let recYearly = 0;
    let addonType: 'STUDENT_PACK' | 'COACH' | 'CAMPUS' | undefined;
    let addonLabel: string | undefined;
    let addonPrice: number | undefined;

    const needed = currentUsage + 1;

    if (orgType === 'ACADEMY') {
      const ent = state.academyByOrg[orgId];
      const max = maxAllowed ?? (
        limitCode === 'MAX_STUDENTS'
          ? ent?.maxStudents ?? 15
          : limitCode === 'MAX_COACHES'
          ? ent?.maxCoaches ?? 1
          : limitCode === 'MAX_CENTRES'
          ? ent?.maxCentres ?? 1
          : ent?.maxBatches ?? 1
      );
      maxAllowed = max;

      const sorted = [...(state.academyPlans.length ? state.academyPlans : DEFAULT_ACADEMY_PLANS)].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
      );
      const match =
        sorted.find((p) => {
          const lim =
            p.limits?.[limitCode] ??
            (limitCode === 'MAX_STUDENTS'
              ? p.maxStudents
              : limitCode === 'MAX_COACHES'
              ? p.maxCoaches
              : limitCode === 'MAX_CENTRES'
              ? p.maxCentres
              : 999999);
          return lim >= needed && p.planCode !== ent?.activePlanCode;
        }) || sorted[sorted.length - 1];

      if (match) {
        recCode = match.planCode;
        recName = match.name;
        recMonthly = Number(match.monthlyPrice || 0);
        recYearly = Number(match.yearlyPrice || 0);
      }

      if (limitCode === 'MAX_STUDENTS') {
        addonType = 'STUDENT_PACK';
        addonLabel = '+50 Students Booster Pack';
        addonPrice = 499;
      } else if (limitCode === 'MAX_COACHES') {
        addonType = 'COACH';
        addonLabel = '+1 Coach Seat Add-On';
        addonPrice = 299;
      } else if (limitCode === 'MAX_CENTRES') {
        addonType = 'CAMPUS';
        addonLabel = '+1 Campus Branch Add-On';
        addonPrice = 799;
      }
    } else if (orgType === 'CLUB') {
      const ent = state.clubByOrg[orgId];
      maxAllowed = maxAllowed ?? (limitCode === 'MAX_MANAGERS' ? ent?.maxManagers ?? 3 : ent?.maxMembers ?? 100);
      recCode = 'CLUB_ACCESS_PASS';
      recName = 'Club Batch Pass';
      recMonthly = 249;
      recYearly = 2490;
    } else if (orgType === 'COACH') {
      const ent = state.coachByOrg[orgId];
      maxAllowed = maxAllowed ?? (limitCode === 'MAX_PACKAGES' ? ent?.maxPackages ?? 3 : ent?.maxTrainees ?? 15);
      recCode = 'COACH_PRO';
      recName = 'Coach Professional';
      recMonthly = 499;
      recYearly = 4990;
    } else if (orgType === 'COMMUNITY') {
      const ent = state.communityByOrg[orgId];
      maxAllowed =
        maxAllowed ?? (limitCode === 'MAX_COORDINATORS' ? ent?.maxCoordinators ?? 2 : ent?.maxMembers ?? 50);
      recCode = 'COMMUNITY_PRO';
      recName = 'Community Pro';
      recMonthly = 199;
      recYearly = 1990;
    }

    set({
      paywall: {
        isOpen: true,
        orgId,
        orgType,
        reason: 'QUOTA',
        limitCode,
        title,
        currentUsage,
        maxAllowed,
        description:
          description ||
          `You have reached your ${title.toLowerCase()} limit (${currentUsage}/${maxAllowed}). Upgrade to ${recName} to expand capacity immediately.`,
        recommendedPlanCode: recCode,
        recommendedPlanName: recName,
        recommendedMonthlyPrice: recMonthly,
        recommendedYearlyPrice: recYearly,
        recommendedAddonType: addonType,
        recommendedAddonLabel: addonLabel,
        recommendedAddonPrice: addonPrice,
      },
    });
  },

  openTrialExpiredPaywall: (orgId, orgType, title, description) => {
    let recCode = 'CLUB_ACCESS_PASS';
    let recName = 'Club Batch Pass';
    let recMonthly = 249;
    let recYearly = 2490;

    if (orgType === 'COACH') {
      recCode = 'COACH_STARTER';
      recName = 'Coach Starter';
      recMonthly = 299;
      recYearly = 2990;
    } else if (orgType === 'ACADEMY') {
      recCode = 'ACADEMY_STARTER';
      recName = 'Academy Starter';
      recMonthly = 999;
      recYearly = 9999;
    } else if (orgType === 'COMMUNITY') {
      recCode = 'COMMUNITY_PRO';
      recName = 'Community Pro';
      recMonthly = 199;
      recYearly = 1990;
    }

    set({
      paywall: {
        isOpen: true,
        orgId,
        orgType,
        reason: 'TRIAL_EXPIRED',
        title: title || '30-Day Free Trial Expired',
        description:
          description ||
          `Your 30-day free trial has ended. Activate ${recName} (₹${recMonthly}/month) to unlock all operations immediately.`,
        recommendedPlanCode: recCode,
        recommendedPlanName: recName,
        recommendedMonthlyPrice: recMonthly,
        recommendedYearlyPrice: recYearly,
      },
    });
  },

  closePaywall: () => set({ paywall: null }),
}));

