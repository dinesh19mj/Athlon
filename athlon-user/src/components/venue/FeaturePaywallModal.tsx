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

  const currentPlanName = ent?.planName || props.currentPlan || 'No Active Plan';
  const currentCommission = ent?.marketplaceCommissionRate ?? 0;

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
    plans[0] ||
    null;

  const recommendedPlanName = recommended?.name || props.requiredPlan || 'Starter Plan';
  const titleText = isGlobalOpen
    ? paywall.title
    : isQuota
    ? `${props.limitInfo?.label || 'Plan'} Limit Reached`
    : props.featureName || 'Upgrade Plan';

  const currentUsage = isGlobalOpen ? paywall.currentUsage ?? 0 : props.limitInfo?.current ?? 0;
  const maxAllowed = isGlobalOpen ? paywall.maxAllowed ?? 1 : props.limitInfo?.max ?? 1;
  const limitLabel = isGlobalOpen ? paywall.limitLabel || 'Items' : props.limitInfo?.label || 'Items';

  const descriptionText = isGlobalOpen
    ? paywall.description
    : isQuota
    ? `You've reached the ${maxAllowed} ${limitLabel.toLowerCase()} limit on your ${currentPlanName}. Upgrade to unlock more capacity.`
    : props.featureDescription ||
      `Upgrade to ${recommendedPlanName} to unlock ${titleText} for your venue.`;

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
      const isFree =
        (recommended.monthlyPrice === 0 && recommended.yearlyPrice === 0) ||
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

  // Build concise, real highlights from the recommended plan
  const dynamicHighlights: string[] = [];
  if (recommended) {
    const lim = recommended.limits || {};
    const maxSports = lim['MAX_SPORTS'] ?? -1;
    const maxPerSport = lim['MAX_FACILITIES_PER_SPORT'] ?? lim['MAX_FACILITIES'] ?? -1;
    dynamicHighlights.push(
      maxSports === 1 ? 'Single sport venue management' : 'Multi-sport venue support'
    );
    dynamicHighlights.push(
      maxPerSport < 0
        ? maxSports === 1
          ? 'Unlimited venues & courts'
          : 'Unlimited courts per sport'
        : maxSports === 1
        ? `Up to ${maxPerSport} venues & courts`
        : `Up to ${maxPerSport} courts per sport`
    );
    dynamicHighlights.push('Full access to all venue modules');
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/65 dark:bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-border bg-card text-foreground shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-border/70 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0">
              {isQuota ? <ShieldAlert className="w-5 h-5" /> : <Crown className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
                {isQuota ? `Limit Reached · ${currentPlanName}` : currentPlanName}
              </span>
              <h3 className="text-base sm:text-lg font-black text-foreground leading-snug tracking-tight mt-0.5">
                {titleText}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-surface border border-border flex items-center justify-center text-foreground/60 hover:text-foreground active:scale-95 transition-all shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <p className="text-xs text-text-muted leading-relaxed">{descriptionText}</p>

          {/* Compact Quota Usage Bar */}
          {isQuota && (
            <div className="rounded-2xl bg-surface/80 dark:bg-white/[0.03] border border-border/70 px-3.5 py-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-foreground truncate">
                  {currentUsage} / {maxAllowed} {limitLabel}
                </span>
                <span className="text-[10.5px] font-black text-rose-500 shrink-0">
                  100% Full
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-border/60 overflow-hidden">
                <div className="h-full bg-primary rounded-full w-full" />
              </div>
            </div>
          )}

          {/* Recommended Upgrade Card */}
          {recommended && (
            <div className="rounded-2xl bg-surface/75 dark:bg-white/[0.03] border border-primary/30 p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[9.5px] font-black uppercase tracking-wider text-primary flex items-center gap-1">
                    <Sparkles className="w-3 h-3 shrink-0" /> Recommended
                  </span>
                  <h4 className="text-base font-black text-foreground mt-0.5 truncate">
                    {recommended.name}
                  </h4>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xl font-black font-mono text-foreground leading-none">
                    ₹{(recommended.monthlyPrice || 0).toLocaleString('en-IN')}
                    <span className="text-[11px] font-bold text-text-muted">/mo</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2.5 border-t border-border/60">
                {dynamicHighlights.map((benefit, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs font-medium text-foreground/90">
                    <span className="w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                    <span>{benefit}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons (Solid Single Color) */}
          <div className="space-y-2 pt-1">
            {recommended && (
              <button
                type="button"
                onClick={handleInstantUpgrade}
                disabled={upgrading}
                className="w-full py-3 px-4 rounded-2xl bg-primary text-primary-foreground font-black text-xs flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:opacity-95 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
              >
                {upgrading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting Request...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>Upgrade to {recommended.name}</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={handleGoToSubscription}
              className="w-full py-2.5 px-4 rounded-2xl border border-border bg-surface hover:border-primary/40 font-bold text-xs text-foreground flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>Compare All Plans</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
