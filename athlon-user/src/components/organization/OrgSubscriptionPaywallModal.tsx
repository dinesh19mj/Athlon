'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Sparkles,
  Lock,
  Check,
  ArrowRight,
  X,
  ShieldCheck,
  Zap,
  Plus,
  RefreshCw,
  AlertCircle,
  GraduationCap,
  Users,
  UserCheck,
  Compass,
} from 'lucide-react';
import { useOrgEntitlementsStore } from '@/store/useOrgEntitlementsStore';
import { AcademySubscriptionService } from '@/lib/api/academySubscription';
import { ClubSubscriptionService } from '@/lib/api/clubSubscription';
import { CoachSubscriptionService } from '@/lib/api/coachSubscription';
import { CommunitySubscriptionService } from '@/lib/api/communitySubscription';

export function OrgSubscriptionPaywallModal() {
  const router = useRouter();
  const {
    paywall,
    closePaywall,
    refreshOrgEntitlements,
    academyByOrg,
    clubByOrg,
    coachByOrg,
    communityByOrg,
  } = useOrgEntitlementsStore();

  const [isUpgrading, setIsUpgrading] = useState(false);
  const [isBuyingAddon, setIsBuyingAddon] = useState(false);
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!paywall || !paywall.isOpen) return null;

  const {
    orgId,
    orgType,
    reason,
    title,
    description,
    currentUsage,
    maxAllowed,
    recommendedPlanCode,
    recommendedPlanName,
    recommendedMonthlyPrice = 0,
    recommendedYearlyPrice = 0,
    recommendedAddonType,
    recommendedAddonLabel,
    recommendedAddonPrice,
  } = paywall;

  const currentPlanName =
    orgType === 'ACADEMY'
      ? academyByOrg[orgId]?.activePlanName || 'Grassroots Free'
      : orgType === 'CLUB'
      ? clubByOrg[orgId]?.activePlanName || 'Club Batch Pass'
      : orgType === 'COACH'
      ? coachByOrg[orgId]?.activePlanName || 'Coach Starter'
      : communityByOrg[orgId]?.activePlanName || 'Community Free';

  const subscriptionHubHref = `/org/${orgId}/${orgType.toLowerCase()}/subscription`;

  const displayPrice =
    billingCycle === 'YEARLY' && recommendedYearlyPrice > 0
      ? recommendedYearlyPrice
      : recommendedMonthlyPrice;

  const handleInstantUpgrade = async () => {
    if (!orgId || !recommendedPlanCode) {
      closePaywall();
      router.push(subscriptionHubHref);
      return;
    }

    setIsUpgrading(true);
    setErrorMsg(null);
    try {
      if (orgType === 'ACADEMY') {
        await AcademySubscriptionService.subscribe({
          organizationUuid: orgId,
          planCode: recommendedPlanCode,
          billingCycle,
          paymentReference: `INSTANT_ACADEMY_${Date.now()}`,
        });
      } else if (orgType === 'CLUB') {
        await ClubSubscriptionService.subscribe({
          organizationUuid: orgId,
          billingCycle,
          paymentReference: `INSTANT_CLUB_${Date.now()}`,
        });
      } else if (orgType === 'COACH') {
        await CoachSubscriptionService.subscribe({
          organizationUuid: orgId,
          planCode: recommendedPlanCode,
          billingCycle,
          paymentReference: `INSTANT_COACH_${Date.now()}`,
        });
      } else if (orgType === 'COMMUNITY') {
        await CommunitySubscriptionService.subscribe({
          organizationUuid: orgId,
          planCode: recommendedPlanCode,
          billingCycle,
          paymentReference: `INSTANT_COMMUNITY_${Date.now()}`,
        });
      }

      await refreshOrgEntitlements(orgId, orgType);
      closePaywall();
      router.push(subscriptionHubHref);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not complete instant upgrade. Please use the Subscription Hub.');
    } finally {
      setIsUpgrading(false);
    }
  };

  const handleInstantAddon = async () => {
    if (!orgId || !recommendedAddonType) return;
    setIsBuyingAddon(true);
    setErrorMsg(null);
    try {
      await AcademySubscriptionService.purchaseAddon({
        organizationUuid: orgId,
        addonType: recommendedAddonType,
        quantity: 1,
        durationMonths: 1,
        paymentReference: `INSTANT_ADDON_${Date.now()}`,
      });
      await refreshOrgEntitlements(orgId, orgType);
      closePaywall();
      router.push(subscriptionHubHref);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not purchase add-on booster.');
    } finally {
      setIsBuyingAddon(false);
    }
  };

  const VerticalIcon =
    orgType === 'ACADEMY'
      ? GraduationCap
      : orgType === 'CLUB'
      ? Users
      : orgType === 'COACH'
      ? UserCheck
      : Compass;

  const usagePercent =
    typeof currentUsage === 'number' && typeof maxAllowed === 'number' && maxAllowed > 0
      ? Math.min(100, Math.round((currentUsage / maxAllowed) * 100))
      : 100;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl border border-border bg-card text-foreground shadow-2xl overflow-hidden">
        {/* Top Accent Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-primary to-teal-400" />

        {/* Close Button */}
        <button
          onClick={closePaywall}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-foreground/5 hover:bg-foreground/10 flex items-center justify-center text-foreground/60 hover:text-foreground transition-colors"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-6 sm:p-7 space-y-5">
          {/* Header Badge */}
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
              {reason === 'FEATURE' ? (
                <Lock className="w-5 h-5" />
              ) : (
                <VerticalIcon className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/25">
                  {orgType} PLAN ENTITLEMENT
                </span>
                <span className="text-[11px] font-semibold text-foreground/60">
                  Current: <strong className="text-foreground">{currentPlanName}</strong>
                </span>
              </div>
              <h3 className="text-lg font-black text-foreground mt-0.5">{title}</h3>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-foreground/70 leading-relaxed">{description}</p>

          {/* Quota Meter if Reason === QUOTA */}
          {reason === 'QUOTA' && typeof currentUsage === 'number' && typeof maxAllowed === 'number' && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" /> Capacity Ceiling Reached
                </span>
                <span className="font-mono text-foreground">
                  {currentUsage} / {maxAllowed} Used
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-foreground/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all"
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
            </div>
          )}

          {/* Billing Cycle Toggle */}
          {recommendedMonthlyPrice > 0 && (
            <div className="flex items-center justify-between p-3 rounded-2xl bg-foreground/[0.04] border border-border">
              <div>
                <div className="text-xs font-bold text-foreground">
                  Recommended: <span className="text-primary">{recommendedPlanName}</span>
                </div>
                <div className="text-[11px] text-foreground/60">
                  Instant activation • Unlocks capacity & features immediately
                </div>
              </div>
              <div className="flex items-center gap-1 bg-background p-1 rounded-xl border border-border">
                <button
                  type="button"
                  onClick={() => setBillingCycle('MONTHLY')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                    billingCycle === 'MONTHLY'
                      ? 'bg-primary text-black'
                      : 'text-foreground/60 hover:text-foreground'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('YEARLY')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                    billingCycle === 'YEARLY'
                      ? 'bg-primary text-black'
                      : 'text-foreground/60 hover:text-foreground'
                  }`}
                >
                  Yearly
                </button>
              </div>
            </div>
          )}

          {/* Recommended Upgrade Card */}
          <div className="p-4 rounded-2xl border border-primary/30 bg-primary/[0.06] space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="text-sm font-black text-foreground">{recommendedPlanName}</span>
              </div>
              {displayPrice > 0 && (
                <div className="text-right">
                  <span className="text-lg font-black text-foreground">₹{displayPrice.toLocaleString('en-IN')}</span>
                  <span className="text-[11px] text-foreground/60">
                    /{billingCycle === 'YEARLY' ? 'yr' : 'mo'}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-foreground/80">
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Unlocks {title}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>100% Dynamic Quota Sync</span>
              </div>
            </div>
          </div>

          {/* Optional Academy Capacity Booster Add-On */}
          {orgType === 'ACADEMY' && recommendedAddonType && recommendedAddonLabel && (
            <div className="p-3.5 rounded-2xl border border-border bg-foreground/[0.03] flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 text-primary" /> Or Add {recommendedAddonLabel}
                </div>
                <div className="text-[11px] text-foreground/60">
                  Stackable booster on your existing Academy plan for ₹{recommendedAddonPrice}/mo
                </div>
              </div>
              <button
                type="button"
                disabled={isBuyingAddon || isUpgrading}
                onClick={handleInstantAddon}
                className="shrink-0 px-3.5 py-2 rounded-xl border border-primary/40 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition-all disabled:opacity-50"
              >
                {isBuyingAddon ? 'Adding...' : `+ Add ₹${recommendedAddonPrice}`}
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-500 font-medium">
              {errorMsg}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={isUpgrading || isBuyingAddon}
              onClick={handleInstantUpgrade}
              className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-primary hover:bg-primary/90 text-black font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary/20 transition-all disabled:opacity-50"
            >
              {isUpgrading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Activating {recommendedPlanName}...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 fill-black" />
                  Upgrade to {recommendedPlanName}
                  {displayPrice > 0 ? ` (₹${displayPrice.toLocaleString('en-IN')})` : ''}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                closePaywall();
                router.push(subscriptionHubHref);
              }}
              className="w-full sm:w-auto py-3 px-4 rounded-xl border border-border hover:bg-foreground/5 text-foreground/80 hover:text-foreground font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
            >
              Compare Plans <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
