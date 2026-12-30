'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Users,
  ShieldCheck,
  Check,
  Sparkles,
  ArrowLeft,
  Calendar,
  CreditCard,
  Clock,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  Award,
  Lock,
  Layers,
  Crown,
  Flame,
  Zap,
  MessageSquare,
  Trophy
} from 'lucide-react';
import Link from 'next/link';
import {
  CommunitySubscriptionService,
  CommunityEntitlements,
  CommunitySubscriptionPlan
} from '@/lib/api/communitySubscription';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { useOrgEntitlementsStore } from '@/store/useOrgEntitlementsStore';

export default function CommunitySubscriptionHubPage() {
  const params = useParams();
  const router = useRouter();
  const orgId = (params?.orgId as string) || '';

  const { organizations, getActiveOrganization } = useWorkspaceStore();
  const currentOrganization = organizations.find((o) => o.id === orgId) || getActiveOrganization();

  const [entitlements, setEntitlements] = useState<CommunityEntitlements | null>(null);
  const [plans, setPlans] = useState<CommunitySubscriptionPlan[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const loadData = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [entData, plansData] = await Promise.all([
        CommunitySubscriptionService.getEntitlements(orgId),
        CommunitySubscriptionService.getPlans(),
      ]);
      setEntitlements(entData);
      setPlans(plansData);
      if (entData?.billingCycle) {
        setBillingCycle((entData.billingCycle.toUpperCase() as 'MONTHLY' | 'YEARLY') || 'MONTHLY');
      }
    } catch (err: any) {
      console.warn('Failed to load community entitlements, falling back:', err);
      // Fallback Forever Free entitlements
      setEntitlements({
        organizationId: 301,
        organizationUuid: orgId,
        organizationName: currentOrganization?.name || 'Community Society',
        activePlanCode: 'COMMUNITY_FREE',
        activePlanName: 'Free Plan',
        subscriptionStatus: 'ACTIVE',
        billingCycle: 'MONTHLY',
        startDate: new Date().toISOString(),
        endDate: null,
        daysRemaining: null,
        isTrialActive: false,
        isExpired: false,
        maxMembers: -1,
        currentMembers: 0,
        membersRemaining: -1,
        maxCoordinators: -1,
        currentCoordinators: 1,
        currentSessions: 0,
        currentMatches: 0,
        currentFeeds: 0,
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
      });
      setPlans([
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
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (orgId) {
      loadData();
    }
  }, [orgId]);

  const handleSubscribe = async (planCode: string) => {
    setActionLoading(planCode);
    setSuccessMessage(null);
    setErrorMessage(null);
    try {
      const updated = await CommunitySubscriptionService.subscribe({
        organizationUuid: orgId,
        planCode,
        billingCycle,
        paymentReference: `WEB_COMMUNITY_${Date.now()}`,
      });
      setEntitlements(updated);
      await useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgId, 'COMMUNITY');
      if (updated?.pendingRequestStatus === 'PENDING') {
        setSuccessMessage(`Upgrade request for Community Pro submitted for Admin Approval! Your plan will activate once approved.`);
      } else {
        setSuccessMessage(`Successfully switched to ${planCode === 'COMMUNITY_PRO' ? 'Community Pro' : 'Community Free'}!`);
      }
    } catch (err: any) {
      console.error('Subscription failed:', err);
      const msg = err?.data?.message || err?.message || 'Subscription activation failed. Please try again.';
      setErrorMessage(msg);
    } finally {
      setActionLoading(null);
    }
  };

  const currentMembers = entitlements?.currentMembers ?? 0;
  const currentSessions = entitlements?.currentSessions ?? 0;
  const currentMatches = entitlements?.currentMatches ?? 0;
  const currentFeeds = entitlements?.currentFeeds ?? 0;
  const maxSessions = entitlements?.limits?.MAX_SESSIONS ?? (entitlements?.activePlanCode === 'COMMUNITY_PRO' ? -1 : entitlements?.activePlanCode === 'COMMUNITY_STARTER' ? 20 : 5);
  const maxMatches = entitlements?.limits?.MAX_MATCHES ?? (entitlements?.activePlanCode === 'COMMUNITY_FREE' ? 20 : -1);
  const maxFeeds = entitlements?.limits?.MAX_FEEDS ?? (entitlements?.activePlanCode === 'COMMUNITY_PRO' ? -1 : entitlements?.activePlanCode === 'COMMUNITY_STARTER' ? 50 : 0);

  const activePlanCode = entitlements?.activePlanCode || 'COMMUNITY_FREE';
  const isStarterActive = activePlanCode === 'COMMUNITY_STARTER';
  const isProActive = activePlanCode === 'COMMUNITY_PRO';

  const communityTiers = [
    {
      code: 'COMMUNITY_FREE',
      badge: 'FREE FOREVER',
      name: 'Free Plan',
      subtitle: 'Single Sport · Unlimited Members',
      monthlyPrice: 0,
      yearlyPrice: 0,
      included: [
        'Single sport community',
        'Unlimited members & coordinators',
        'Maximum 5 sessions',
        'Maximum 20 matches',
        'All modules except Tournament & Feed',
      ],
      excluded: ['Community Feed', 'Community Tournaments'],
      cta: 'Switch to Free',
    },
    {
      code: 'COMMUNITY_STARTER',
      badge: 'POPULAR · 50 FEEDS',
      name: 'Starter Plan',
      subtitle: 'Single Sport · Growing Communities',
      monthlyPrice: 399,
      yearlyPrice: 3999,
      popular: true,
      included: [
        'Single sport community',
        'Unlimited members & coordinators',
        'Maximum 20 sessions',
        'Unlimited matches',
        'Maximum 50 feed posts',
        'All modules except Tournament',
      ],
      excluded: ['Community Tournaments'],
      cta: 'Select Starter Plan',
    },
    {
      code: 'COMMUNITY_PRO',
      badge: 'ALL MODULES · 1 TOURNAMENT',
      name: 'Pro Plan',
      subtitle: 'Single Sport · Full Community Suite',
      monthlyPrice: 799,
      yearlyPrice: 7999,
      included: [
        'Single sport community',
        'Unlimited members & coordinators',
        'Unlimited sessions',
        'Unlimited matches',
        'Unlimited feed posts',
        '1 Community Tournament included',
        'Full access to all modules',
      ],
      excluded: [],
      cta: 'Select Pro Plan',
    },
  ];

  return (
    <>
    {/* ── MOBILE VIEW (UNTOUCHED) ── */}
    <div className="block md:hidden min-h-screen bg-background text-foreground pb-20">
      {/* ── TOP NAV HEADER ─────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href={`/org/${orgId}/community-members`}
              className="p-2 rounded-xl bg-surface hover:bg-surface-hover text-text-muted hover:text-foreground border border-border transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
                  <span>Community Pass &amp; Plans</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-500 border border-sky-500/30">
                    3 TIERS
                  </span>
                </h1>
              </div>
              <p className="text-xs text-text-muted hidden sm:block">
                Member roster, pickup games, shared expense kitty & live leaderboards
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => loadData()}
              disabled={isLoading}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-surface hover:bg-surface-hover border border-border text-text-muted hover:text-foreground transition-all flex items-center gap-1.5"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Alerts / Notifications */}
        {successMessage && (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 flex items-center justify-between animate-fadeIn">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              <span className="text-sm font-semibold">{successMessage}</span>
            </div>
            <button onClick={() => setSuccessMessage(null)} className="text-xs opacity-70 hover:opacity-100">
              ✕
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 flex items-center justify-between animate-fadeIn">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
              <span className="text-sm font-semibold">{errorMessage}</span>
            </div>
            <button onClick={() => setErrorMessage(null)} className="text-xs opacity-70 hover:opacity-100">
              ✕
            </button>
          </div>
        )}

        {/* ── PENDING ADMIN APPROVAL BANNER ──────────────────────────── */}
        {entitlements?.pendingRequestStatus === 'PENDING' && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-500 flex items-start gap-3 shadow-sm">
            <Clock className="w-5 h-5 shrink-0 mt-0.5 animate-pulse text-amber-500" />
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-foreground">Upgrade Request Pending Admin Approval</span>
                <span className="text-[10px] uppercase font-black px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-500 border border-amber-500/30">
                  PENDING APPROVAL
                </span>
              </div>
              <p className="text-xs text-text-secondary leading-relaxed">
                You have requested an upgrade to <strong className="text-foreground">{entitlements.pendingPlanName || 'Community Pro'}</strong> ({entitlements.pendingBillingCycle || 'MONTHLY'}). Your current tier remains active until the platform administrator approves the request.
              </p>
            </div>
          </div>
        )}

        {/* ── 1. STATUS HERO BANNER ────────────────────────────────────────── */}
        <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-card via-surface/60 to-surface/80 p-6 sm:p-8 shadow-xl">
          <div className="absolute top-0 right-0 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className={`text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full border flex items-center gap-1.5 ${
                  isProActive
                    ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30'
                    : 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30'
                }`}>
                  <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                  {isProActive ? 'Pro Plan Active (₹799/mo)' : isStarterActive ? 'Starter Plan Active (₹399/mo)' : 'Free Plan Active (₹0)'}
                </span>
                <span className="text-xs font-mono text-text-muted">
                  Community: {currentOrganization?.name || 'Sports Society'}
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                {entitlements?.activePlanName || 'Free Plan'} Active
              </h2>

              <p className="text-sm text-text-muted leading-relaxed">
                {isProActive
                  ? 'Full access to all community modules with unlimited members, sessions, matches, feeds, and 1 tournament.'
                  : isStarterActive
                  ? 'Unlimited members & matches, up to 20 sessions, 50 feeds, and all modules except Tournament.'
                  : 'Unlimited members, up to 5 sessions, 20 matches, and all modules except Tournament & Feed.'}
              </p>
            </div>

            {/* Capacity Snapshot Card */}
            <div className="shrink-0 flex items-center gap-4 bg-surface/80 border border-border/80 backdrop-blur-md p-4 rounded-2xl">
              <div className="text-center px-2">
                <span className="text-2xl font-black leading-none text-foreground">{currentMembers}</span>
                <span className="block text-[9px] uppercase font-bold text-text-muted mt-1">Members</span>
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted block">
                  {entitlements?.activePlanName || 'Free Plan'}
                </span>
                <span className="text-sm font-bold text-foreground">
                  Unlimited Members
                </span>
                <span className="text-[11px] text-sky-500 font-semibold block">
                  Single Sport Community
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── 2. CAPACITY & USAGE GAUGES ───────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-card border border-border shadow-sm">
            <span className="text-xs font-bold text-text-muted uppercase tracking-wider">Sessions</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-black text-foreground">{currentSessions}</span>
              <span className="text-sm font-semibold text-text-muted">/ {maxSessions < 0 ? 'Unlimited' : maxSessions}</span>
            </div>
          </div>
          <div className="p-5 rounded-2xl bg-card border border-border shadow-sm">
            <span className="text-xs font-bold text-text-muted uppercase tracking-wider">Matches</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-black text-foreground">{currentMatches}</span>
              <span className="text-sm font-semibold text-text-muted">/ {maxMatches < 0 ? 'Unlimited' : maxMatches}</span>
            </div>
          </div>
          <div className="p-5 rounded-2xl bg-card border border-border shadow-sm">
            <span className="text-xs font-bold text-text-muted uppercase tracking-wider">Feed Posts</span>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-3xl font-black text-foreground">{currentFeeds}</span>
              <span className="text-sm font-semibold text-text-muted">
                / {maxFeeds < 0 ? 'Unlimited' : maxFeeds === 0 ? 'Locked' : maxFeeds}
              </span>
            </div>
          </div>
        </div>

        {/* ── 3. BILLING CYCLE SELECTOR ─────────────────────────────────────── */}
        <div className="flex items-center justify-between flex-wrap gap-4 pt-2">
          <div>
            <h3 className="text-lg font-black text-foreground tracking-tight">Community Subscription Plans</h3>
            <p className="text-xs text-text-muted">
              Free (₹0), Starter (₹399/mo), or Pro (₹799/mo) — all single-sport with unlimited members
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-2xl bg-surface border border-border">
            <button
              onClick={() => setBillingCycle('MONTHLY')}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                billingCycle === 'MONTHLY'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-text-muted hover:text-foreground'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingCycle('YEARLY')}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                billingCycle === 'YEARLY'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-text-muted hover:text-foreground'
              }`}
            >
              <span>Annual</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded-md font-extrabold uppercase bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                Save ~17%
              </span>
            </button>
          </div>
        </div>

        {/* ── 4. 3-TIER PLAN CARDS (MOBILE) ─────────────────────────────────── */}
        <div className="grid grid-cols-1 gap-5">
          {communityTiers.map((tier) => {
            const isCurrent = activePlanCode === tier.code;
            const price = billingCycle === 'YEARLY' ? tier.yearlyPrice : tier.monthlyPrice;
            return (
              <div
                key={tier.code}
                className={`rounded-3xl p-6 flex flex-col justify-between border bg-card transition-all ${
                  isCurrent ? 'border-primary ring-2 ring-primary/20 shadow-lg' : 'border-border'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                        {tier.badge}
                      </span>
                      <h4 className="text-xl font-black text-foreground mt-2">{tier.name}</h4>
                      <p className="text-xs text-text-muted mt-0.5">{tier.subtitle}</p>
                    </div>
                    {isCurrent && (
                      <span className="text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-full">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="my-4 py-3 border-y border-border flex items-baseline gap-1">
                    <span className="text-3xl font-black text-foreground font-mono">
                      ₹{price.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-text-muted">
                      {price === 0 ? '/ forever' : billingCycle === 'YEARLY' ? '/ year' : '/ month'}
                    </span>
                  </div>
                  <ul className="space-y-2 text-xs text-text-secondary mb-4">
                    {tier.included.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                    {tier.excluded.map((item) => (
                      <li key={item} className="flex items-center gap-2 text-text-muted opacity-70 line-through">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  onClick={() => handleSubscribe(tier.code)}
                  disabled={isCurrent || actionLoading !== null}
                  className={`w-full py-3 rounded-xl font-bold text-xs transition-all ${
                    isCurrent
                      ? 'bg-surface border border-border text-text-muted cursor-default'
                      : 'bg-primary text-primary-foreground'
                  }`}
                >
                  {actionLoading === tier.code ? 'Processing...' : isCurrent ? 'Current Plan' : tier.cta}
                </button>
              </div>
            );
          })}
        </div>

        {/* ── 5. FAQS ACCORDION ────────────────────────────────────────────── */}
        <div className="pt-4">
          <div className="mb-4">
            <h3 className="text-base font-black text-foreground">Frequently Asked Questions</h3>
            <p className="text-xs text-text-muted">Got questions about Community plans and member capacity?</p>
          </div>

          <div className="space-y-2.5">
            {[
              {
                question: 'Is Community Free really ₹0 forever?',
                answer:
                  'Yes, Community Free is 100% free forever for up to 50 active members. You can host unlimited pickup sessions, track RSVPs, post announcements, run polls, and share photos with no expiry date and no credit card required.',
              },
              {
                question: 'When should we upgrade to Community Pro?',
                answer:
                  'When your community grows beyond 50 members (up to 250), or when you want to track shared expenses and kitty dues, record friendly match results with live leaderboards, and send automated WhatsApp event broadcasts, Community Pro gives you all these tools for just ₹199/month (or ₹1,990/year).',
              },
              {
                question: 'How is the member capacity limit counted?',
                answer:
                  'Only active members currently part of your community roster count towards your limit. Inactive or removed members do not consume member slots.',
              },
              {
                question: 'How does the Shared Kitty & Expense Splitter work in Community Pro?',
                answer:
                  'Coordinators can log court booking charges, shuttlecock purchases, or refreshments into the community treasury. Athlon automatically calculates per-member contributions and tracks settlement statuses transparently.',
              },
              {
                question: 'Can multiple coordinators manage sessions and announcements?',
                answer:
                  'Yes, Community Free supports up to 2 coordinators, while Community Pro supports up to 5 coordinators with dedicated event scheduling and attendance moderation permissions.',
              },
            ].map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={idx} className="rounded-2xl border border-border bg-card overflow-hidden transition-all">
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full p-4 text-left font-bold text-xs sm:text-sm text-foreground flex justify-between items-center gap-3 hover:bg-surface/50"
                  >
                    <span>{faq.question}</span>
                    <span className="text-text-muted text-xs">{isOpen ? '▲' : '▼'}</span>
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 text-xs text-text-secondary leading-relaxed border-t border-border pt-2.5">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>

    {/* ── DESKTOP VIEW ── */}
    <div className="hidden md:block max-w-7xl mx-auto px-6 lg:px-8 py-6 space-y-6">
      {/* Alerts */}
      {successMessage && (
        <div className="px-4 py-3 rounded-xl bg-primary/10 border border-primary/25 text-primary flex items-center justify-between text-xs font-semibold">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="opacity-70 hover:opacity-100 cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 flex items-center justify-between text-xs font-semibold">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="opacity-70 hover:opacity-100 cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {entitlements?.pendingRequestStatus === 'PENDING' && (
        <div className="px-4 py-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3">
          <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-foreground">Upgrade Request Pending Admin Approval</span>
              <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400">
                Pending
              </span>
            </div>
            <p className="text-xs text-text-muted">
              Requested <strong className="text-foreground">{entitlements.pendingPlanName || 'Community Pro'}</strong> ({entitlements.pendingBillingCycle || 'MONTHLY'}). Your current plan remains active until approved.
            </p>
          </div>
        </div>
      )}

      {/* Workspace Header & 3 Capacity KPI Pods */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-foreground tracking-tight">
                Community Pass &amp; Plans
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  isProActive
                    ? 'bg-primary/12 text-primary'
                    : 'bg-surface text-foreground border border-border/80'
                }`}
              >
                {isProActive ? <Crown className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5 text-primary" />}
                <span>{isProActive ? 'Community Pro Active' : 'Forever Free Tier'}</span>
              </span>
            </div>
            <p className="text-sm text-text-muted mt-1">
              {currentOrganization?.name || 'Community'} — Member roster capacity, pickup sessions, shared expense kitty, and live leaderboards.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center p-1 rounded-xl bg-surface border border-border/80">
              <button
                type="button"
                onClick={() => setBillingCycle('MONTHLY')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  billingCycle === 'MONTHLY'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('YEARLY')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                  billingCycle === 'YEARLY'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                <span>Annual</span>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    billingCycle === 'YEARLY'
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : 'bg-primary/12 text-primary'
                  }`}
                >
                  Save 17%
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => loadData()}
              disabled={isLoading}
              title="Refresh plan status"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface hover:bg-surface-hover border border-border/80 text-xs font-semibold text-text-muted hover:text-foreground transition-colors cursor-pointer disabled:opacity-50"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4 pt-4 border-t border-border/70">
          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5">
            <span className="text-xs font-medium text-text-muted block">Members</span>
            <div className="flex items-baseline gap-1.5 tabular-nums mt-1">
              <span className="text-2xl font-bold text-foreground">{currentMembers}</span>
              <span className="text-xs text-text-muted">/ Unlimited</span>
            </div>
          </div>
          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5">
            <span className="text-xs font-medium text-text-muted block">Sessions</span>
            <div className="flex items-baseline gap-1.5 tabular-nums mt-1">
              <span className="text-2xl font-bold text-foreground">{currentSessions}</span>
              <span className="text-xs text-text-muted">/ {maxSessions < 0 ? 'Unlimited' : maxSessions}</span>
            </div>
          </div>
          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5">
            <span className="text-xs font-medium text-text-muted block">Matches</span>
            <div className="flex items-baseline gap-1.5 tabular-nums mt-1">
              <span className="text-2xl font-bold text-foreground">{currentMatches}</span>
              <span className="text-xs text-text-muted">/ {maxMatches < 0 ? 'Unlimited' : maxMatches}</span>
            </div>
          </div>
          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5">
            <span className="text-xs font-medium text-text-muted block">Feed Posts</span>
            <div className="flex items-baseline gap-1.5 tabular-nums mt-1">
              <span className="text-2xl font-bold text-foreground">{currentFeeds}</span>
              <span className="text-xs text-text-muted">
                / {maxFeeds < 0 ? 'Unlimited' : maxFeeds === 0 ? 'Locked' : maxFeeds}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3-Column Plan Cards Comparison (Free vs Starter vs Pro) */}
      <div className="grid grid-cols-3 gap-5">
        {communityTiers.map((tier) => {
          const isCurrent = activePlanCode === tier.code;
          const price = billingCycle === 'YEARLY' ? tier.yearlyPrice : tier.monthlyPrice;
          return (
            <div
              key={tier.code}
              className={`bg-card rounded-2xl p-6 shadow-xs flex flex-col justify-between border transition-colors ${
                isCurrent
                  ? 'border-primary/60 ring-1 ring-primary/25'
                  : tier.popular
                  ? 'border-primary/40 hover:border-primary/60'
                  : 'border-border/80 hover:border-border'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary">
                      {tier.badge}
                    </span>
                    <h2 className="text-xl font-bold text-foreground mt-2">{tier.name}</h2>
                    <p className="text-xs text-text-muted mt-0.5">{tier.subtitle}</p>
                  </div>
                  {isCurrent && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      Active
                    </span>
                  )}
                </div>

                <div className="my-5 py-4 border-y border-border/70">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-foreground tabular-nums">
                      ₹{price.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-text-muted">
                      {price === 0 ? '/ forever' : billingCycle === 'YEARLY' ? '/ year' : '/ month'}
                    </span>
                  </div>
                </div>

                <ul className="space-y-2 text-xs text-foreground mb-6">
                  {tier.included.map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-primary shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                  {tier.excluded.map((item) => (
                    <li key={item} className="flex items-center gap-2.5 text-text-muted opacity-70 line-through">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleSubscribe(tier.code)}
                disabled={isCurrent || actionLoading !== null}
                className={`w-full py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                  isCurrent
                    ? 'bg-surface border border-border/80 text-text-muted cursor-default'
                    : tier.popular || tier.code === 'COMMUNITY_PRO'
                    ? 'bg-primary text-primary-foreground shadow-xs hover:brightness-105'
                    : 'bg-surface hover:bg-surface-hover border border-border text-foreground'
                }`}
              >
                {actionLoading === tier.code ? 'Processing...' : isCurrent ? 'Current Plan' : tier.cta}
              </button>
            </div>
          );
        })}
      </div>

      {/* FAQs */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-primary" />
            <h3 className="text-base font-bold text-foreground">Frequently Asked Questions</h3>
          </div>
          <span className="text-xs text-text-muted">Plans, capacity &amp; shared treasury</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            {
              question: 'Is Community Free really ₹0 forever?',
              answer:
                'Yes, Community Free is 100% free forever for up to 50 active members. Host unlimited pickup sessions, track RSVPs, post announcements, run polls, and share photos with no expiry date.',
            },
            {
              question: 'When should we upgrade to Community Pro?',
              answer:
                'Upgrade when your group grows beyond 50 members (up to 250), or when you want shared kitty expense tracking, friendly match scoreboards, live leaderboards, and WhatsApp event reminders.',
            },
            {
              question: 'How is the member capacity limit counted?',
              answer:
                'Only active members currently on your community roster count toward your limit. Inactive or removed members do not consume slots.',
            },
            {
              question: 'How does the Shared Kitty & Expense Splitter work?',
              answer:
                'Coordinators log court charges, shuttlecocks, or refreshments into the community treasury. Athlon calculates per-member splits and tracks settlement status transparently.',
            },
            {
              question: 'Can multiple coordinators manage sessions and posts?',
              answer:
                'Yes — Community Free includes 2 coordinator logins, while Community Pro supports up to 5 coordinators with session scheduling and attendance moderation permissions.',
            },
          ].map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={faq.question}
                onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                className="border border-border/70 rounded-xl p-4 bg-surface/50 hover:bg-surface/80 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-3 text-xs font-semibold text-foreground">
                  <span>{faq.question}</span>
                  <span className="text-text-muted shrink-0">{isOpen ? '−' : '+'}</span>
                </div>
                {isOpen && (
                  <p className="text-xs text-text-muted mt-2 leading-relaxed">{faq.answer}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
    </>
  );
}
