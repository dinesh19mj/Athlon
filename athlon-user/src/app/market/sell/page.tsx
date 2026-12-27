'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Trophy,
  CheckCircle2,
  Circle,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Store,
  User,
  Zap,
  Loader2,
  X,
  BadgeCheck,
  Flame,
  Check,
} from 'lucide-react';
import { MarketplaceApi, SellerEligibility, MarketShop, SubscriptionPlan } from '@/lib/api/marketplace';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { AuthModal } from '@/components/auth/AuthModal';

export default function MarketSellGatewayPage() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.userId);
  const userEmail = useAuthStore((state) => state.userEmail);

  const [eligibility, setEligibility] = useState<SellerEligibility | null>(null);
  const [userShops, setUserShops] = useState<MarketShop[]>([]);
  const [selectedSellerIdentity, setSelectedSellerIdentity] = useState<'PERSONAL' | string>('PERSONAL');
  const [loading, setLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Plan Subscription Modal State
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [activePlanTab, setActivePlanTab] = useState<'INDIVIDUAL' | 'SHOP'>('INDIVIDUAL');
  const [billingPeriod, setBillingPeriod] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState('INDIVIDUAL_PASS');
  const [activatingPlan, setActivatingPlan] = useState(false);
  const [planSuccess, setPlanSuccess] = useState(false);

  useEffect(() => {
    async function checkEligibility() {
      if (!isAuthenticated) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const [el, shps] = await Promise.all([
        MarketplaceApi.getSellerEligibility(userId || undefined),
        MarketplaceApi.getShops(),
      ]);
      setEligibility(el);
      setUserShops(shps);
      setLoading(false);
    }
    checkEligibility();
  }, [isAuthenticated, userId]);

  const openPlansModal = async (initialTab: 'INDIVIDUAL' | 'SHOP' = 'INDIVIDUAL') => {
    setActivePlanTab(initialTab);
    setIsPlanModalOpen(true);
    const availablePlans = await MarketplaceApi.getSubscriptionPlans();
    setPlans(availablePlans);
    const defaultSelected = initialTab === 'INDIVIDUAL' ? 'INDIVIDUAL_PASS' : 'SHOP_PRO';
    setSelectedPlanId(defaultSelected);
  };

  const handleActivatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setActivatingPlan(true);
    try {
      await MarketplaceApi.activateSubscription(selectedPlanId, userId || undefined, billingPeriod);
      setPlanSuccess(true);
      const refreshed = await MarketplaceApi.getSellerEligibility(userId || undefined);
      setEligibility(refreshed);
      setTimeout(() => {
        setPlanSuccess(false);
        setIsPlanModalOpen(false);
      }, 1400);
    } catch {
      alert('Could not activate plan. Please try again.');
    } finally {
      setActivatingPlan(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md p-8 rounded-3xl bg-card/80 border border-white/10 backdrop-blur-2xl shadow-2xl text-center space-y-6 relative overflow-hidden">
          <div className="absolute -top-24 -left-24 w-48 h-48 bg-primary/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-primary/20 via-primary/10 to-transparent border border-primary/30 flex items-center justify-center text-primary mx-auto shadow-xl ring-8 ring-primary/5">
            <Trophy className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-black tracking-tight text-foreground">
              Sell on ATHLON Market
            </h1>
            <p className="text-xs text-foreground/60 leading-relaxed max-w-xs mx-auto">
              Sign in to ATHLON to check your 3-tournament clearance or manage your official sports shop inventory.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            className="w-full py-3.5 rounded-2xl text-xs font-black bg-gradient-to-r from-emerald-400 via-green-500 to-emerald-500 text-black shadow-lg shadow-emerald-500/25 hover:opacity-95 active:scale-95 transition-all cursor-pointer"
          >
            Sign In to Continue
          </button>

          <AuthModal
            isOpen={isAuthModalOpen}
            onClose={() => setIsAuthModalOpen(false)}
            defaultMode="login"
          />
        </div>
      </div>
    );
  }

  if (loading || !eligibility) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
        <div className="h-72 rounded-3xl bg-card/60 animate-pulse border border-white/5" />
      </div>
    );
  }

  const isEligible = eligibility.eligible;
  const count = eligibility.verifiedTournamentsCount ?? eligibility.eligibleTournamentCount ?? 0;
  const required = eligibility.requiredTournamentCount || 3;
  const isShopOwner = eligibility.sellerCategory === 'SHOP' || eligibility.sellerType === 'SHOP_OWNER';
  const isIndividualSubscribed = eligibility.sellerType === 'INDIVIDUAL_SUBSCRIBED';

  return (
    <div className="w-full max-w-3xl mx-auto px-3.5 sm:px-6 pt-3 pb-28 sm:pb-16 space-y-4 animate-in fade-in duration-250">
      {/* ─── 1. Compact Header Row ─── */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-card border border-border/80 text-foreground/80 hover:text-foreground flex items-center justify-center shrink-0 active:scale-95 transition-all shadow-xs cursor-pointer"
            aria-label="Go back"
          >
            <ChevronLeft className="w-4.5 h-4.5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-[15px] sm:text-xl font-black tracking-tight text-foreground truncate leading-none">
              Seller Center
            </h1>
            <p className="text-[10.5px] sm:text-xs text-text-muted truncate mt-0.5">
              List personal gear or manage shops
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openPlansModal('INDIVIDUAL')}
          className="h-8 sm:h-9 px-3 rounded-xl border text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 shrink-0 active:scale-95 transition-all cursor-pointer"
          style={{
            backgroundColor: 'var(--athlon-primary-soft)',
            borderColor: 'var(--athlon-primary)',
            color: 'var(--athlon-primary)',
          }}
        >
          <Zap className="w-3.5 h-3.5 shrink-0" />
          <span>Plans</span>
        </button>
      </div>

      {/* ─── 2. Seller Profile Selector (Flat, No Double Nesting) ─── */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-text-muted">
            Seller Profile
          </span>
          <span className="text-[10.5px] font-semibold text-text-muted">
            {userShops.length > 0 ? `${userShops.length + 1} profiles` : 'Personal account'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Personal Athlete */}
          <button
            type="button"
            onClick={() => setSelectedSellerIdentity('PERSONAL')}
            className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 shadow-xs ${
              selectedSellerIdentity === 'PERSONAL'
                ? 'bg-card border-primary ring-2 ring-primary/20'
                : 'bg-card border-border/80 hover:border-primary/40'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                style={
                  selectedSellerIdentity === 'PERSONAL'
                    ? {
                        backgroundColor: 'var(--athlon-primary-soft)',
                        borderColor: 'var(--athlon-primary)',
                        color: 'var(--athlon-primary)',
                      }
                    : {
                        backgroundColor: 'var(--athlon-surface)',
                        borderColor: 'var(--athlon-border)',
                        color: 'var(--athlon-text-muted)',
                      }
                }
              >
                <User className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-foreground truncate">
                    {userEmail ? userEmail.split('@')[0] : 'Personal Athlete'}
                  </span>
                  <span
                    className="text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded-md leading-none shrink-0"
                    style={{
                      backgroundColor: 'var(--athlon-primary-soft)',
                      color: 'var(--athlon-primary)',
                    }}
                  >
                    Player
                  </span>
                </div>
                <div className="text-[10.5px] text-text-muted truncate mt-0.5">
                  Personal gear ·{' '}
                  <strong className="text-primary font-bold">
                    {eligibility.commissionRatePercent ?? eligibility.commissionRate ?? 5.0}% fee
                  </strong>
                </div>
              </div>
            </div>

            <div
              className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 transition-all ${
                selectedSellerIdentity === 'PERSONAL'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-surface'
              }`}
            >
              {selectedSellerIdentity === 'PERSONAL' && <Check className="w-3 h-3 stroke-[3]" />}
            </div>
          </button>

          {/* Commercial Shops */}
          {userShops.map((shop) => {
            const isSelected = selectedSellerIdentity === shop.id;
            return (
              <button
                key={shop.id}
                type="button"
                onClick={() => setSelectedSellerIdentity(shop.id)}
                className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 shadow-xs ${
                  isSelected
                    ? 'bg-card border-primary ring-2 ring-primary/20'
                    : 'bg-card border-border/80 hover:border-primary/40'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--athlon-primary-soft)',
                            borderColor: 'var(--athlon-primary)',
                            color: 'var(--athlon-primary)',
                          }
                        : {
                            backgroundColor: 'var(--athlon-surface)',
                            borderColor: 'var(--athlon-border)',
                            color: 'var(--athlon-text-muted)',
                          }
                    }
                  >
                    <Store className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-xs font-black text-foreground truncate">
                        {shop.name}
                      </span>
                      <BadgeCheck className="w-3.5 h-3.5 text-primary shrink-0" />
                    </div>
                    <div className="text-[10.5px] text-text-muted truncate mt-0.5">
                      Verified Shop · <strong className="text-primary font-bold">2% fee</strong>
                    </div>
                  </div>
                </div>

                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 transition-all ${
                    isSelected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-surface'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── 3. Eligibility & Unlock Paths ─── */}
      {isEligible ? (
        <div className="rounded-2xl border border-primary/40 bg-card p-4 shadow-xs space-y-3.5">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 text-primary"
                style={{
                  backgroundColor: 'var(--athlon-primary-soft)',
                  borderColor: 'var(--athlon-primary)',
                }}
              >
                {isShopOwner ? <Store className="w-5 h-5" /> : <BadgeCheck className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <span className="text-[9.5px] font-black uppercase tracking-wider text-primary block">
                  {isShopOwner
                    ? 'Verified Storefront Active'
                    : isIndividualSubscribed
                      ? 'Athlete Seller Pass'
                      : 'Tournament Veteran · ₹0/mo'}
                </span>
                <h2 className="text-sm sm:text-base font-black text-foreground leading-tight">
                  Ready to Sell on Athlon
                </h2>
              </div>
            </div>
            <span
              className="px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider shrink-0"
              style={{
                backgroundColor: 'var(--athlon-primary-soft)',
                borderColor: 'var(--athlon-primary)',
                color: 'var(--athlon-primary)',
              }}
            >
              Verified
            </span>
          </div>

          <div className="grid grid-cols-3 divide-x divide-border/70 rounded-xl bg-surface border border-border/70 py-2.5 text-center">
            <div className="px-1.5">
              <span className="text-[9px] font-bold text-text-muted uppercase block">Mode</span>
              <span className="text-xs font-black text-foreground truncate block mt-0.5">
                {isShopOwner ? 'Pro Shop' : isIndividualSubscribed ? 'Pass' : 'Free Tier'}
              </span>
            </div>
            <div className="px-1.5">
              <span className="text-[9px] font-bold text-text-muted uppercase block">Fee</span>
              <span className="text-xs font-black font-mono text-primary block mt-0.5">
                {eligibility.commissionRatePercent ?? eligibility.commissionRate ?? 5.0}%
              </span>
            </div>
            <div className="px-1.5">
              <span className="text-[9px] font-bold text-text-muted uppercase block">Limit</span>
              <span className="text-xs font-black font-mono text-foreground block mt-0.5">
                {eligibility.maxActiveListings === -1 ? '∞' : `${eligibility.maxActiveListings ?? 5}`}
              </span>
            </div>
          </div>

          {count > 0 && (
            <div className="px-3 py-2 rounded-xl bg-surface/70 border border-border/70 flex items-center justify-between text-[11px]">
              <span className="font-bold text-text-secondary flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-primary shrink-0" />
                Verified Tournament History
              </span>
              <span className="font-black text-primary">{count} Events</span>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Path 1: Free Selling via 3 Tournaments */}
          <div className="rounded-2xl border border-border/80 bg-card p-3.5 sm:p-4 shadow-xs space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 text-primary"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    borderColor: 'var(--athlon-primary)',
                  }}
                >
                  <Trophy className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-xs sm:text-sm font-black text-foreground leading-snug">
                    Free Selling for Players
                  </h2>
                  <p className="text-[11px] text-text-muted leading-snug mt-0.5">
                    Compete in <strong className="text-foreground">{required} tournaments</strong> to sell free (5% fee).
                  </p>
                </div>
              </div>
              <span
                className="px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider shrink-0"
                style={{
                  backgroundColor: 'var(--athlon-primary-soft)',
                  borderColor: 'var(--athlon-primary)',
                  color: 'var(--athlon-primary)',
                }}
              >
                ₹0 / mo
              </span>
            </div>

            {/* Compact Progress Tracker */}
            <div className="p-3 rounded-xl bg-surface border border-border/70 space-y-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-foreground">Tournament Progress</span>
                <span className="font-mono font-black text-primary">
                  {count} / {required}
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-foreground/10 overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(count > 0 ? 12 : 0, Math.min(100, (count / required) * 100))}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {[1, 2, 3].map((step) => {
                  const isDone = count >= step;
                  return (
                    <div
                      key={step}
                      className={`py-2 px-1.5 rounded-lg border text-center transition-all ${
                        isDone
                          ? 'bg-primary/10 border-primary/35 text-primary'
                          : 'bg-card border-border/70 text-text-muted'
                      }`}
                    >
                      <div className="flex items-center justify-center mb-0.5">
                        {isDone ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 opacity-40" />
                        )}
                      </div>
                      <span className="text-[10px] font-black block leading-tight">Event {step}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Path 2: Instant Pass Options */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[11px] font-black uppercase tracking-wider text-text-muted">
                Seller Plans
              </span>
              <span className="text-[10.5px] font-semibold text-text-muted">
                Instant activation
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Player Seller Pass */}
              <button
                type="button"
                onClick={() => openPlansModal('INDIVIDUAL')}
                className="group relative overflow-hidden rounded-2xl bg-card border border-border/80 hover:border-primary/50 text-left shadow-xs transition-all active:scale-[0.985] cursor-pointer flex flex-col justify-between"
              >
                <div className="p-3.5 space-y-3">
                  {/* Top Row: Icon + Title + Price */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
                        style={{
                          backgroundColor: 'var(--athlon-primary-soft)',
                          borderColor: 'color-mix(in srgb, var(--athlon-primary) 28%, transparent)',
                          color: 'var(--athlon-primary)',
                        }}
                      >
                        <Zap className="w-4.5 h-4.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[13.5px] font-black text-foreground leading-tight">
                            Seller
                          </span>
                          <span
                            className="text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md"
                            style={{
                              backgroundColor: 'var(--athlon-primary-soft)',
                              color: 'var(--athlon-primary)',
                            }}
                          >
                            Popular
                          </span>
                        </div>
                        <p className="text-[11px] text-text-muted mt-0.5 truncate">
                          Skip the 3-tournament requirement
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="flex items-baseline justify-end gap-0.5 leading-none">
                        <span className="text-[16px] font-black font-mono text-primary">₹199</span>
                        <span className="text-[10px] font-bold text-text-muted">/mo</span>
                      </div>
                    </div>
                  </div>

                  {/* Perks Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {['Instant clearance', '2.5% fee', 'Up to 25 items'].map((perk) => (
                      <span
                        key={perk}
                        className="inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded-lg bg-surface border border-border/70 text-foreground/85"
                      >
                        <Check className="w-3 h-3 text-primary shrink-0" />
                        {perk}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Footer Action Strip */}
                <div className="px-3.5 py-2 border-t border-border/60 bg-surface/50 flex items-center justify-between">
                  <span className="text-[10.5px] font-medium text-text-muted">Cancel anytime</span>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-black text-primary group-hover:translate-x-0.5 transition-transform">
                    View Pass
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>

              {/* Pro Sports Shop */}
              <button
                type="button"
                onClick={() => openPlansModal('SHOP')}
                className="group relative overflow-hidden rounded-2xl bg-card border border-border/80 hover:border-primary/50 text-left shadow-xs transition-all active:scale-[0.985] cursor-pointer flex flex-col justify-between"
              >
                <div className="p-3.5 space-y-3">
                  {/* Top Row: Icon + Title + Price */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-surface border border-border/80 text-foreground/80 flex items-center justify-center shrink-0">
                        <Store className="w-4.5 h-4.5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[13.5px] font-black text-foreground leading-tight block">
                          Pro Sports Shop
                        </span>
                        <p className="text-[11px] text-text-muted mt-0.5 truncate">
                          For retail stores, academies & dealers
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[8.5px] font-black uppercase tracking-wider text-text-muted block leading-none mb-0.5">
                        From
                      </span>
                      <div className="flex items-baseline justify-end gap-0.5 leading-none">
                        <span className="text-[16px] font-black font-mono text-foreground">₹599</span>
                        <span className="text-[10px] font-bold text-text-muted">/mo</span>
                      </div>
                    </div>
                  </div>

                  {/* Perks Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {['Dedicated storefront', '1.5% fee', 'Unlimited items'].map((perk) => (
                      <span
                        key={perk}
                        className="inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded-lg bg-surface border border-border/70 text-foreground/85"
                      >
                        <Check className="w-3 h-3 text-primary shrink-0" />
                        {perk}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Footer Action Strip */}
                <div className="px-3.5 py-2 border-t border-border/60 bg-surface/50 flex items-center justify-between">
                  <span className="text-[10.5px] font-medium text-text-muted">Verified dealer badge</span>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-black text-foreground/80 group-hover:text-primary group-hover:translate-x-0.5 transition-all">
                    Explore Plans
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── 4. Primary Action CTA (Always visible above MarketBottomNav) ─── */}
      <div className="pt-1">
        {isEligible ? (
          <Link
            href={`/market/sell/new?sellerIdentity=${selectedSellerIdentity}`}
            className="w-full h-11 rounded-xl bg-primary text-primary-foreground text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 active:scale-[0.98] hover:brightness-110 transition-all"
            style={{ boxShadow: '0 4px 16px var(--athlon-primary-glow)' }}
          >
            <Sparkles className="w-4 h-4" />
            <span>Create Product Listing</span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => openPlansModal('INDIVIDUAL')}
            className="w-full h-11 rounded-xl bg-primary text-primary-foreground text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 active:scale-[0.98] hover:brightness-110 transition-all cursor-pointer"
            style={{ boxShadow: '0 4px 16px var(--athlon-primary-glow)' }}
          >
            <Zap className="w-4 h-4" />
            <span>Unlock Instant Seller Pass</span>
          </button>
        )}
      </div>

      {/* ─── Subscription & Passes Interactive Modal ─── */}
      {isPlanModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsPlanModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-border/80 bg-card shadow-2xl overflow-hidden flex flex-col max-h-[90dvh] animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200">
            {/* Sticky Modal Header */}
            <div className="px-4 sm:px-5 pt-3.5 pb-3 border-b border-border/70 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <span className="text-[10px] font-black uppercase tracking-wider text-primary block leading-none mb-1">
                  Athlon Store Passes
                </span>
                <h3 className="text-base font-black text-foreground tracking-tight leading-tight">
                  Choose a Selling Plan
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPlanModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-surface border border-border/80 text-text-muted hover:text-foreground flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {planSuccess ? (
              <div className="p-8 text-center space-y-3 animate-in zoom-in-95">
                <div
                  className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center border"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    borderColor: 'color-mix(in srgb, var(--athlon-primary) 30%, transparent)',
                    color: 'var(--athlon-primary)',
                  }}
                >
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h4 className="text-base font-black text-foreground">Package Activated!</h4>
                <p className="text-xs text-text-muted max-w-xs mx-auto">
                  Your seller privileges are now active. Preparing your dashboard...
                </p>
              </div>
            ) : (
              <form onSubmit={handleActivatePlan} className="flex flex-col flex-1 min-h-0">
                {/* Scrollable Body */}
                <div className="px-4 sm:px-5 py-4 space-y-4 overflow-y-auto flex-1">
                  {/* Category Selector Tabs */}
                  <div className="grid grid-cols-2 p-1 rounded-xl bg-surface border border-border/80 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActivePlanTab('INDIVIDUAL');
                        setSelectedPlanId('INDIVIDUAL_PASS');
                      }}
                      className={`h-9 px-3 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                        activePlanTab === 'INDIVIDUAL'
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-text-muted hover:text-foreground'
                      }`}
                    >
                      <User className="w-3.5 h-3.5 shrink-0" />
                      <span>Players</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePlanTab('SHOP');
                        setSelectedPlanId('SHOP_PRO');
                      }}
                      className={`h-9 px-3 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                        activePlanTab === 'SHOP'
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-text-muted hover:text-foreground'
                      }`}
                    >
                      <Store className="w-3.5 h-3.5 shrink-0" />
                      <span>Pro Shops</span>
                    </button>
                  </div>

                  {/* Billing Period Toggle */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-bold text-text-muted">Billing Cycle</span>
                    <div className="inline-flex items-center p-0.5 rounded-xl bg-surface border border-border/80">
                      <button
                        type="button"
                        onClick={() => setBillingPeriod('MONTHLY')}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                          billingPeriod === 'MONTHLY'
                            ? 'bg-card text-foreground shadow-xs border border-border/70'
                            : 'text-text-muted hover:text-foreground'
                        }`}
                      >
                        Monthly
                      </button>
                      <button
                        type="button"
                        onClick={() => setBillingPeriod('YEARLY')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all inline-flex items-center gap-1.5 ${
                          billingPeriod === 'YEARLY'
                            ? 'bg-card text-foreground shadow-xs border border-border/70'
                            : 'text-text-muted hover:text-foreground'
                        }`}
                      >
                        <span>Yearly</span>
                        <span
                          className="text-[9px] font-black px-1.5 py-0.5 rounded-md leading-none"
                          style={{
                            backgroundColor: 'var(--athlon-primary-soft)',
                            color: 'var(--athlon-primary)',
                          }}
                        >
                          -20%
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Plans List */}
                  <div className="space-y-2.5">
                    {plans
                      .filter((p) => p.category === activePlanTab)
                      .map((p) => {
                        const isSelected = selectedPlanId === p.id;
                        const price = billingPeriod === 'YEARLY' ? p.priceYearly || p.priceMonthly * 10 : p.priceMonthly;
                        const periodLabel = billingPeriod === 'YEARLY' ? '/yr' : '/mo';

                        return (
                          <div
                            key={p.id}
                            onClick={() => setSelectedPlanId(p.id)}
                            className={`p-3.5 rounded-2xl border transition-all cursor-pointer space-y-3 ${
                              isSelected
                                ? 'border-primary shadow-xs'
                                : 'border-border/80 bg-card hover:border-primary/40'
                            }`}
                            style={
                              isSelected
                                ? {
                                    backgroundColor: 'color-mix(in srgb, var(--athlon-primary-soft) 55%, var(--athlon-card))',
                                  }
                                : undefined
                            }
                          >
                            {/* Plan Top Row */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="pt-0.5 shrink-0">
                                  {isSelected ? (
                                    <CheckCircle2 className="w-4.5 h-4.5 text-primary" />
                                  ) : (
                                    <Circle className="w-4.5 h-4.5 text-border" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[13.5px] font-black text-foreground leading-tight">
                                      {p.name}
                                    </span>
                                    {p.popular && (
                                      <span
                                        className="inline-flex items-center gap-0.5 text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md"
                                        style={{
                                          backgroundColor: 'var(--athlon-primary-soft)',
                                          color: 'var(--athlon-primary)',
                                        }}
                                      >
                                        <Flame className="w-2.5 h-2.5" />
                                        Popular
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 mt-1">
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-surface border border-border/70 text-text-muted">
                                      {p.commissionPercent}% commission
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <div className="flex items-baseline justify-end gap-0.5 leading-none">
                                  <span className="text-lg font-black font-mono text-primary">₹{price}</span>
                                  <span className="text-[10.5px] font-bold text-text-muted">{periodLabel}</span>
                                </div>
                              </div>
                            </div>

                            {p.description && (
                              <p className="text-[11.5px] text-text-muted leading-snug">
                                {p.description}
                              </p>
                            )}

                            {/* Clean Unboxed Feature Checklist */}
                            {p.features && p.features.length > 0 && (
                              <ul className="pt-2.5 border-t border-border/60 space-y-1.5">
                                {p.features.map((f: string, idx: number) => (
                                  <li
                                    key={idx}
                                    className="flex items-start gap-2 text-[11.5px] font-medium text-foreground/85 leading-snug"
                                  >
                                    <Check className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                                    <span>{f}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* Sticky Footer Actions */}
                <div className="px-4 sm:px-5 py-3 border-t border-border/70 bg-surface/60 flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsPlanModalOpen(false)}
                    className="h-10 px-4 rounded-xl bg-card border border-border/80 text-xs font-bold text-foreground/80 hover:text-foreground transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={activatingPlan}
                    className="flex-1 h-10 px-4 rounded-xl bg-primary text-primary-foreground text-xs font-black flex items-center justify-center gap-2 active:scale-[0.98] hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
                    style={{ boxShadow: '0 4px 14px var(--athlon-primary-glow)' }}
                  >
                    {activatingPlan ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Activating...</span>
                      </>
                    ) : (
                      <span>Activate &amp; Start Selling</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
