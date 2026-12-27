'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Gift,
  Copy,
  Check,
  Share2,
  Trophy,
  Users,
  Coins,
  ArrowUpRight,
  ArrowDownLeft,
  Sparkles,
  ShieldCheck,
  ChevronRight,
  Clock,
  Send,
  Zap,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Award,
  Flame,
  MessageCircle,
} from 'lucide-react';
import { RewardsService, UserWallet, CreditTransaction, UserReferral, CreditRule } from '@/lib/api/rewards';
import { useAuthStore } from '@/lib/store/useAuthStore';

export default function ReferralsAndRewardsPage() {
  const router = useRouter();
  const { userEmail, userId, userUuid } = useAuthStore();

  const [wallet, setWallet] = useState<UserWallet | null>(null);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [referrals, setReferrals] = useState<UserReferral[]>([]);
  const [rules, setRules] = useState<CreditRule[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<'rules' | 'referrals' | 'history' | 'apply'>('rules');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [origin, setOrigin] = useState('');

  // Apply referral form
  const [applyCode, setApplyCode] = useState('');
  const [isApplying, setIsApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applySuccess, setApplySuccess] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
    loadData();
  }, [userUuid, userId]);

  const getReferralUrl = () => {
    if (origin && wallet?.referralCode) return `${origin}/register?ref=${wallet.referralCode}`;
    if (wallet?.referralLink) return wallet.referralLink;
    if (wallet?.referralCode) return `/register?ref=${wallet.referralCode}`;
    return '';
  };

  const loadData = async () => {
    setIsLoading(true);
    const targetUuid = userUuid || (userId && /^[0-9a-fA-F-]{36}$/.test(String(userId)) ? String(userId) : undefined);
    try {
      const [walletRes, txRes, refRes, rulesRes] = await Promise.allSettled([
        RewardsService.getWallet(targetUuid),
        RewardsService.getTransactions(0, 20, targetUuid),
        RewardsService.getReferrals(0, 20, targetUuid),
        RewardsService.getActiveRules(),
      ]);

      if (walletRes.status === 'fulfilled' && walletRes.value?.success && walletRes.value.data) {
        setWallet(walletRes.value.data);
      }
      if (txRes.status === 'fulfilled' && txRes.value?.success && txRes.value.data?.content) {
        setTransactions(txRes.value.data.content);
      }
      if (refRes.status === 'fulfilled' && refRes.value?.success && refRes.value.data?.content) {
        setReferrals(refRes.value.data.content);
      }
      if (rulesRes.status === 'fulfilled' && rulesRes.value?.success && Array.isArray(rulesRes.value.data)) {
        setRules(rulesRes.value.data);
      }
    } catch (err) {
      console.error('Failed to load rewards data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyCode = () => {
    if (!wallet?.referralCode) return;
    navigator.clipboard.writeText(wallet.referralCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyLink = () => {
    const link = getReferralUrl();
    if (!link) return;
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleShare = async () => {
    const code = wallet?.referralCode || '';
    const link = getReferralUrl();
    const shareText = `Join me on Athlon Sports! Use my referral code ${code} to claim welcome reward credits for tournaments: ${link}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Athlon Sports Referral',
          text: shareText,
          url: link,
        });
      } catch (err) {
        handleCopyLink();
      }
    } else {
      handleCopyLink();
    }
  };

  const handleWhatsAppShare = () => {
    const code = wallet?.referralCode || '';
    const link = getReferralUrl();
    const shareText = encodeURIComponent(
      `Join me on Athlon Sports! Use my referral code *${code}* to claim welcome reward credits: ${link}`
    );
    window.open(`https://api.whatsapp.com/send?text=${shareText}`, '_blank');
  };

  const handleApplyReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyCode.trim()) return;
    setIsApplying(true);
    setApplyError(null);
    setApplySuccess(null);

    const targetUuid = userUuid || (userId && /^[0-9a-fA-F-]{36}$/.test(String(userId)) ? String(userId) : undefined);
    try {
      const res = await RewardsService.applyReferral(applyCode.trim(), targetUuid);
      if (res.success) {
        setApplySuccess('Referral code applied successfully! Welcome bonus credits have been credited to your wallet.');
        setApplyCode('');
        setWallet(res.data);
        loadData();
      } else {
        setApplyError(res.message || 'Failed to apply referral code');
      }
    } catch (err: any) {
      setApplyError(err.data?.message || err.message || 'Failed to apply referral code');
    } finally {
      setIsApplying(false);
    }
  };

  // Dynamic Rule helpers
  const getRule = (key: string, defaultAmount: number) => {
    const r = rules.find((item) => item.ruleKey === key);
    return r?.creditAmount ?? defaultAmount;
  };

  const referrerBonus = getRule('REFERRAL_SIGNUP_REFERRER', 50);
  const refereeBonus = getRule('REFERRAL_SIGNUP_REFEREE', 25);
  const organizerBonus = getRule('TOURNAMENT_CONDUCTED_ORGANIZER', 100);
  const playerBonus = getRule('TOURNAMENT_PARTICIPATION_PLAYER', 20);
  const organizerSubCost = getRule('ORGANIZER_SUBSCRIPTION_CREDIT_COST', 500);

  const progressPercent = Math.min(100, Math.round(((wallet?.balance ?? 0) / organizerSubCost) * 100));

  return (
    <div className="min-h-screen bg-background text-foreground pb-24 selection:bg-primary selection:text-black">

      {/* ========================================================================= */}
      {/* 📱 MOBILE VIEW (< 640px) - COMPACT, THEME-DRIVEN REWARDS EXPERIENCE       */}
      {/* ========================================================================= */}
      <div className="block sm:hidden">
        {/* ── Mobile Top Sticky Bar ────────────────────────────────────────── */}
        <header className="sticky top-0 z-40 bg-background/85 backdrop-blur-xl border-b border-border/60 px-3.5 py-2.5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-8 h-8 rounded-xl bg-card border border-border/80 flex items-center justify-center text-foreground/80 active:scale-95 transition-transform cursor-pointer"
            aria-label="Go back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 font-black text-sm tracking-tight text-foreground">
            <Gift className="w-4 h-4 text-primary" />
            <span>Athlon Rewards</span>
          </div>

          <div
            className="flex items-center gap-1 px-2.5 py-1 rounded-full border font-black font-mono text-xs text-primary"
            style={{
              backgroundColor: 'var(--athlon-primary-soft)',
              borderColor: 'var(--athlon-primary)',
            }}
          >
            <Coins className="w-3.5 h-3.5" />
            <span>{wallet?.balance ?? 0}</span>
          </div>
        </header>

        {/* ── Mobile Content Wrapper ──────────────────────────────────────── */}
        <div className="px-3.5 py-3 space-y-3">
          {/* ── 1. Compact Wallet & Free Pass Card ────────────────────────── */}
          <div className="relative overflow-hidden rounded-2xl p-3.5 bg-card border border-border/80 shadow-xs space-y-3">
            {/* Balance + Status Row */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[9.5px] font-black uppercase tracking-wider text-text-muted">
                  Available Credits
                </div>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span className="text-3xl font-black tracking-tight text-foreground font-mono leading-none tabular-nums">
                    {wallet?.balance ?? 0}
                  </span>
                  <span className="text-xs font-black text-primary uppercase tracking-wider">
                    PTS
                  </span>
                </div>
              </div>

              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9.5px] font-black uppercase tracking-wider text-primary"
                style={{
                  backgroundColor: 'var(--athlon-primary-soft)',
                  borderColor: 'var(--athlon-primary)',
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                Active
              </span>
            </div>

            {/* Inline Organizer Free Pass Progress */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-foreground font-bold flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span>Organizer Free Pass</span>
                </span>
                <span className="font-mono font-black text-foreground tabular-nums">
                  {wallet?.balance ?? 0}/{organizerSubCost}
                  <span className="text-text-muted font-semibold ml-1">({progressPercent}%)</span>
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-surface border border-border/50 overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {/* Compact 3-Column Metrics Strip */}
            <div className="grid grid-cols-3 divide-x divide-border/70 pt-2.5 border-t border-border/60 text-center">
              <div>
                <span className="text-[9px] font-bold text-text-muted uppercase block leading-none">
                  Earned
                </span>
                <span className="text-xs font-black font-mono text-primary mt-1 block tabular-nums">
                  +{wallet?.totalEarned ?? 0}
                </span>
              </div>
              <div>
                <span className="text-[9px] font-bold text-text-muted uppercase block leading-none">
                  Redeemed
                </span>
                <span className="text-xs font-black font-mono text-foreground mt-1 block tabular-nums">
                  -{wallet?.totalSpent ?? 0}
                </span>
              </div>
              <div>
                <span className="text-[9px] font-bold text-text-muted uppercase block leading-none">
                  Invited
                </span>
                <span className="text-xs font-black font-mono text-foreground mt-1 block tabular-nums">
                  {wallet?.totalReferralsCount ?? 0}
                </span>
              </div>
            </div>
          </div>

          {/* ── 2. Compact Referral Voucher Card ──────────────────────────── */}
          <div className="rounded-2xl p-3.5 bg-card border border-border/80 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-xs font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span>Your Referral Code</span>
                </h2>
              </div>
              <span
                className="text-[10px] font-black px-2 py-0.5 rounded-full border text-primary shrink-0"
                style={{
                  backgroundColor: 'var(--athlon-primary-soft)',
                  borderColor: 'var(--athlon-primary)',
                }}
              >
                +{referrerBonus} Pts Each
              </span>
            </div>

            {/* Dashed Code Strip */}
            <div className="px-3 py-2 rounded-xl bg-surface border border-dashed border-primary/45 flex items-center justify-between gap-2">
              <span className="text-base font-black text-foreground font-mono tracking-widest truncate">
                {wallet?.referralCode || 'LOADING...'}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="h-8 px-3 rounded-lg bg-primary text-primary-foreground text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all shrink-0 cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            {/* One-Tap Share Buttons */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="h-9 rounded-xl bg-surface hover:border-primary/50 border border-border/80 text-foreground font-bold text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5 text-primary" />
                <span>WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="h-9 rounded-xl bg-primary text-primary-foreground font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                style={{ boxShadow: '0 4px 12px var(--athlon-primary-glow)' }}
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Link</span>
              </button>
            </div>

            <div className="flex items-center justify-between text-[10px] text-text-muted pt-0.5">
              <span>
                Friend gets <strong className="text-foreground">+{refereeBonus} pts</strong> on signup
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="text-primary font-bold hover:underline cursor-pointer"
              >
                {copiedLink ? 'Link Copied!' : 'Copy Link'}
              </button>
            </div>
          </div>

          {/* ── 3. Compact Segmented Tab Bar ──────────────────────────────── */}
          <div className="grid grid-cols-4 p-1 bg-card border border-border/80 rounded-xl gap-1 shadow-xs">
            {(
              [
                { id: 'rules', label: 'Earn', icon: Sparkles },
                { id: 'referrals', label: 'Invites', icon: Users, badge: referrals.length > 0 },
                { id: 'history', label: 'Ledger', icon: Clock },
                { id: 'apply', label: 'Redeem', icon: Send },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative py-2 px-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer ${
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-text-muted hover:text-foreground'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{tab.label}</span>
                  {'badge' in tab && tab.badge && !isSelected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* ── 4. Mobile Tab Content Panels ──────────────────────────────── */}

          {/* TAB 1: HOW TO EARN */}
          {activeTab === 'rules' && (
            <div className="rounded-2xl bg-card border border-border/80 divide-y divide-border/60 shadow-xs overflow-hidden">
              {[
                {
                  icon: Gift,
                  title: 'Invite Athletes',
                  desc: `Earn ${referrerBonus} pts when a friend signs up with your code.`,
                  pts: `+${referrerBonus}`,
                },
                {
                  icon: Trophy,
                  title: 'Host Tournaments',
                  desc: `Awarded ${organizerBonus} pts for concluding verified events.`,
                  pts: `+${organizerBonus}`,
                },
                {
                  icon: Award,
                  title: 'Play & Compete',
                  desc: `Earn ${playerBonus} pts for entering tournament draws.`,
                  pts: `+${playerBonus}`,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="p-3 flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 text-primary"
                        style={{
                          backgroundColor: 'var(--athlon-primary-soft)',
                          borderColor: 'var(--athlon-primary)',
                        }}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-black text-foreground leading-tight">
                          {item.title}
                        </h4>
                        <p className="text-[10.5px] text-text-muted mt-0.5 leading-snug">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                    <span
                      className="text-[10.5px] font-black font-mono px-2 py-0.5 rounded-full border text-primary shrink-0"
                      style={{
                        backgroundColor: 'var(--athlon-primary-soft)',
                        borderColor: 'var(--athlon-primary)',
                      }}
                    >
                      {item.pts} Pts
                    </span>
                  </div>
                );
              })}

              <div className="p-3 bg-surface/60 flex items-start gap-2">
                <Zap className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                <p className="text-[11px] text-text-secondary leading-snug">
                  Reach <strong className="text-foreground">{organizerSubCost} credits</strong> to unlock the{' '}
                  <strong className="text-primary">Free Organizer Pass</strong> with zero platform fees.
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: MY REFERRALS */}
          {activeTab === 'referrals' && (
            <div className="rounded-2xl bg-card border border-border/80 shadow-xs overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-border/60 flex items-center justify-between">
                <h3 className="text-[11px] font-black text-foreground uppercase tracking-wider">
                  Invited Friends ({referrals.length})
                </h3>
                <span className="text-[10px] font-semibold text-text-muted">Live</span>
              </div>

              {referrals.length === 0 ? (
                <div className="py-8 px-4 text-center space-y-2">
                  <Users className="w-7 h-7 text-text-muted opacity-40 mx-auto" />
                  <div className="text-xs font-black text-foreground">No Invites Yet</div>
                  <p className="text-[11px] text-text-muted max-w-xs mx-auto">
                    Share your code with friends to start earning credits.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border/60">
                  {referrals.map((ref) => (
                    <div key={ref.referralUuid} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-8 h-8 rounded-xl border flex items-center justify-center text-primary font-black text-xs shrink-0"
                          style={{
                            backgroundColor: 'var(--athlon-primary-soft)',
                            borderColor: 'var(--athlon-primary)',
                          }}
                        >
                          {ref.refereeName?.charAt(0)?.toUpperCase() || 'U'}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-foreground truncate">
                            {ref.refereeName || 'Athlete'}
                          </div>
                          <div className="text-[10px] text-text-muted">
                            {new Date(ref.completedAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-black font-mono text-primary">
                          +{ref.creditsAwarded} Pts
                        </span>
                        <div className="text-[9px] font-bold text-text-muted uppercase">
                          {ref.status}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: LEDGER */}
          {activeTab === 'history' && (
            <div className="rounded-2xl bg-card border border-border/80 shadow-xs overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-border/60 flex items-center justify-between">
                <h3 className="text-[11px] font-black text-foreground uppercase tracking-wider">
                  Transaction Ledger
                </h3>
                <span className="text-[10px] font-semibold text-text-muted">
                  {transactions.length} entries
                </span>
              </div>

              {transactions.length === 0 ? (
                <div className="py-8 px-4 text-center space-y-2">
                  <Clock className="w-7 h-7 text-text-muted opacity-40 mx-auto" />
                  <div className="text-xs font-black text-foreground">No Transactions Yet</div>
                  <p className="text-[11px] text-text-muted">Your credit history will appear here.</p>
                </div>
              ) : (
                <div className="divide-y divide-border/60">
                  {transactions.map((tx) => {
                    const isCredit = tx.transactionType === 'CREDIT';
                    return (
                      <div key={tx.transactionUuid} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                              isCredit ? 'bg-primary/12 text-primary' : 'bg-error/12 text-error'
                            }`}
                          >
                            {isCredit ? (
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-foreground truncate">
                              {tx.description}
                            </div>
                            <div className="text-[10px] text-text-muted">
                              {new Date(tx.createdAt).toLocaleDateString()} · Bal: {tx.balanceAfter} pts
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span
                            className={`text-xs font-black font-mono ${
                              isCredit ? 'text-primary' : 'text-error'
                            }`}
                          >
                            {isCredit ? `+${tx.amount}` : `-${tx.amount}`} pts
                          </span>
                          <div className="text-[9px] font-bold text-text-muted uppercase">
                            {tx.sourceType}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: REDEEM / APPLY CODE */}
          {activeTab === 'apply' && (
            <div className="p-3.5 rounded-2xl bg-card border border-border/80 shadow-xs space-y-3">
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-foreground">
                  Redeem Invite Code
                </h3>
                <p className="text-[11px] text-text-muted mt-0.5">
                  Enter a friend&apos;s code to claim <strong className="text-primary">+{refereeBonus} credits</strong>.
                </p>
              </div>

              {applySuccess && (
                <div className="p-2.5 rounded-xl bg-primary/12 border border-primary/30 text-primary text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{applySuccess}</span>
                </div>
              )}

              {applyError && (
                <div className="p-2.5 rounded-xl bg-error/12 border border-error/30 text-error text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{applyError}</span>
                </div>
              )}

              <form onSubmit={handleApplyReferral} className="space-y-2.5">
                <input
                  type="text"
                  placeholder="ENTER REFERRAL CODE"
                  value={applyCode}
                  onChange={(e) => setApplyCode(e.target.value.toUpperCase())}
                  className="w-full h-11 px-3.5 rounded-xl border border-border bg-surface text-sm font-mono font-black tracking-widest uppercase text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary transition-all text-center"
                />

                <button
                  type="submit"
                  disabled={isApplying || !applyCode.trim()}
                  className="w-full h-10 rounded-xl bg-primary text-primary-foreground font-black text-xs uppercase tracking-wider hover:brightness-110 disabled:opacity-45 transition-all flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isApplying ? 'Applying…' : `Claim +${refereeBonus} Welcome Bonus`}</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 💻 DESKTOP VIEW (sm: >= 640px) - UNIFIED EDITORIAL REWARDS STUDIO         */}
      {/* ========================================================================= */}
      <div className="hidden sm:block">
        {/* ── 1. Full-Width Editorial Header ── */}
        <section className="relative w-full border-b border-border/70 bg-card/40 overflow-hidden">
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div
              className="absolute -top-24 right-1/4 w-[480px] h-[300px] rounded-full blur-[110px] opacity-30"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 py-10 lg:py-12">
            <div className="flex items-end justify-between gap-8">
              <div className="space-y-2.5 max-w-2xl">
                <div
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[11px] font-bold"
                  style={{
                    backgroundColor: 'var(--athlon-primary-soft)',
                    borderColor: 'color-mix(in srgb, var(--athlon-primary) 24%, transparent)',
                    color: 'var(--athlon-primary)',
                  }}
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>Athlon Rewards &amp; Credits</span>
                </div>
                <h1 className="text-3xl lg:text-4xl font-black text-foreground tracking-tight leading-tight">
                  Referrals &amp; <span className="text-primary">Rewards</span>
                </h1>
                <p className="text-sm text-text-muted leading-relaxed">
                  Earn credits by inviting friends and conducting tournaments. Redeem credits to activate the Tournament Organizer subscription and host free tournaments.
                </p>
              </div>

              {/* 2 Compact Highlight Pills */}
              <div className="flex items-center gap-3 shrink-0">
                <div className="px-4 py-2.5 rounded-2xl bg-card border border-border/80 flex items-center gap-2.5 shadow-xs">
                  <Coins className="w-4 h-4 text-primary shrink-0" />
                  <div>
                    <div className="text-xs font-black text-foreground leading-tight tabular-nums">
                      {wallet?.balance ?? 0} Credits
                    </div>
                    <div className="text-[10.5px] text-text-muted">Available balance</div>
                  </div>
                </div>
                <div className="px-4 py-2.5 rounded-2xl bg-card border border-border/80 flex items-center gap-2.5 shadow-xs">
                  <Users className="w-4 h-4 text-primary shrink-0" />
                  <div>
                    <div className="text-xs font-black text-foreground leading-tight tabular-nums">
                      {wallet?.totalReferralsCount ?? 0} Athletes
                    </div>
                    <div className="text-[10.5px] text-text-muted">Successfully invited</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 2. Main Content ── */}
        <main className="max-w-7xl mx-auto px-6 lg:px-8 pt-6 space-y-6">
          {/* Top 2-Column Bento: Referral Sharing + Wallet & Organizer Pass */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Exclusive Referral Code Card */}
            <div className="lg:col-span-7 p-6 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <h2 className="text-base font-black text-foreground">Your Exclusive Referral Code</h2>
                  </div>
                  <p className="text-xs text-text-muted leading-relaxed">
                    Share with fellow players — you earn{' '}
                    <strong className="text-primary font-bold">+{referrerBonus} credits</strong> per signup and they
                    receive <strong className="text-foreground font-bold">+{refereeBonus} credits</strong>.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleWhatsAppShare}
                    className="h-9 px-3 rounded-xl border border-border/80 bg-surface hover:border-primary/40 text-xs font-bold text-foreground inline-flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-primary" />
                    <span>WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="h-9 px-3.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold inline-flex items-center gap-1.5 hover:brightness-110 transition-all cursor-pointer shadow-xs"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Referral Code */}
                <div className="px-4 py-3 rounded-xl bg-surface border border-dashed border-primary/40 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block">
                      Referral Code
                    </span>
                    <span className="text-base font-black text-foreground font-mono tracking-wider truncate block mt-0.5">
                      {wallet?.referralCode || 'LOADING...'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="h-8 px-3 rounded-lg bg-card border border-border/80 hover:border-primary/40 text-xs font-bold text-foreground inline-flex items-center gap-1.5 shrink-0 transition-all cursor-pointer"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-primary" />
                        <span className="text-primary">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-text-muted" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Invite Link */}
                <div className="px-4 py-3 rounded-xl bg-surface border border-border/80 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted block">
                      Invite Link
                    </span>
                    <span className="text-xs font-semibold text-foreground/80 truncate block mt-1" suppressHydrationWarning>
                      {getReferralUrl() || 'Generating link...'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="h-8 px-3 rounded-lg bg-card border border-border/80 hover:border-primary/40 text-xs font-bold text-foreground inline-flex items-center gap-1.5 shrink-0 transition-all cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-primary" />
                        <span className="text-primary">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-text-muted" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Wallet Summary & Organizer Pass Progress */}
            <div className="lg:col-span-5 p-6 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col justify-between space-y-5">
              <div className="grid grid-cols-3 divide-x divide-border/70 rounded-xl bg-surface border border-border/70 py-3 text-center">
                <div className="px-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted block">
                    Balance
                  </span>
                  <span className="text-lg font-black font-mono text-foreground tabular-nums mt-0.5 block">
                    {wallet?.balance ?? 0}
                  </span>
                </div>
                <div className="px-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted block">
                    Earned
                  </span>
                  <span className="text-lg font-black font-mono text-primary tabular-nums mt-0.5 block">
                    +{wallet?.totalEarned ?? 0}
                  </span>
                </div>
                <div className="px-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted block">
                    Redeemed
                  </span>
                  <span className="text-lg font-black font-mono text-foreground/75 tabular-nums mt-0.5 block">
                    -{wallet?.totalSpent ?? 0}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-xs font-black text-foreground">Organizer Subscription Pass</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-foreground tabular-nums">
                    {wallet?.balance ?? 0} / {organizerSubCost} pts
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface border border-border/60 overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="text-[11.5px] text-text-muted leading-relaxed">
                  Redeem <strong className="text-foreground">{organizerSubCost} credits</strong> to unlock the
                  Tournament Organizer plan and host free tournaments with 0 platform charges.
                </p>
              </div>
            </div>
          </div>

          {/* ── 3. Clean Unboxed Section Tabs ── */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'rules', label: 'How to Earn', icon: Sparkles },
                { id: 'referrals', label: 'My Referrals', icon: Users, count: referrals.length },
                { id: 'history', label: 'Credit Ledger', icon: Clock, count: transactions.length },
                { id: 'apply', label: 'Apply Code', icon: Send },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer inline-flex items-center gap-2 border shrink-0 ${
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                      : 'bg-card border-border/80 text-foreground/75 hover:border-primary/40 hover:text-foreground'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                  {'count' in tab && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold leading-none ${
                        isSelected
                          ? 'bg-primary-foreground/20 text-primary-foreground'
                          : 'bg-surface text-text-muted'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* ── TAB 1: HOW TO EARN & DYNAMIC RULES ── */}
          {activeTab === 'rules' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    icon: Gift,
                    title: 'Invite New Athletes',
                    bonus: `+${referrerBonus} Credits`,
                    desc: `Earn ${referrerBonus} credit points whenever a friend registers an account on Athlon using your referral code.`,
                  },
                  {
                    icon: Trophy,
                    title: 'Conduct Tournaments',
                    bonus: `+${organizerBonus} Credits`,
                    desc: `Organizers earn ${organizerBonus} credit points upon successfully organizing and completing each sports tournament.`,
                  },
                  {
                    icon: Award,
                    title: 'Play & Compete',
                    bonus: `+${playerBonus} Credits`,
                    desc: `Athletes earn ${playerBonus} credit points for entering, playing, and finishing category fixtures in tournaments.`,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="p-5 rounded-2xl border border-border/80 bg-card space-y-3 shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className="w-9 h-9 rounded-xl border border-primary/20 flex items-center justify-center text-primary shrink-0"
                          style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span
                          className="text-xs font-bold px-2.5 py-1 rounded-full border border-primary/25 text-primary"
                          style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                        >
                          {item.bonus}
                        </span>
                      </div>
                      <h3 className="text-sm font-black text-foreground">{item.title}</h3>
                      <p className="text-xs text-text-muted leading-relaxed">{item.desc}</p>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs space-y-4">
                <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider">
                  <Zap className="w-3.5 h-3.5" />
                  <span>How to use your credits</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-surface border border-border/70 space-y-1.5">
                    <h4 className="text-xs font-black text-foreground">Free Tournament Organizer Subscription</h4>
                    <p className="text-xs text-text-muted leading-relaxed">
                      When you accumulate {organizerSubCost} credits, you can activate the Tournament Organizer
                      subscription to host unlimited brackets, live scoring, and public draw sheets at zero cost.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-surface border border-border/70 space-y-1.5">
                    <h4 className="text-xs font-black text-foreground">Dynamic Admin Credit Settings</h4>
                    <p className="text-xs text-text-muted leading-relaxed">
                      All credit reward amounts and redemption costs are dynamically calibrated from the platform
                      administration console for special events and league seasons.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── TAB 2: MY REFERRALS ── */}
          {activeTab === 'referrals' && (
            <div className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between">
                <h3 className="text-sm font-black text-foreground">Invited Athletes ({referrals.length})</h3>
                <span className="text-xs text-text-muted">Real-time status</span>
              </div>

              {referrals.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <Users className="w-8 h-8 text-text-muted/40 mx-auto" />
                  <h4 className="text-sm font-black text-foreground">No referrals yet</h4>
                  <p className="text-xs text-text-muted max-w-sm mx-auto">
                    Share your code <strong className="text-foreground">{wallet?.referralCode}</strong> with friends to
                    earn your first +{referrerBonus} credits.
                  </p>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="h-9 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs inline-flex items-center gap-1.5 hover:brightness-110 transition-all cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share Code</span>
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-border/60">
                  {referrals.map((ref) => (
                    <div key={ref.referralUuid} className="px-6 py-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl border border-primary/20 flex items-center justify-center text-primary font-black text-xs shrink-0"
                          style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                        >
                          {ref.refereeName.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-foreground truncate">{ref.refereeName}</div>
                          <div className="text-xs text-text-muted truncate">
                            {ref.refereePhone} · Joined {new Date(ref.completedAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-mono font-black text-primary block">
                          +{ref.creditsAwarded} pts
                        </span>
                        <div className="text-[10px] font-semibold text-text-muted uppercase">{ref.status}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── TAB 3: CREDIT LEDGER HISTORY ── */}
          {activeTab === 'history' && (
            <div className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between">
                <h3 className="text-sm font-black text-foreground">Credit Ledger History</h3>
                <span className="text-xs text-text-muted">Audit trail</span>
              </div>

              {transactions.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <Clock className="w-8 h-8 text-text-muted/40 mx-auto" />
                  <h4 className="text-sm font-black text-foreground">No transactions recorded</h4>
                  <p className="text-xs text-text-muted">Your credits earned or redeemed will appear here.</p>
                </div>
              ) : (
                <div className="divide-y divide-border/60">
                  {transactions.map((tx) => {
                    const isCredit = tx.transactionType === 'CREDIT';
                    return (
                      <div key={tx.transactionUuid} className="px-6 py-3.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                              isCredit
                                ? 'border-primary/25 text-primary'
                                : 'bg-error/10 border-error/25 text-error'
                            }`}
                            style={isCredit ? { backgroundColor: 'var(--athlon-primary-soft)' } : undefined}
                          >
                            {isCredit ? (
                              <ArrowDownLeft className="w-4 h-4" />
                            ) : (
                              <ArrowUpRight className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-foreground truncate">{tx.description}</div>
                            <div className="text-xs text-text-muted truncate">
                              {new Date(tx.createdAt).toLocaleDateString()} · Balance: {tx.balanceAfter} pts
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span
                            className={`text-xs font-mono font-black ${
                              isCredit ? 'text-primary' : 'text-error'
                            }`}
                          >
                            {isCredit ? `+${tx.amount}` : `-${tx.amount}`} pts
                          </span>
                          <div className="text-[10px] font-semibold text-text-muted uppercase">{tx.sourceType}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── TAB 4: APPLY REFERRAL CODE ── */}
          {activeTab === 'apply' && (
            <div className="p-6 rounded-2xl border border-border/80 bg-card shadow-xs space-y-5 max-w-xl">
              <div className="space-y-1">
                <h3 className="text-base font-black text-foreground">Have a Friend&apos;s Referral Code?</h3>
                <p className="text-xs text-text-muted">
                  Enter an invitation code to claim your{' '}
                  <strong className="text-primary font-bold">+{refereeBonus} credits</strong> welcome bonus.
                </p>
              </div>

              {applySuccess && (
                <div
                  className="p-3.5 rounded-xl border border-primary/30 text-primary text-xs font-semibold flex items-center gap-2"
                  style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{applySuccess}</span>
                </div>
              )}

              {applyError && (
                <div className="p-3.5 rounded-xl bg-error/10 border border-error/25 text-error text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{applyError}</span>
                </div>
              )}

              <form onSubmit={handleApplyReferral} className="flex items-end gap-3">
                <div className="flex-1">
                  <label className="text-[11px] font-semibold text-text-muted block mb-1.5">Referral Code</label>
                  <input
                    type="text"
                    placeholder="e.g. ATH8K9X2M"
                    value={applyCode}
                    onChange={(e) => setApplyCode(e.target.value.toUpperCase())}
                    className="w-full h-11 px-4 rounded-xl border border-border/80 text-sm font-mono font-bold tracking-wider uppercase focus:outline-none focus:border-primary transition-all bg-surface text-foreground placeholder:text-text-muted/60"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isApplying || !applyCode.trim()}
                  className="h-11 px-5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:brightness-110 disabled:opacity-45 transition-all inline-flex items-center gap-2 shrink-0 cursor-pointer shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isApplying ? 'Applying...' : `Claim +${refereeBonus} Pts`}</span>
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
