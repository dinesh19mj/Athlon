'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Trophy,
  Zap,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  CreditCard,
  History,
  Layers,
  Users,
  Award,
  Tv,
  Coins,
  RefreshCw,
  ExternalLink,
  PlusCircle,
  ChevronRight,
  Clock,
  Crown,
  Gavel,
  Info,
  LayoutGrid,
  List,
  GalleryHorizontalEnd,
  ArrowRight,
  Check,
  X,
} from 'lucide-react';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { useOrganizerEntitlementsStore } from '@/store/useOrganizerEntitlementsStore';
import {
  OrganizerSubscriptionService,
  OrganizerCreditWallet,
  TournamentSubscriptionPlan,
  CreditTransaction
} from '@/lib/api/organizerSubscription';

export default function OrganizerSubscriptionPage() {
  const params = useParams();
  const router = useRouter();
  const orgIdParam = (params?.orgId as string) || '';
  const { organizations, getActiveOrganization } = useWorkspaceStore();
  const activeOrg = getActiveOrganization();
  const { refreshWallet } = useOrganizerEntitlementsStore();

  const [loading, setLoading] = useState(true);
  const [wallet, setWallet] = useState<OrganizerCreditWallet | null>(null);
  const [plans, setPlans] = useState<TournamentSubscriptionPlan[]>([]);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [purchasingPlanCode, setPurchasingPlanCode] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'packages' | 'history'>('packages');
  const [mobileLayout, setMobileLayout] = useState<'scroll' | 'grid' | 'list'>('scroll');
  const [planDetailsModal, setPlanDetailsModal] = useState<TournamentSubscriptionPlan | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const orgUuid = activeOrg?.id || orgIdParam;

  useEffect(() => {
    loadSubscriptionData();
  }, [orgUuid]);

  const loadSubscriptionData = async () => {
    try {
      setLoading(true);
      const [plansRes, walletRes] = await Promise.all([
        OrganizerSubscriptionService.getPlans().catch(() => ({ data: [] })),
        OrganizerSubscriptionService.getWallet(orgUuid).catch(() => ({ data: null }))
      ]);

      if (plansRes.data) {
        setPlans(plansRes.data);
      }
      if (walletRes.data) {
        setWallet(walletRes.data);
        if (walletRes.data.organizationId) {
          const txRes = await OrganizerSubscriptionService.getTransactions(walletRes.data.organizationId, 0, 15).catch(() => ({ data: { content: [] } }));
          setTransactions(txRes.data?.content || []);
        }
      }
    } catch (err: any) {
      console.error('Error loading organizer subscription data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSimulatePurchase = async (plan: TournamentSubscriptionPlan) => {
    if (!wallet?.organizationId) return;
    try {
      setPurchasingPlanCode(plan.planCode);
      setNotification(null);

      const isAuctionPlan = plan.planCode?.toUpperCase() === 'TOURNAMENT_AUCTION';
      const creditType = isAuctionPlan ? 'AUCTION_ACTIVATION_CREDIT' : 'TOURNAMENT_CREDIT';
      const qty = isAuctionPlan ? (plan.includedAuctionCredits || 1) : (plan.tournamentCredits || 1);

      await OrganizerSubscriptionService.topupCredits({
        organizationId: wallet.organizationId,
        creditType,
        quantity: qty,
        sourceType: 'PACKAGE_PURCHASE',
        targetTierCode: plan.planCode,
        validityDays: plan.validityDays ?? -1,
        notes: `Purchased ${plan.name} (₹${plan.packagePrice?.toLocaleString('en-IN')}, No Month Limit)`
      });

      setNotification({
        type: 'success',
        message: `Purchase request for ${plan.name} (₹${plan.packagePrice?.toLocaleString('en-IN')}) submitted for Admin Approval! Your pass will activate once verified.`
      });

      // Refresh wallet & transactions + global entitlements store
      await Promise.all([loadSubscriptionData(), refreshWallet(orgUuid)]);
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err.message || 'Failed to complete credit purchase. Please try again.'
      });
    } finally {
      setPurchasingPlanCode(null);
    }
  };

  const handlePurchaseAuctionAddon = async () => {
    if (!wallet?.organizationId) return;
    try {
      setPurchasingPlanCode('AUCTION_ADDON');
      setNotification(null);

      await OrganizerSubscriptionService.topupCredits({
        organizationId: wallet.organizationId,
        creditType: 'AUCTION_ACTIVATION_CREDIT',
        quantity: 1,
        sourceType: 'PACKAGE_PURCHASE',
        targetTierCode: 'TOURNAMENT_AUCTION',
        validityDays: -1,
        notes: 'Purchased Auction Plan — Standalone Player Auction (₹499, No Month Limit)'
      });

      setNotification({
        type: 'success',
        message: 'Auction Activation Pass request submitted for Admin Approval! Pass will be activated once verified by administrator.'
      });

      await Promise.all([loadSubscriptionData(), refreshWallet(orgUuid)]);
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err.message || 'Failed to complete auction credit purchase.'
      });
    } finally {
      setPurchasingPlanCode(null);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-20">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md) — CLEAN COMPACT REDESIGN
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden px-4 pt-4 pb-24 space-y-4">
        {/* ── Compact Header & Active Plan Card ────────────────────────────── */}
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
          <div className="p-4 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-black tracking-tight text-foreground truncate">
                  Tournament Wallet
                </h1>
                <p className="text-[11px] text-foreground/60 truncate">
                  Credits, plans &amp; auction passes
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => loadSubscriptionData()}
                className="w-9 h-9 rounded-xl bg-surface border border-border hover:bg-muted text-foreground/70 hover:text-foreground flex items-center justify-center active:scale-95 transition cursor-pointer"
                title="Refresh Balance"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-primary' : ''}`} />
              </button>
              <Link
                href={`/org/${orgIdParam}/tournaments/create`}
                className="px-3 h-9 rounded-xl text-xs font-bold bg-primary text-primary-foreground flex items-center gap-1 active:scale-95 transition whitespace-nowrap"
              >
                <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Host</span>
              </Link>
            </div>
          </div>

          <div className="px-4 py-2.5 bg-surface/60 border-t border-border flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  wallet?.activeTierCode && wallet.activeTierCode !== 'NONE'
                    ? 'bg-emerald-500'
                    : 'bg-amber-500'
                }`}
              />
              <span className="text-[10px] font-bold uppercase tracking-wider text-foreground/60 shrink-0">
                Plan:
              </span>
              <span className="text-xs font-extrabold text-foreground truncate">
                {wallet?.activeTierName || 'No Active Plan'}
              </span>
            </div>
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-card border border-border text-foreground/80 shrink-0">
              No Expiry
            </span>
          </div>
        </div>

        {/* ── Notification Toast ───────────────────────────────────────────── */}
        {notification && (
          <div
            className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2.5 text-xs ${
              notification.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-destructive/10 border-destructive/30 text-destructive'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {notification.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span className="font-semibold leading-snug">{notification.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="p-1 opacity-70 hover:opacity-100 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ── Pending Admin Approval Banner ────────────────────────────────── */}
        {wallet?.pendingRequestStatus === 'PENDING' && (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                </div>
                <span className="font-bold text-xs text-foreground truncate">
                  Pending Admin Approval
                </span>
              </div>
              <span className="text-[9.5px] uppercase font-black px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 whitespace-nowrap shrink-0">
                Pending
              </span>
            </div>
            <p className="text-[11px] text-foreground/75 leading-relaxed">
              Requested <strong className="text-foreground">{wallet.pendingTierName || wallet.pendingTierCode || 'Credits'}</strong> ({wallet.pendingAmount ? `₹${wallet.pendingAmount.toLocaleString('en-IN')}` : 'Top-Up'}). Credits will be added once approved by Admin.
            </p>
          </div>
        )}

        {/* ── Compact 2-Column Credits Grid ────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-foreground/60">
                Tournaments
              </span>
              <Trophy className="w-3.5 h-3.5 text-primary" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black font-mono text-foreground">
                {wallet?.tournamentCreditsAvailable ?? 0}
              </span>
              <span className="text-[10px] text-foreground/60 font-medium">credits</span>
            </div>
            <p className="text-[10px] text-foreground/55 truncate">
              Drafts: {wallet?.tournamentCreditsReserved ?? 0} · Free
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-foreground/60">
                Auctions
              </span>
              <Zap className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black font-mono text-foreground">
                {wallet?.auctionCreditsAvailable ?? 0}
              </span>
              <span className="text-[10px] text-foreground/60 font-medium">passes</span>
            </div>
            <button
              type="button"
              onClick={handlePurchaseAuctionAddon}
              disabled={purchasingPlanCode === 'AUCTION_ADDON'}
              className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
            >
              + Top Up (₹499)
            </button>
          </div>
        </div>

        {/* ── Segmented Tab Switcher ───────────────────────────────────────── */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-card border border-border gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('packages')}
            className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'packages'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-foreground/65 hover:text-foreground'
            }`}
          >
            <Coins className="w-3.5 h-3.5" />
            <span>Plans &amp; Credits</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'text-foreground/65 hover:text-foreground'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>History ({transactions.length})</span>
          </button>
        </div>

        {/* ── TAB 1: PLANS & PACKAGES (Matching Subscription Page Design) ──── */}
        {activeTab === 'packages' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-black text-foreground">Available Plans</h2>
                <p className="text-[11px] text-foreground/60">One-time packs · No month limit</p>
              </div>
              <div className="inline-flex items-center p-0.5 rounded-xl bg-card border border-border gap-0.5 shrink-0">
                {([
                  { key: 'scroll' as const, Icon: GalleryHorizontalEnd, label: 'Scroll view' },
                  { key: 'grid' as const, Icon: LayoutGrid, label: 'Grid view' },
                  { key: 'list' as const, Icon: List, label: 'List view' },
                ]).map(({ key, Icon, label }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMobileLayout(key)}
                    aria-label={label}
                    className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                      mobileLayout === key
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-foreground/60 hover:text-foreground'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const getCardPalette = (plan: TournamentSubscriptionPlan) => {
                const code = (plan.planCode || '').toUpperCase();
                if (code.includes('PRO')) {
                  return {
                    isDarkHero: true,
                    cardBorder: 'border-primary/45 shadow-[0_14px_34px_-10px_var(--athlon-primary-glow,rgba(249,115,22,0.35))]',
                    heroBg: 'bg-gradient-to-br from-zinc-900 via-neutral-900 to-stone-900 text-white',
                    orbClass: 'bg-primary/40',
                    iconBg: 'bg-primary text-primary-foreground shadow-md shadow-primary/30',
                    priceText: 'text-white',
                    unitText: 'text-zinc-200',
                    unitStyle: { color: 'rgba(255, 255, 255, 0.82)' } as React.CSSProperties,
                    titleStyle: { color: '#ffffff' } as React.CSSProperties,
                    badgeClass: 'bg-amber-400/20 text-amber-200 border border-amber-300/35',
                    badgeStyle: { color: '#fde68a', backgroundColor: 'rgba(251, 191, 36, 0.18)', borderColor: 'rgba(253, 230, 138, 0.35)' } as React.CSSProperties,
                    ctaClass: 'bg-primary text-primary-foreground shadow-md shadow-primary/25 hover:opacity-95',
                    Icon: Crown,
                  };
                }
                if (code.includes('AUCTION')) {
                  return {
                    isDarkHero: true,
                    cardBorder: 'border-amber-500/45 shadow-[0_14px_30px_-10px_rgba(245,158,11,0.3)]',
                    heroBg: 'bg-gradient-to-br from-amber-950 via-stone-900 to-zinc-900 text-white',
                    orbClass: 'bg-amber-400/35',
                    iconBg: 'bg-amber-500 text-black shadow-md shadow-amber-500/30',
                    priceText: 'text-white',
                    unitText: 'text-amber-100',
                    unitStyle: { color: 'rgba(254, 243, 199, 0.85)' } as React.CSSProperties,
                    titleStyle: { color: '#ffffff' } as React.CSSProperties,
                    badgeClass: 'bg-amber-400/20 text-amber-200 border border-amber-300/35',
                    badgeStyle: { color: '#fde68a', backgroundColor: 'rgba(251, 191, 36, 0.18)', borderColor: 'rgba(253, 230, 138, 0.35)' } as React.CSSProperties,
                    ctaClass: 'bg-amber-500 text-black shadow-md shadow-amber-500/25 hover:opacity-95',
                    Icon: Gavel,
                  };
                }
                return {
                  isDarkHero: false,
                  cardBorder: 'border-primary/25 shadow-[0_12px_28px_-10px_var(--athlon-primary-glow,rgba(249,115,22,0.18))]',
                  heroBg: 'bg-gradient-to-br from-primary/14 via-primary/5 to-transparent text-foreground',
                  orbClass: 'bg-primary/25',
                  iconBg: 'bg-primary text-primary-foreground shadow-md shadow-primary/25',
                  priceText: 'text-foreground',
                  unitText: 'text-foreground/60',
                  unitStyle: undefined,
                  titleStyle: undefined,
                  badgeClass: 'bg-primary/15 text-primary border border-primary/30',
                  badgeStyle: undefined,
                  ctaClass: 'bg-foreground text-background shadow-md',
                  Icon: Zap,
                };
              };

              const getPlanQuotas = (plan: TournamentSubscriptionPlan) => {
                const isAuctionOnly = plan.planCode === 'TOURNAMENT_AUCTION';
                const isPro = plan.planCode === 'TOURNAMENT_PRO';
                if (isAuctionOnly) {
                  return [
                    { label: 'Scope', value: '1 Sport' },
                    { label: 'Module', value: 'Auction Only' },
                  ];
                }
                return [
                  { label: 'Events', value: isPro ? '1 Event + Auction' : '1 Tournament' },
                  { label: 'Validity', value: 'No Limit' },
                ];
              };

              if (mobileLayout === 'grid') {
                return (
                  <div className="grid grid-cols-2 gap-3">
                    {plans.map((plan) => {
                      const isCurrent = wallet?.activeTierCode === plan.planCode;
                      const isPopular = plan.planCode === 'TOURNAMENT_PRO';
                      const isPending = wallet?.pendingRequestStatus === 'PENDING' && wallet?.pendingTierCode === plan.planCode;
                      const pal = getCardPalette(plan);
                      const TierIcon = pal.Icon;
                      const quotas = getPlanQuotas(plan);

                      return (
                        <div
                          key={`grid-${plan.planId}`}
                          className={`rounded-[26px] border bg-card flex flex-col justify-between overflow-hidden transition-all ${
                            isCurrent ? 'border-2 border-emerald-500' : pal.cardBorder
                          }`}
                        >
                          <div className={`relative p-3.5 pb-3 overflow-hidden ${pal.heroBg}`}>
                            <div className={`absolute -top-6 -right-6 w-20 h-20 rounded-full blur-2xl pointer-events-none ${pal.orbClass}`} />
                            <div className="relative z-10 space-y-2.5">
                              <div className="flex items-center justify-between gap-1">
                                <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${pal.iconBg}`}>
                                  <TierIcon className="w-3.5 h-3.5" />
                                </div>
                                {isCurrent ? (
                                  <span className="px-2 py-0.5 rounded-full text-[8px] font-black uppercase bg-emerald-500 text-white">
                                    Active
                                  </span>
                                ) : isPopular ? (
                                  <span style={pal.badgeStyle} className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase ${pal.badgeClass}`}>
                                    Popular
                                  </span>
                                ) : null}
                              </div>
                              <div>
                                <h3 style={pal.titleStyle} className={`text-[13.5px] font-black tracking-tight leading-tight truncate ${pal.priceText}`}>
                                  {plan.name}
                                </h3>
                                <div className="flex items-baseline gap-0.5 mt-1">
                                  <span style={pal.titleStyle} className={`text-xl font-black font-mono tracking-tight ${pal.priceText}`}>
                                    ₹{plan.packagePrice?.toLocaleString('en-IN') ?? 0}
                                  </span>
                                  <span style={pal.unitStyle} className={`text-[9.5px] font-semibold ${pal.unitText}`}>
                                    /event
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="p-3 pt-2.5 flex-1 flex flex-col justify-between gap-2.5 bg-card">
                            <div className="flex flex-wrap gap-1">
                              {quotas.map((q, idx) => (
                                <span
                                  key={idx}
                                  className="text-[9.5px] font-bold px-2 py-0.5 rounded-lg bg-surface border border-border/70 text-foreground/85 truncate max-w-full"
                                >
                                  {q.value}
                                </span>
                              ))}
                            </div>

                            <div className="space-y-1.5">
                              <button
                                type="button"
                                onClick={() => setPlanDetailsModal(plan)}
                                className="w-full py-1.5 px-2 rounded-xl bg-surface border border-border/80 text-[10.5px] font-bold text-foreground hover:border-primary/40 flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer"
                              >
                                <Info className="w-3 h-3 text-primary" />
                                <span>Details</span>
                              </button>

                              {isPending ? (
                                <div className="w-full py-2 px-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[10px] font-black text-center">
                                  Pending
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={purchasingPlanCode === plan.planCode}
                                  onClick={() => handleSimulatePurchase(plan)}
                                  className={`w-full py-2 px-2 rounded-xl text-[10.5px] font-black flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer disabled:opacity-60 ${pal.ctaClass}`}
                                >
                                  <span>{purchasingPlanCode === plan.planCode ? '...' : 'Buy'}</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              }

              if (mobileLayout === 'list') {
                return (
                  <div className="space-y-3.5">
                    {plans.map((plan) => {
                      const isCurrent = wallet?.activeTierCode === plan.planCode;
                      const isPopular = plan.planCode === 'TOURNAMENT_PRO';
                      const isPending = wallet?.pendingRequestStatus === 'PENDING' && wallet?.pendingTierCode === plan.planCode;
                      const pal = getCardPalette(plan);
                      const TierIcon = pal.Icon;
                      const quotas = getPlanQuotas(plan);

                      return (
                        <div
                          key={`list-${plan.planId}`}
                          className={`rounded-[26px] border bg-card overflow-hidden transition-all ${
                            isCurrent ? 'border-2 border-emerald-500' : pal.cardBorder
                          }`}
                        >
                          <div className={`relative px-4 py-3.5 overflow-hidden flex items-center justify-between gap-3 ${pal.heroBg}`}>
                            <div className={`absolute -top-8 -right-8 w-28 h-28 rounded-full blur-2xl pointer-events-none ${pal.orbClass}`} />
                            <div className="relative z-10 flex items-center gap-3 min-w-0">
                              <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${pal.iconBg}`}>
                                <TierIcon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <h3 style={pal.titleStyle} className={`text-base font-black tracking-tight truncate ${pal.priceText}`}>
                                    {plan.name}
                                  </h3>
                                  {isCurrent ? (
                                    <span className="px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase bg-emerald-500 text-white">
                                      Active
                                    </span>
                                  ) : isPopular ? (
                                    <span style={pal.badgeStyle} className={`px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase ${pal.badgeClass}`}>
                                      Popular
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                            <div className="relative z-10 text-right shrink-0">
                              <div style={pal.titleStyle} className={`text-xl font-black font-mono leading-none ${pal.priceText}`}>
                                ₹{plan.packagePrice?.toLocaleString('en-IN') ?? 0}
                              </div>
                              <span style={pal.unitStyle} className={`text-[10px] font-semibold block mt-0.5 ${pal.unitText}`}>
                                One-Time
                              </span>
                            </div>
                          </div>

                          <div className="p-3.5 space-y-3 bg-card">
                            <div className="flex items-center divide-x divide-border/70 rounded-2xl bg-surface/80 border border-border/70 py-2">
                              {quotas.map((q, idx) => (
                                <div key={idx} className="flex-1 text-center px-2">
                                  <div className="text-xs font-black text-foreground truncate">{q.value}</div>
                                  <div className="text-[8.5px] font-bold uppercase tracking-wider text-foreground/60">
                                    {q.label}
                                  </div>
                                </div>
                              ))}
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPlanDetailsModal(plan)}
                                className="px-3.5 py-2.5 rounded-xl bg-surface border border-border/80 text-xs font-bold text-foreground hover:border-primary/40 flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                              >
                                <Info className="w-3.5 h-3.5 text-primary" />
                                <span>Details</span>
                              </button>

                              {isPending ? (
                                <div className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-black flex items-center justify-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5" />
                                  <span>Pending</span>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={purchasingPlanCode === plan.planCode}
                                  onClick={() => handleSimulatePurchase(plan)}
                                  className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-60 ${pal.ctaClass}`}
                                >
                                  <span>{purchasingPlanCode === plan.planCode ? 'Processing...' : `Buy ${plan.name}`}</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              }

              // Default: Horizontal Scrollable Stylish Membership Cards
              return (
                <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory pb-3 -mx-4 px-4 hide-scrollbar">
                  {plans.map((plan) => {
                    const isCurrent = wallet?.activeTierCode === plan.planCode;
                    const isPopular = plan.planCode === 'TOURNAMENT_PRO';
                    const isPending = wallet?.pendingRequestStatus === 'PENDING' && wallet?.pendingTierCode === plan.planCode;
                    const pal = getCardPalette(plan);
                    const TierIcon = pal.Icon;
                    const quotas = getPlanQuotas(plan);

                    return (
                      <div
                        key={`scroll-${plan.planId}`}
                        className={`snap-center shrink-0 w-[83%] max-w-[315px] rounded-[28px] border bg-card flex flex-col justify-between overflow-hidden transition-all ${
                          isCurrent ? 'border-2 border-emerald-500' : pal.cardBorder
                        }`}
                      >
                        <div className={`relative p-5 pb-4.5 overflow-hidden ${pal.heroBg}`}>
                          <div className={`absolute -top-10 -right-10 w-32 h-32 rounded-full blur-2xl pointer-events-none ${pal.orbClass}`} />
                          <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.12] to-transparent pointer-events-none" />

                          <div className="relative z-10 space-y-4">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${pal.iconBg}`}>
                                  <TierIcon className="w-4 h-4" />
                                </div>
                                <h3 style={pal.titleStyle} className={`text-lg font-black tracking-tight leading-tight truncate ${pal.priceText}`}>
                                  {plan.name}
                                </h3>
                              </div>

                              {isCurrent ? (
                                <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase bg-emerald-500 text-white">
                                  <CheckCircle2 className="w-2.5 h-2.5" /> Active
                                </span>
                              ) : isPopular ? (
                                <span style={pal.badgeStyle} className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider backdrop-blur-md ${pal.badgeClass}`}>
                                  <Crown className="w-2.5 h-2.5" /> Popular
                                </span>
                              ) : null}
                            </div>

                            <div className="flex items-end justify-between gap-2">
                              <div className="flex items-baseline gap-1">
                                <span style={pal.titleStyle} className={`text-3xl font-black font-mono tracking-tight leading-none ${pal.priceText}`}>
                                  ₹{plan.packagePrice?.toLocaleString('en-IN') ?? 0}
                                </span>
                                <span style={pal.unitStyle} className={`text-xs font-bold ${pal.unitText}`}>
                                  One-Time
                                </span>
                              </div>

                              <span
                                style={
                                  pal.isDarkHero
                                    ? { color: '#6ee7b7', backgroundColor: 'rgba(16, 185, 129, 0.18)', borderColor: 'rgba(110, 231, 183, 0.35)' }
                                    : undefined
                                }
                                className={`text-[9.5px] font-extrabold px-2.5 py-1 rounded-full border ${
                                  pal.isDarkHero
                                    ? 'text-emerald-300'
                                    : 'bg-emerald-500/12 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                                }`}
                              >
                                No Expiry
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="p-4 space-y-3.5 bg-card">
                          <div className="flex items-center divide-x divide-border/70 rounded-2xl bg-surface/80 border border-border/70 py-2.5">
                            {quotas.map((q, idx) => (
                              <div key={idx} className="flex-1 text-center px-2">
                                <div className="text-xs font-black text-foreground truncate">{q.value}</div>
                                <div className="text-[9px] font-bold uppercase tracking-wider text-foreground/60 mt-0.5">
                                  {q.label}
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPlanDetailsModal(plan)}
                              className="px-3.5 py-2.5 rounded-xl bg-surface border border-border/80 text-xs font-bold text-foreground hover:border-primary/40 flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                            >
                              <Info className="w-3.5 h-3.5 text-primary" />
                              <span>Details</span>
                            </button>

                            {isPending ? (
                              <div className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-black flex items-center justify-center gap-1.5">
                                <Clock className="w-3.5 h-3.5" />
                                <span>Pending</span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={purchasingPlanCode === plan.planCode}
                                onClick={() => handleSimulatePurchase(plan)}
                                className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-60 ${pal.ctaClass}`}
                              >
                                <span>{purchasingPlanCode === plan.planCode ? 'Processing...' : 'Choose Plan'}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* ── TAB 2: COMPACT MOBILE CREDIT HISTORY ─────────────────────────── */}
        {activeTab === 'history' && (
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border/70 flex items-center justify-between">
              <span className="text-xs font-black text-foreground">Credit Ledger</span>
              <span className="text-[10.5px] font-bold text-foreground/55">{transactions.length} records</span>
            </div>
            {transactions.length === 0 ? (
              <div className="py-10 px-4 text-center text-foreground/55 space-y-1.5">
                <History className="w-7 h-7 mx-auto opacity-35" />
                <p className="text-xs font-bold text-foreground/75">No transactions yet</p>
                <p className="text-[11px]">Purchased packs and tournament credits will appear here.</p>
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {transactions.map((tx) => {
                  const isPositive = tx.amount > 0;
                  return (
                    <div key={tx.transactionId} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-foreground truncate">{tx.transactionType}</p>
                        <p className="text-[10.5px] text-foreground/60 truncate">
                          {tx.notes || tx.creditType.replace(/_/g, ' ')}
                        </p>
                        <p className="text-[9.5px] font-mono text-foreground/45 mt-0.5">
                          {new Date(tx.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <span
                        className={`text-sm font-black font-mono shrink-0 ${
                          isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground/80'
                        }`}
                      >
                        {isPositive ? `+${tx.amount}` : tx.amount}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── Plan Details Modal ───────────────────────────────────────────── */}
        {planDetailsModal && (() => {
          const plan = planDetailsModal;
          const isPro = plan.planCode === 'TOURNAMENT_PRO';
          const isAuctionOnly = plan.planCode === 'TOURNAMENT_AUCTION';
          const features = isAuctionOnly
            ? [
                'Single sport · No expiry / no month limit',
                'Dedicated standalone Player Auction module',
                'Team purses, live bidding & squad CSV export',
                'Pausing & multi-session auctions included',
              ]
            : [
                'Single sport · No expiry / no month limit',
                isPro ? '1 Tournament or Championship with Auction' : '1 Complete Tournament',
                'Full access to all tournament modules',
                'Unlimited players, categories, courts & officials',
                ...(isPro ? ['Team Championship & Live Player Auction included'] : []),
              ];

          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 dark:bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
              onClick={() => setPlanDetailsModal(null)}
            >
              <div
                className="bg-card border border-border rounded-3xl w-full max-w-[380px] max-h-[85vh] overflow-y-auto shadow-2xl text-foreground animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-4 border-b border-border/70">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Plan Details</p>
                    <h3 className="text-base font-black text-foreground truncate">{plan.name}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPlanDetailsModal(null)}
                    className="w-8 h-8 rounded-full bg-surface hover:bg-muted border border-border flex items-center justify-center text-foreground/60 hover:text-foreground cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <div className="flex items-baseline justify-between gap-2 p-3.5 rounded-2xl bg-surface border border-border">
                    <span className="text-xs font-semibold text-foreground/65">One-Time Price</span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-black font-mono text-foreground">
                        ₹{plan.packagePrice?.toLocaleString('en-IN') ?? 0}
                      </span>
                      <span className="text-xs font-semibold text-foreground/60">· No Expiry</span>
                    </div>
                  </div>

                  <ul className="space-y-2 text-xs">
                    {features.map((feat, i) => (
                      <li key={i} className="flex items-center gap-2.5 text-foreground/90 font-medium">
                        <div className="w-4 h-4 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5" />
                        </div>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    disabled={purchasingPlanCode === plan.planCode}
                    onClick={() => {
                      setPlanDetailsModal(null);
                      handleSimulatePurchase(plan);
                    }}
                    className="w-full py-2.5 rounded-xl bg-primary hover:opacity-90 text-primary-foreground text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <span>Buy {plan.name} (₹{plan.packagePrice?.toLocaleString('en-IN')})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (md and above) — REDESIGNED
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block max-w-7xl mx-auto px-6 lg:px-8 py-6 space-y-6 animate-in fade-in duration-300">
        {/* Streamlined Header & 3 Wallet Pods */}
        <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-start justify-between gap-6">
            <div className="space-y-1 max-w-2xl">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-bold text-foreground tracking-tight">
                  Subscription &amp; Credit Wallet
                </h1>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  {wallet?.activeTierName || 'No Active Plan'}
                </span>
              </div>
              <p className="text-xs text-text-muted leading-relaxed">
                Manage tournament publication credits, live auction passes, and tier limits.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href={`/org/${orgIdParam}/organizer/auction`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-semibold hover:bg-amber-500/25 active:scale-95 transition-all"
              >
                <Zap className="w-4 h-4" />
                <span>Player Auction Module</span>
              </Link>
              <Link
                href={`/org/${orgIdParam}/tournaments/create`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold shadow-xs hover:opacity-90 active:scale-95 transition-all"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Host Tournament</span>
              </Link>
            </div>
          </div>

          {/* 3 Wallet Pods */}
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/70">
            {/* Pod 1: Tournament Credits */}
            <div className="p-4 rounded-xl bg-surface/60 border border-border/70 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-semibold text-text-muted block">
                    Tournament Credits
                  </span>
                  <div className="text-3xl font-extrabold text-foreground tabular-nums">
                    {wallet?.tournamentCreditsAvailable ?? 0}
                  </div>
                  <span className="text-[11px] text-text-muted block">
                    1 credit = 1 published tournament
                  </span>
                </div>
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Trophy className="w-4 h-4" />
                </div>
              </div>
              <div className="pt-2.5 border-t border-border/60 flex items-center justify-between text-[11px] text-text-muted">
                <span>Reserved in drafts: {wallet?.tournamentCreditsReserved ?? 0}</span>
                <span className="text-primary font-semibold">Drafts cost ₹0</span>
              </div>
            </div>

            {/* Pod 2: Live Auction Activations */}
            <div className="p-4 rounded-xl bg-surface/60 border border-border/70 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-semibold text-text-muted block">
                    Live Auction Passes
                  </span>
                  <div className="text-3xl font-extrabold text-foreground tabular-nums">
                    {wallet?.auctionCreditsAvailable ?? 0}
                  </div>
                  <span className="text-[11px] text-text-muted block">
                    1 pass = full auction event
                  </span>
                </div>
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
              </div>
              <div className="pt-2.5 border-t border-border/60 flex items-center justify-between text-[11px] text-text-muted">
                <span>Multi-session: Free</span>
                <button
                  type="button"
                  onClick={handlePurchaseAuctionAddon}
                  disabled={purchasingPlanCode === 'AUCTION_ADDON'}
                  className="text-amber-600 dark:text-amber-400 hover:underline font-semibold cursor-pointer"
                >
                  + Top Up (₹499)
                </button>
              </div>
            </div>

            {/* Pod 3: Active Tier & Limits */}
            <div className="p-4 rounded-xl bg-surface/60 border border-border/70 flex flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-semibold text-text-muted block">
                    Active Tier
                  </span>
                  <div className="text-2xl font-extrabold text-foreground">
                    {wallet?.activeTierName || 'No Active Plan'}
                  </div>
                  <span className="text-[11px] text-text-muted block">
                    Single sport · No month limit
                  </span>
                </div>
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
              </div>
              <div className="pt-2.5 border-t border-border/60 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-text-muted">
                <span>Players: <strong className="text-foreground">{(wallet?.tierLimits?.MAX_PARTICIPANTS ?? -1) < 0 ? 'Unlimited' : wallet?.tierLimits?.MAX_PARTICIPANTS}</strong></span>
                <span>Categories: <strong className="text-foreground">{(wallet?.tierLimits?.MAX_CATEGORIES ?? -1) < 0 ? 'Unlimited' : wallet?.tierLimits?.MAX_CATEGORIES}</strong></span>
                <span>Courts: <strong className="text-foreground">{(wallet?.tierLimits?.MAX_COURTS ?? -1) < 0 ? 'Unlimited' : wallet?.tierLimits?.MAX_COURTS}</strong></span>
                <span>Officials: <strong className="text-foreground">{(wallet?.tierLimits?.MAX_OFFICIALS ?? -1) < 0 ? 'Unlimited' : wallet?.tierLimits?.MAX_OFFICIALS}</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Notification Alert */}
        {notification && (
          <div
            className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
              notification.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:text-emerald-400'
                : 'bg-error/10 border-error/25 text-error'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {notification.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span className="text-xs font-semibold">{notification.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="text-xs font-semibold opacity-70 hover:opacity-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Pending Admin Approval Banner */}
        {wallet?.pendingRequestStatus === 'PENDING' && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3">
            <Clock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-foreground">Top-Up Request Pending Approval</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  Pending
                </span>
              </div>
              <p className="text-xs text-text-muted leading-relaxed">
                Your request for <strong className="text-foreground">{wallet.pendingTierName || wallet.pendingTierCode || 'Credits'}</strong> ({wallet.pendingAmount ? `₹${wallet.pendingAmount.toLocaleString('en-IN')}` : 'Top-Up'}) is awaiting admin verification.
              </p>
            </div>
          </div>
        )}

        {/* Segmented Navigation Tabs */}
        <div className="inline-flex items-center gap-1 p-1.5 rounded-2xl bg-card border border-border/80 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab('packages')}
            className={`px-4 py-2 rounded-xl text-xs transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'packages'
                ? 'bg-primary/12 text-primary font-semibold'
                : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
            }`}
          >
            <Coins className="w-4 h-4" />
            <span>Credit Packages &amp; Add-ons</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-xl text-xs transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'history'
                ? 'bg-primary/12 text-primary font-semibold'
                : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
            }`}
          >
            <History className="w-4 h-4" />
            <span>Credit Ledger ({transactions.length})</span>
          </button>
        </div>

        {/* TAB 1: PACKAGES & ADD-ONS */}
        {activeTab === 'packages' && (
          <div className="space-y-5">
            <div className={`grid grid-cols-1 gap-5 ${plans.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
              {plans.map((plan) => {
                const isCurrentTier = wallet?.activeTierCode === plan.planCode;
                const isPro = plan.planCode === 'TOURNAMENT_PRO';
                const isAuctionOnly = plan.planCode === 'TOURNAMENT_AUCTION';

                return (
                  <div
                    key={plan.planId}
                    className={`rounded-2xl p-5 bg-card border transition-all flex flex-col justify-between shadow-xs ${
                      isPro
                        ? 'border-primary/45 ring-1 ring-primary/20'
                        : isAuctionOnly
                        ? 'border-amber-500/40 hover:border-amber-500/60'
                        : 'border-border/80 hover:border-primary/35'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                          {plan.planCode.replace('TOURNAMENT_', '')}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {isPro && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/12 text-primary border border-primary/25">
                              Popular
                            </span>
                          )}
                          {isAuctionOnly && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                              Auction Only
                            </span>
                          )}
                          {isCurrentTier && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              Current
                            </span>
                          )}
                        </div>
                      </div>

                      <h3 className="text-lg font-bold text-foreground">{plan.name}</h3>
                      <p className="text-xs text-text-muted mt-1 mb-4 min-h-[36px] leading-relaxed">
                        {plan.description}
                      </p>

                      <div className="flex items-baseline gap-1.5 mb-4">
                        <span className="text-3xl font-extrabold text-foreground tabular-nums">
                          ₹{plan.packagePrice?.toLocaleString('en-IN') ?? '0'}
                        </span>
                        <span className="text-xs text-text-muted font-medium">
                          · One-Time · No Month Limit
                        </span>
                      </div>

                      {/* Highlights */}
                      <div className="p-3 rounded-xl bg-surface/60 border border-border/70 mb-4 space-y-1.5">
                        {!isAuctionOnly && (
                          <div className="text-xs font-semibold text-primary flex items-center gap-1.5">
                            <Trophy className="w-3.5 h-3.5 shrink-0" />
                            <span>{isPro ? '1 Tournament or Championship' : '1 Complete Tournament'}</span>
                          </div>
                        )}
                        {plan.includedAuctionCredits > 0 && (
                          <div className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                            <Zap className="w-3.5 h-3.5 shrink-0" />
                            <span>{isAuctionOnly ? 'Standalone Player Auction Module' : 'Live Player Auction Included'}</span>
                          </div>
                        )}
                      </div>

                      {/* Limit Ceilings */}
                      <div className="space-y-2 mb-5 text-xs text-foreground/80">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span><strong>Single Sport</strong> · No Expiry</span>
                        </div>
                        {isAuctionOnly ? (
                          <>
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              <span>Dedicated Player Auction Module Only</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                              <span>Team Purses, Live Bidding &amp; CSV Squad Export</span>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span>Full access to <strong>all tournament modules</strong></span>
                            </div>
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span>Unlimited participants, categories &amp; officials</span>
                            </div>
                            {isPro && (
                              <div className="flex items-center gap-2 text-primary font-medium">
                                <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                                <span>Team Championship &amp; Live Player Auction</span>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSimulatePurchase(plan)}
                      disabled={purchasingPlanCode === plan.planCode}
                      className={`w-full py-2.5 px-4 rounded-xl font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${
                        isPro
                          ? 'bg-primary text-primary-foreground shadow-xs hover:opacity-90'
                          : isAuctionOnly
                          ? 'bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25'
                          : 'bg-surface border border-border/80 hover:border-primary/40 hover:text-primary text-foreground'
                      }`}
                    >
                      {purchasingPlanCode === plan.planCode ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Processing...</span>
                        </>
                      ) : (
                        <>
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Buy {plan.name} · ₹{plan.packagePrice?.toLocaleString('en-IN')}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Standalone Add-on Card */}
            <div className="rounded-2xl p-5 bg-card border border-border/80 shadow-xs flex items-center justify-between gap-6">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Zap className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-base font-bold text-foreground">Live Auction Activation Pass</h4>
                    <span className="text-[11px] px-2 py-0.5 rounded-md font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                      ₹499 / Auction
                    </span>
                  </div>
                  <p className="text-xs text-text-muted max-w-2xl leading-relaxed">
                    Unlocks the real-time bidding console for 1 tournament including franchise purses, player pools, and squad rosters. Multi-day sessions cost 0 additional credits.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handlePurchaseAuctionAddon}
                disabled={purchasingPlanCode === 'AUCTION_ADDON'}
                className="px-4 py-2.5 rounded-xl font-semibold text-xs bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25 active:scale-95 transition-all flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-60"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Get Auction Pass (₹499)</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: AUDIT HISTORY & LEDGER */}
        {activeTab === 'history' && (
          <div className="rounded-2xl bg-card border border-border/80 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-border/70 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-foreground">Credit Ledger &amp; Audit History</h3>
                <p className="text-xs text-text-muted">Record of all tournament publications, activations, refunds, and credit grants.</p>
              </div>
              <span className="text-xs font-medium text-text-muted">
                {transactions.length} {transactions.length === 1 ? 'record' : 'records'}
              </span>
            </div>

            {transactions.length === 0 ? (
              <div className="py-16 text-center text-text-muted space-y-2">
                <div className="w-11 h-11 mx-auto rounded-xl bg-surface border border-border/70 flex items-center justify-center text-text-muted mb-3">
                  <History className="w-5 h-5" />
                </div>
                <p className="text-sm font-bold text-foreground">No credit transactions yet</p>
                <p className="text-xs text-text-muted">Purchasing a package or publishing a tournament will generate audit entries.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-surface/50 border-b border-border/70 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                      <th className="py-3 px-5">Date &amp; Time</th>
                      <th className="py-3 px-4">Credit Type</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Reference</th>
                      <th className="py-3 px-5">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {transactions.map((tx) => {
                      const isPositive = tx.amount > 0;
                      return (
                        <tr key={tx.transactionId} className="hover:bg-surface/40 transition-colors">
                          <td className="py-3.5 px-5 font-mono text-text-muted">
                            {new Date(tx.createdAt).toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded-md font-semibold text-[10px] border ${
                                tx.creditType === 'AUCTION_ACTIVATION_CREDIT'
                                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                                  : 'bg-primary/10 text-primary border-primary/20'
                              }`}
                            >
                              {tx.creditType.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-foreground">
                            {tx.transactionType}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold tabular-nums">
                            <span className={isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'}>
                              {isPositive ? `+${tx.amount}` : tx.amount}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-text-muted">
                            {tx.referenceId ? `${tx.referenceType || ''} (${tx.referenceId.slice(0, 8)}...)` : '—'}
                          </td>
                          <td className="py-3.5 px-5 text-text-muted max-w-xs truncate">
                            {tx.notes || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
