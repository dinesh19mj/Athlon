'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Crown,
  ShieldAlert,
  Sparkles,
  Zap,
  Check,
  ArrowRight,
  X,
  Ticket,
  Gavel,
  Loader2,
  Lock,
} from 'lucide-react';
import { useOrganizerEntitlementsStore } from '@/store/useOrganizerEntitlementsStore';
import { OrganizerSubscriptionService } from '@/lib/api/organizerSubscription';

export function OrganizerPaywallModal() {
  const router = useRouter();
  const { paywall, closePaywall, walletByOrg, refreshWallet } = useOrganizerEntitlementsStore();
  const [upgrading, setUpgrading] = useState(false);

  if (!paywall.isOpen || !paywall.orgId) return null;

  const wallet = walletByOrg[paywall.orgId];
  const recommended = paywall.recommendedPlan;
  const currentPlanName = wallet?.activeTierName || 'Tournament Free';

  const handleGoToSubscription = () => {
    const targetOrgId = paywall.orgId;
    closePaywall();
    router.push(`/org/${targetOrgId}/organizer/subscription`);
  };

  const handleInstantUpgrade = async () => {
    if (!wallet) {
      handleGoToSubscription();
      return;
    }

    try {
      setUpgrading(true);
      if (paywall.isCreditExhausted && paywall.creditType === 'AUCTION_ACTIVATION_CREDIT') {
        await OrganizerSubscriptionService.topupCredits({
          organizationId: wallet.organizationId,
          creditType: 'AUCTION_ACTIVATION_CREDIT',
          quantity: 1,
          sourceType: 'ADDON_PURCHASE',
          validityDays: 365,
          notes: 'Quick Add-On: 1 Live Auction Activation Credit (₹499)',
        });
      } else if (recommended) {
        await OrganizerSubscriptionService.topupCredits({
          organizationId: wallet.organizationId,
          creditType: 'TOURNAMENT_CREDIT',
          quantity: recommended.tournamentCredits || 1,
          sourceType: 'PACKAGE_PURCHASE',
          targetTierCode: recommended.planCode,
          validityDays: recommended.validityDays || 365,
          notes: `Upgraded to ${recommended.name} Pack (${recommended.tournamentCredits} Credits)`,
        });
      } else {
        handleGoToSubscription();
        return;
      }

      await refreshWallet(paywall.orgId);
      closePaywall();
      router.push(`/org/${paywall.orgId}/organizer/subscription`);
    } catch (err: any) {
      console.error('Failed to process upgrade:', err);
      handleGoToSubscription();
    } finally {
      setUpgrading(false);
    }
  };

  // Build dynamic highlights from the recommended plan's limits & features
  const dynamicHighlights: string[] = [];
  if (recommended) {
    const lim = recommended.limits || {};
    dynamicHighlights.push(
      `${recommended.tournamentCredits || lim['TOURNAMENT_CREDITS'] || 1} Tournament Publication Credit${
        (recommended.tournamentCredits || 1) > 1 ? 's' : ''
      } (${recommended.validityDays || 365} Days Validity)`
    );
    if (lim['MAX_PARTICIPANTS']) {
      dynamicHighlights.push(
        `Up to ${lim['MAX_PARTICIPANTS']} Participants & ${lim['MAX_CATEGORIES'] || 8} Categories per Tournament`
      );
    }
    if (lim['MAX_COURTS'] || lim['MAX_OFFICIALS']) {
      dynamicHighlights.push(
        `Up to ${lim['MAX_COURTS'] || 5} Courts & ${lim['MAX_OFFICIALS'] || 5} Match Officials`
      );
    }
    if (recommended.includedAuctionCredits > 0) {
      dynamicHighlights.push(`${recommended.includedAuctionCredits} Free Live Auction Activations Included`);
    } else if (lim['AUCTION_ALLOWED'] >= 1) {
      dynamicHighlights.push('Team Championships, Tie/Rubber Scoring & Live Auction Eligible');
    } else if (recommended.features?.['ONLINE_REGISTRATION']) {
      dynamicHighlights.push('Online Player Registration, Payment Verification & Live Scoring');
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={closePaywall}
    >
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-border/80 bg-card shadow-2xl text-foreground"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={closePaywall}
          className="absolute top-4 right-4 p-2 rounded-xl text-text-muted hover:text-foreground hover:bg-surface transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-6 space-y-5">
          {/* Header Badge & Title */}
          <div className="flex items-start gap-3.5 pr-8">
            <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              {paywall.isCreditExhausted ? (
                paywall.creditType === 'AUCTION_ACTIVATION_CREDIT' ? (
                  <Gavel className="w-5 h-5" />
                ) : (
                  <Ticket className="w-5 h-5" />
                )
              ) : paywall.isQuotaLimit ? (
                <ShieldAlert className="w-5 h-5" />
              ) : (
                <Crown className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">
                  {paywall.isCreditExhausted
                    ? 'Credit Required'
                    : paywall.isQuotaLimit
                    ? 'Quota Reached'
                    : 'PRO Feature'}
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-surface border border-border/70 text-text-muted">
                  Current: {currentPlanName}
                </span>
              </div>
              <h3 className="text-lg font-bold text-foreground mt-1.5 tracking-tight">
                {paywall.title}
              </h3>
            </div>
          </div>

          {/* Description & Usage Bar */}
          <div className="rounded-xl bg-surface/60 border border-border/70 p-4 space-y-3">
            <p className="text-xs sm:text-sm text-foreground/80 leading-relaxed">
              {paywall.description}
            </p>

            {paywall.isQuotaLimit &&
              typeof paywall.currentUsage === 'number' &&
              typeof paywall.maxAllowed === 'number' && (
                <div className="pt-1">
                  <div className="flex justify-between text-xs font-medium text-text-muted mb-1.5">
                    <span>
                      Current {paywall.limitLabel || 'Usage'}: {paywall.currentUsage} / {paywall.maxAllowed}
                    </span>
                    <span className="text-error font-semibold">Limit Reached</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-border/60 overflow-hidden">
                    <div className="h-full bg-error rounded-full w-full" />
                  </div>
                </div>
              )}
          </div>

          {/* Recommended Plan Card */}
          {recommended && (
            <div className="rounded-xl border border-primary/25 bg-surface/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                    Recommended Pack
                  </span>
                  <h4 className="text-base font-bold text-foreground flex items-center gap-1.5 mt-0.5">
                    <Sparkles className="w-4 h-4 text-primary" />
                    {recommended.name}
                  </h4>
                </div>
                <div className="text-right">
                  <div className="text-xl font-extrabold text-foreground tabular-nums">
                    ₹{(recommended.packagePrice || 0).toLocaleString('en-IN')}
                  </div>
                  <div className="text-[11px] font-medium text-text-muted">
                    {recommended.tournamentCredits} Event Pack
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 pt-2 border-t border-border/60">
                {dynamicHighlights.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs text-foreground/85">
                    <div className="w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
            {wallet && (recommended || (paywall.isCreditExhausted && paywall.creditType === 'AUCTION_ACTIVATION_CREDIT')) && (
              <button
                type="button"
                onClick={handleInstantUpgrade}
                disabled={upgrading}
                className="flex-1 py-2.5 px-4 rounded-xl bg-primary text-primary-foreground hover:opacity-90 font-semibold text-xs flex items-center justify-center gap-2 shadow-xs transition-all disabled:opacity-60 cursor-pointer"
              >
                {upgrading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Activating...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>
                      {paywall.isCreditExhausted && paywall.creditType === 'AUCTION_ACTIVATION_CREDIT'
                        ? 'Buy 1 Auction Pass (₹499)'
                        : `Unlock ${recommended?.name} (₹${(recommended?.packagePrice || 0).toLocaleString('en-IN')})`}
                    </span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={handleGoToSubscription}
              className="py-2.5 px-4 rounded-xl bg-surface border border-border/80 hover:border-primary/40 hover:text-primary font-semibold text-xs text-foreground flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Compare Packs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

