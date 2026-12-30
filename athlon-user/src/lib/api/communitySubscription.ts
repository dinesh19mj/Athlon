import { api } from './client';

export interface CommunitySubscriptionPlan {
  planId: number;
  planUuid: string;
  planCode: string;
  name: string;
  description: string;
  displayOrder: number;
  versionId?: number;
  versionNumber?: number;
  monthlyPrice: number;
  yearlyPrice: number;
  maxMembers: number;
  maxCoordinators: number;
  limits?: Record<string, number>;
  features: Record<string, boolean>;
}

export interface CommunityEntitlements {
  organizationId: number;
  organizationUuid: string;
  organizationName: string;
  activePlanCode: string;
  activePlanName: string;
  subscriptionStatus: string; // 'ACTIVE', 'EXPIRED', 'TRIAL'
  billingCycle: string;
  startDate: string | null;
  endDate: string | null;
  daysRemaining: number | null;
  isTrialActive: boolean;
  isExpired: boolean;

  // Member Quotas
  maxMembers: number;
  currentMembers: number;
  membersRemaining: number;

  // Coordinator Quotas
  maxCoordinators: number;
  currentCoordinators: number;

  // Session, Match & Feed Usage
  currentSessions?: number;
  currentMatches?: number;
  currentFeeds?: number;

  // Limits & Features Map
  limits?: Record<string, number>;
  features: Record<string, boolean>;

  // Pending Admin Approval Request info
  pendingPlanCode?: string;
  pendingPlanName?: string;
  pendingBillingCycle?: string;
  pendingRequestStatus?: string;
  pendingAmount?: number;
  pendingCreatedAt?: string;
}

export interface SubscribeCommunityPlanRequest {
  organizationId?: number;
  organizationUuid?: string;
  planCode: string; // 'COMMUNITY_FREE' | 'COMMUNITY_PRO'
  billingCycle: 'MONTHLY' | 'YEARLY';
  paymentReference?: string;
}

export const CommunitySubscriptionService = {
  /**
   * Fetch all published Community subscription plans.
   */
  async getPlans(): Promise<CommunitySubscriptionPlan[]> {
    try {
      const res = await api.get<any>('/api/identity/subscriptions/community/plans');
      return res.data || [];
    } catch (err) {
      console.warn('[CommunitySubscription] Live plans fetch failed, returning fallbacks', err);
      return [
        {
          planId: 301,
          planUuid: 'community-free-uuid',
          planCode: 'COMMUNITY_FREE',
          name: 'Free Plan',
          description: 'Single sport community with unlimited members, up to 5 sessions, 20 matches, and all modules except Tournament & Feed.',
          displayOrder: 0,
          monthlyPrice: 0,
          yearlyPrice: 0,
          maxMembers: -1,
          maxCoordinators: -1,
          limits: { MAX_SPORTS: 1, MAX_MEMBERS: -1, MAX_COORDINATORS: -1, MAX_SESSIONS: 5, MAX_MATCHES: 20, MAX_FEEDS: 0, MAX_TOURNAMENTS: 0 },
          features: {
            COMMUNITY_SESSIONS: true,
            COMMUNITY_RSVP: true,
            COMMUNITY_POLLS: true,
            COMMUNITY_EXPENSE_KITTY: true,
            COMMUNITY_LEADERBOARD: true,
            COMMUNITY_MATCH_SCORING: true,
            COMMUNITY_AUTO_ALERTS: true,
            COMMUNITY_FEED: false,
            COMMUNITY_TOURNAMENT: false,
          },
        },
        {
          planId: 302,
          planUuid: 'community-starter-uuid',
          planCode: 'COMMUNITY_STARTER',
          name: 'Starter Plan',
          description: 'Single sport community with unlimited members, up to 20 sessions, unlimited matches, 50 feeds, and all modules except Tournament.',
          displayOrder: 1,
          monthlyPrice: 399,
          yearlyPrice: 3999,
          maxMembers: -1,
          maxCoordinators: -1,
          limits: { MAX_SPORTS: 1, MAX_MEMBERS: -1, MAX_COORDINATORS: -1, MAX_SESSIONS: 20, MAX_MATCHES: -1, MAX_FEEDS: 50, MAX_TOURNAMENTS: 0 },
          features: {
            COMMUNITY_SESSIONS: true,
            COMMUNITY_RSVP: true,
            COMMUNITY_POLLS: true,
            COMMUNITY_EXPENSE_KITTY: true,
            COMMUNITY_LEADERBOARD: true,
            COMMUNITY_MATCH_SCORING: true,
            COMMUNITY_AUTO_ALERTS: true,
            COMMUNITY_FEED: true,
            COMMUNITY_TOURNAMENT: false,
          },
        },
        {
          planId: 303,
          planUuid: 'community-pro-uuid',
          planCode: 'COMMUNITY_PRO',
          name: 'Pro Plan',
          description: 'Single sport community with unlimited members, sessions, matches & feeds, 1 tournament, and full access to all modules.',
          displayOrder: 2,
          monthlyPrice: 799,
          yearlyPrice: 7999,
          maxMembers: -1,
          maxCoordinators: -1,
          limits: { MAX_SPORTS: 1, MAX_MEMBERS: -1, MAX_COORDINATORS: -1, MAX_SESSIONS: -1, MAX_MATCHES: -1, MAX_FEEDS: -1, MAX_TOURNAMENTS: 1 },
          features: {
            COMMUNITY_SESSIONS: true,
            COMMUNITY_RSVP: true,
            COMMUNITY_POLLS: true,
            COMMUNITY_EXPENSE_KITTY: true,
            COMMUNITY_LEADERBOARD: true,
            COMMUNITY_MATCH_SCORING: true,
            COMMUNITY_AUTO_ALERTS: true,
            COMMUNITY_FEED: true,
            COMMUNITY_TOURNAMENT: true,
          },
        },
      ];
    }
  },

  /**
   * Fetch real-time community entitlements and usage meters by Community UUID.
   */
  async getEntitlements(communityUuid: string): Promise<CommunityEntitlements> {
    const res = await api.get<any>(`/api/identity/subscriptions/community/${communityUuid}/entitlements`);
    return res.data;
  },

  /**
   * Fetch entitlements by numeric Org ID.
   */
  async getEntitlementsById(orgId: number | string): Promise<CommunityEntitlements> {
    const res = await api.get<any>(`/api/identity/subscriptions/community/by-id/${orgId}/entitlements`);
    return res.data;
  },

  /**
   * Subscribe or upgrade to Community Free or Community Pro (₹199/mo).
   */
  async subscribe(request: SubscribeCommunityPlanRequest): Promise<CommunityEntitlements> {
    const res = await api.post<any>('/api/identity/subscriptions/community/subscribe', request);
    return res.data;
  },

  /**
   * Check if community has member capacity available before accepting new join requests.
   */
  async validateMemberCapacity(communityUuid: string): Promise<boolean> {
    try {
      await api.get<any>(`/api/identity/subscriptions/community/${communityUuid}/validate-member`);
      return true;
    } catch (err) {
      throw err;
    }
  },
};
