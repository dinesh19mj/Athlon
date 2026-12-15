'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  Zap,
  Check,
  ArrowRight,
  X,
  Crown,
  ShieldAlert,
  Loader2,
  Percent,
} from 'lucide-react';
import { useVenueEntitlementsStore } from '@/store/useVenueEntitlementsStore';
import { SubscriptionService } from '@/lib/api/subscription';

interface FeaturePaywallModalProps {
  isOpen?: boolean;
  onClose?: () => void;
  orgId?: string;
  featureName?: string;
  featureDescription?: string;
  requiredPlan?: string;
  currentPlan?: string;
  isQuotaLimit?: boolean;
  limitInfo?: {
    label: string;
    current: number;
    max: number;
  };
}

export function FeaturePaywallModal(props: FeaturePaywallModalProps = {}) {
  const router = useRouter();
  const {
    paywall,
    closePaywall,
    entitlementsByOrg,
    plans,
    refreshEntitlements,
  } = useVenueEntitlementsStore();
  const [upgrading, setUpgrading] = useState(false);

  // Support both global store-driven mode and legacy prop-driven mode
  const isGlobalOpen = paywall.isOpen && !props.isOpen;
  const isOpen = Boolean(props.isOpen || paywall.isOpen);
  const targetOrgId = props.orgId || paywall.orgId;

  if (!isOpen || !targetOrgId) return null;

  const ent = entitlementsByOrg[targetOrgId];
  const isQuota = isGlobalOpen ? Boolean(paywall.isQuotaLimit) : Boolean(props.isQuotaLimit);

  const currentPlanName = ent?.planName || props.currentPlan || 'Venue Free';
  const currentCommission = ent?.marketplaceCommissionRate ?? 8.0;

  // Resolve recommended plan dynamically from DB catalog
  const recommended =
    (isGlobalOpen && paywall.recommendedPlan) ||
    plans.find(
      (p) =>
        props.requiredPlan &&
        (p.name.toLowerCase().includes(props.requiredPlan.toLowerCase()) ||
          p.planCode.toLowerCase().includes(props.requiredPlan.toLowerCase()))
    ) ||
    plans.find((p) => (p.monthlyPrice ?? 0) > 0 && p.planCode !== ent?.planCode) ||
    plans[2] ||
    plans[1] ||
    null;

  const recommendedPlanName = recommended?.name || props.requiredPlan || 'Venue Professional';
  const titleText = isGlobalOpen
    ? paywall.title
    : isQuota
    ? `${props.limitInfo?.label || 'Resource'} Cap Reached`
    : props.featureName || 'Premium Venue Feature';

  const currentUsage = isGlobalOpen ? paywall.currentUsage ?? 0 : props.limitInfo?.current ?? 0;
  const maxAllowed = isGlobalOpen ? paywall.maxAllowed ?? 1 : props.limitInfo?.max ?? 1;
  const limitLabel = isGlobalOpen ? paywall.limitLabel || 'Items' : props.limitInfo?.label || 'Items';

  const descriptionText = isGlobalOpen
    ? paywall.description
    : isQuota
    ? `Your workspace is currently on the ${currentPlanName} plan which allows up to ${maxAllowed} ${limitLabel}. You have already used ${currentUsage}.`
    : props.featureDescription ||
      `The ${titleText} suite is part of ATHLON's ${recommendedPlanName} tier, unlocking advanced operations for growing sports venues.`;

  const handleClose = () => {
    if (props.onClose) props.onClose();
    if (paywall.isOpen) closePaywall();
  };

  const handleGoToSubscription = () => {
    handleClose();
    router.push(`/org/${targetOrgId}/venue/subscription`);
  };

  const handleInstantUpgrade = async () => {
    if (!recommended) {
      handleGoToSubscription();
      return;
    }

    try {
      setUpgrading(true);
      const isFree = (recommended.monthlyPrice === 0 && recommended.yearlyPrice === 0) || 
        recommended.planCode?.toUpperCase().includes('FREE');

      await SubscriptionService.subscribeVenuePlan(targetOrgId, {
        planCode: recommended.planCode,
        planUuid: recommended.planUuid,
        billingCycle: 'MONTHLY',
        paymentReference: `QUICK_UPGRADE_${Date.now()}`,
      });

      if (isFree && typeof window !== 'undefined') {
        localStorage.setItem(`athlon_active_plan_${targetOrgId}`, recommended.planCode);
      }
      await refreshEntitlements(targetOrgId);
      handleClose();
      if (!isFree) {
        handleGoToSubscription();
      }
    } catch (err) {
      console.error('Quick venue upgrade failed, redirecting to subscription center:', err);
      handleGoToSubscription();
    } finally {
      setUpgrading(false);
    }
  };

  // Build dynamic benefit highlights from the recommended plan
  const dynamicHighlights: string[] = [];
  if (recommended) {
    const lim = recommended.limits || {};
    const feat = recommended.features || {};
    if (lim['MAX_FACILITIES']) {
      dynamicHighlights.push(
        `Up to ${lim['MAX_FACILITIES']} Bookable Courts / Turfs & ${lim['MAX_STAFF'] || 5} Staff Accounts`
      );
    }
    if ((recommended.marketplaceCommissionRate ?? 8) < currentCommission) {
      dynamicHighlights.push(
        `Lower Marketplace Commission (from ${currentCommission}% down to ${recommended.marketplaceCommissionRate}%)`
      );
    }
    if (feat['VENUE_DYNAMIC_PRICING'] && feat['VENUE_RECURRING_BOOKINGS']) {
      dynamicHighlights.push('Peak/Weekend Dynamic Slot Pricing & Recurring Batch Reservations');
    }
    if (feat['VENUE_ADVANCED_CRM'] || feat['VENUE_MEMBERSHIPS']) {
      dynamicHighlights.push('Player CRM, VIP Tiers, Membership Passes & Prepaid Hour Wallets');
    }
    if (feat['VENUE_MULTI_BRANCH']) {
      dynamicHighlights.push(`Multi-Branch Venue Operations (up to ${lim['MAX_VENUES'] || 3} Branches)`);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/60 dark:bg-black/75 backdrop-blur-md animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-3xl border shadow-2xl text-foreground"
        style={{
          backgroundColor: 'var(--athlon-card)',
          borderColor: 'var(--athlon-border)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={handleClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 w-8 h-8 rounded-xl bg-surface border border-border/80 flex items-center justify-center text-foreground/60 hover:text-foreground hover:border-primary/40 transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-5 sm:p-7 space-y-5">
          {/* Icon Badge & Title */}
          <div className="flex items-start gap-3.5 pr-8">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              {isQuota ? <ShieldAlert className="w-6 h-6" /> : <Crown className="w-6 h-6" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[9.5px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                  {isQuota ? 'Capacity Limit Reached' : 'Venue Plan Entitlement'}
                </span>
                <span className="text-[9.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-surface text-foreground/70 border border-border/80">
                  Current: {currentPlanName}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-foreground mt-1.5 leading-snug tracking-tight">
                {titleText}
              </h3>
            </div>
          </div>

          {/* Description & Quota Bar */}
          <div
            className="rounded-2xl border p-4 space-y-3"
            style={{
              backgroundColor: 'var(--athlon-surface)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <p className="text-xs sm:text-sm text-foreground/80 leading-relaxed">{descriptionText}</p>

            {isQuota && (
              <div className="pt-1">
                <div className="flex justify-between text-xs font-mono text-foreground/65 mb-1.5">
                  <span>
                    Usage: {currentUsage} / {maxAllowed} {limitLabel}
                  </span>
                  <span className="text-rose-600 dark:text-rose-400 font-bold">100% Utilized</span>
                </div>
                <div className="w-full h-2 rounded-full bg-foreground/10 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-amber-500 to-rose-500 rounded-full w-full" />
                </div>
              </div>
            )}
          </div>

          {/* Recommended Plan Card */}
          {recommended && (
            <div
              className="rounded-2xl border p-4 space-y-3"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[9.5px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 shrink-0" /> Recommended Upgrade
                  </span>
                  <h4 className="text-base font-black text-foreground mt-0.5">{recommended.name}</h4>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-lg font-black font-mono text-primary leading-none">
                    ₹{(recommended.monthlyPrice || 0).toLocaleString('en-IN')}
                    <span className="text-xs font-semibold text-foreground/55">/mo</span>
                  </div>
                  <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 flex items-center justify-end gap-0.5 mt-1">
                    <Percent className="w-2.5 h-2.5" /> {recommended.marketplaceCommissionRate}% Commission
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 text-xs pt-2.5 border-t border-border/80">
                {dynamicHighlights.slice(0, 4).map((benefit, i) => (
                  <div key={i} className="flex items-start gap-2 text-foreground/85">
                    <div className="w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                    <span className="leading-snug">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action CTAs */}
          <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
            {recommended && (
              <button
                onClick={handleInstantUpgrade}
                disabled={upgrading}
                className="flex-1 py-3 px-4 rounded-2xl bg-primary text-primary-foreground hover:brightness-110 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/25 transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                {upgrading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Activating {recommended.name}...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>
                      Upgrade to {recommended.name} (₹{(recommended.monthlyPrice || 0).toLocaleString('en-IN')}/mo)
                    </span>
                  </>
                )}
              </button>
            )}
            <button
              onClick={handleGoToSubscription}
              className="py-3 px-4 rounded-2xl border font-bold text-xs sm:text-sm text-foreground/85 hover:text-foreground hover:border-primary/40 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <span>Compare Plans</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
