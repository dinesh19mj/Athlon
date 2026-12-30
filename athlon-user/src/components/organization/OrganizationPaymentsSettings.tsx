import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Building2,
  ShieldCheck,
  Zap,
  Loader2,
  RefreshCw,
  Power,
  Lock,
  QrCode,
  Banknote,
  Save,
  HelpCircle,
  Copy,
  Check,
  Sparkles,
  Layers,
  Landmark,
  Smartphone,
  Eye,
  EyeOff,
  User,
  Hash,
  ArrowRight,
  Shield
} from 'lucide-react';
import {
  PaymentApi,
  OrganizationPaymentConfigDto,
  PaymentMode
} from '@/lib/api/payment';

interface OrganizationPaymentsSettingsProps {
  organizationId: string;
  organizationName: string;
  organizationType: string;
}

export const OrganizationPaymentsSettings: React.FC<OrganizationPaymentsSettingsProps> = ({
  organizationId,
  organizationName,
  organizationType,
}) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [enabling, setEnabling] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [config, setConfig] = useState<OrganizationPaymentConfigDto | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form State
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('BOTH');
  const [offlineUpiId, setOfflineUpiId] = useState('');
  const [offlineUpiQrUrl, setOfflineUpiQrUrl] = useState('');
  const [offlineAccountHolder, setOfflineAccountHolder] = useState('');
  const [offlineAccountNumber, setOfflineAccountNumber] = useState('');
  const [offlineIfscCode, setOfflineIfscCode] = useState('');
  const [offlineBankName, setOfflineBankName] = useState('');
  const [offlineInstructions, setOfflineInstructions] = useState('');
  const [offlineCashAllowed, setOfflineCashAllowed] = useState(true);
  const [offlineUpiAllowed, setOfflineUpiAllowed] = useState(true);
  const [offlineBankTransferAllowed, setOfflineBankTransferAllowed] = useState(true);

  // UI Interactive state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showPlayerPreview, setShowPlayerPreview] = useState(false);

  const copyToClipboard = (text: string, key: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const fetchConfig = async () => {
    try {
      setLoading(true);
      setErrorMessage(null);
      const res = await PaymentApi.getPaymentConfig(organizationId);
      if (res?.success && res.data) {
        const d = res.data;
        setConfig(d);
        setPaymentMode(d.defaultPaymentMode || 'BOTH');
        setOfflineUpiId(d.offlineUpiId || '');
        setOfflineUpiQrUrl(d.offlineUpiQrUrl || '');
        setOfflineAccountHolder(d.offlineAccountHolder || '');
        setOfflineAccountNumber(d.offlineAccountNumber || '');
        setOfflineIfscCode(d.offlineIfscCode || '');
        setOfflineBankName(d.offlineBankName || '');
        setOfflineInstructions(d.offlineInstructions || '');
        setOfflineCashAllowed(d.offlineCashAllowed !== false);
        setOfflineUpiAllowed(d.offlineUpiAllowed !== false);
        setOfflineBankTransferAllowed(d.offlineBankTransferAllowed !== false);
      }
    } catch (err: any) {
      console.error('Failed to load payment configuration:', err);
      setErrorMessage(err?.data?.message || err?.message || 'Could not load payment settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (organizationId) {
      fetchConfig();
    }
  }, [organizationId]);

  const handleSaveConfig = async () => {
    try {
      setSaving(true);
      setErrorMessage(null);
      setSuccessMessage(null);

      const payload: Partial<OrganizationPaymentConfigDto> = {
        defaultPaymentMode: paymentMode,
        offlineUpiId,
        offlineUpiQrUrl,
        offlineAccountHolder,
        offlineAccountNumber,
        offlineIfscCode,
        offlineBankName,
        offlineInstructions,
        offlineCashAllowed,
        offlineUpiAllowed,
        offlineBankTransferAllowed,
        businessName: organizationName,
        recipientType: organizationType,
      };

      const res = await PaymentApi.updatePaymentConfig(organizationId, payload);
      if (res?.success && res.data) {
        setConfig(res.data);
        setSuccessMessage('Payment settings saved successfully!');
        setTimeout(() => setSuccessMessage(null), 4000);
      }
    } catch (err: any) {
      console.error('Failed to save payment settings:', err);
      setErrorMessage(err?.data?.message || err?.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleEnableOnlinePayments = async () => {
    try {
      setEnabling(true);
      setErrorMessage(null);
      const res = await PaymentApi.startOnboarding({
        organizationId,
        recipientType: organizationType,
        businessName: organizationName,
      });

      if (res?.success && res.data) {
        await fetchConfig();
        setSuccessMessage('Online payment capability initialized with Razorpay Route!');
        setTimeout(() => setSuccessMessage(null), 4000);
      }
    } catch (err: any) {
      console.error('Error starting payment onboarding:', err);
      setErrorMessage(err?.data?.message || err?.message || 'Failed to initialize online payments.');
    } finally {
      setEnabling(false);
    }
  };

  const handleTogglePayments = async () => {
    if (!config) return;
    try {
      setToggling(true);
      const newEnabled = !config.paymentsEnabled;
      const res = await PaymentApi.togglePaymentsEnabled(organizationId, newEnabled);
      if (res?.success && res.data) {
        setConfig((prev) => prev ? { ...prev, paymentsEnabled: newEnabled } : null);
      }
    } catch (err: any) {
      console.error('Error toggling payment status:', err);
      setErrorMessage(err?.data?.message || err?.message || 'Could not update payment status.');
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 sm:p-12 rounded-3xl bg-card/80 backdrop-blur-md border border-border/80 flex flex-col items-center justify-center text-center space-y-4 shadow-sm animate-pulse">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-black text-foreground">Loading Payment Configuration</p>
          <p className="text-xs text-foreground/50">Fetching settlement gateways and credentials...</p>
        </div>
      </div>
    );
  }

  const isOnlineActive = config && (config.onlineOnboardingStatus === 'ACTIVE' || config.onlineOnboardingStatus === 'UNDER_REVIEW');

  return (
    <>
    {/* ── MOBILE VIEW: COMPACT, STYLISH PAYMENTS STUDIO (< md) ── */}
    <div className="block md:hidden space-y-3.5 w-full pb-24 animate-in fade-in duration-300">
      {/* Compact Header Row */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-sm font-extrabold text-foreground tracking-tight truncate">
            Payment Mode
          </h2>
          <span className="px-2 py-0.5 rounded-full bg-surface border border-border/80 text-[10px] font-bold text-primary shrink-0">
            {paymentMode === 'BOTH' ? 'Hybrid' : paymentMode === 'OFFLINE_ONLY' ? 'Spot Only' : 'Online'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={fetchConfig}
            disabled={loading}
            aria-label="Sync payment settings"
            className="w-8 h-8 rounded-xl bg-card border border-border/80 flex items-center justify-center text-text-muted active:scale-95 transition-transform"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleSaveConfig}
            disabled={saving}
            className="px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs active:scale-95 disabled:opacity-50 transition-all"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Save</span>
          </button>
        </div>
      </div>

      {/* Alerts */}
      {errorMessage && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2 text-rose-500 text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
      {successMessage && (
        <div className="p-3 rounded-xl bg-primary/10 border border-primary/25 flex items-center gap-2 text-primary text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* 3-Column Mode Selector Tiles */}
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            { id: 'BOTH', label: 'Hybrid', sub: 'Online + Spot', icon: Sparkles },
            { id: 'OFFLINE_ONLY', label: 'Spot Only', sub: '0% Fees', icon: Banknote },
            { id: 'ONLINE_ONLY', label: 'Online', sub: 'Razorpay', icon: Zap },
          ] as const
        ).map((m) => {
          const Icon = m.icon;
          const active = paymentMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setPaymentMode(m.id)}
              className={`relative px-2 py-3 rounded-2xl border flex flex-col items-center justify-center gap-1.5 text-center transition-all ${
                active
                  ? 'bg-primary/10 border-primary ring-1 ring-primary/25 shadow-xs'
                  : 'bg-card border-border/80 active:scale-[0.98]'
              }`}
            >
              {active && (
                <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 rounded-full bg-primary text-white flex items-center justify-center">
                  <Check className="w-2 h-2 stroke-[3]" />
                </span>
              )}
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                  active ? 'bg-primary text-white shadow-xs' : 'bg-surface text-text-muted'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="leading-tight">
                <div className={`text-[11px] font-extrabold ${active ? 'text-primary' : 'text-foreground'}`}>
                  {m.label}
                </div>
                <div className="text-[9.5px] font-semibold text-text-muted mt-0.5">
                  {m.sub}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Offline Channels & Direct Settlement */}
      {(paymentMode === 'OFFLINE_ONLY' || paymentMode === 'BOTH') && (
        <div className="rounded-2xl bg-card border border-border/80 overflow-hidden shadow-xs">
          {/* Channels Header + 3-Col Toggles */}
          <div className="p-3.5 space-y-2.5 border-b border-border/60">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-foreground">Offline Channels</span>
              <span className="text-[10px] font-semibold text-text-muted">Tap to toggle</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {[
                { label: 'Cash', active: offlineCashAllowed, toggle: () => setOfflineCashAllowed(!offlineCashAllowed), icon: Banknote },
                { label: 'UPI / QR', active: offlineUpiAllowed, toggle: () => setOfflineUpiAllowed(!offlineUpiAllowed), icon: QrCode },
                { label: 'Bank', active: offlineBankTransferAllowed, toggle: () => setOfflineBankTransferAllowed(!offlineBankTransferAllowed), icon: Landmark },
              ].map((ch) => {
                const Icon = ch.icon;
                return (
                  <button
                    key={ch.label}
                    type="button"
                    onClick={ch.toggle}
                    className={`py-2 px-2 rounded-xl border flex items-center justify-center gap-1.5 transition-all ${
                      ch.active
                        ? 'bg-primary/12 border-primary text-primary font-extrabold'
                        : 'bg-surface/60 border-border/70 text-text-muted font-semibold opacity-65'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[11px]">{ch.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hairline-Divided UPI & Bank Fields */}
          <div className="divide-y divide-border/60">
            {/* UPI ID */}
            <div className="px-3.5 py-2.5 flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-surface text-primary text-xs font-black flex items-center justify-center shrink-0">
                @
              </span>
              <div className="flex-1 min-w-0">
                <label className="block text-[9.5px] font-bold uppercase tracking-wider text-text-muted">
                  Direct UPI ID
                </label>
                <input
                  type="text"
                  value={offlineUpiId}
                  onChange={(e) => setOfflineUpiId(e.target.value)}
                  placeholder="name@okbank"
                  className="w-full bg-transparent text-xs font-semibold font-mono text-foreground outline-none mt-0.5 placeholder:text-text-muted/50"
                />
              </div>
              {offlineUpiId && (
                <button
                  type="button"
                  onClick={() => copyToClipboard(offlineUpiId, 'upi')}
                  className="p-1.5 rounded-lg bg-surface text-primary shrink-0"
                  aria-label="Copy UPI ID"
                >
                  {copiedKey === 'upi' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>

            {/* UPI QR URL */}
            <div className="px-3.5 py-2.5 flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-surface text-text-muted flex items-center justify-center shrink-0">
                <QrCode className="w-3.5 h-3.5" />
              </span>
              <div className="flex-1 min-w-0">
                <label className="block text-[9.5px] font-bold uppercase tracking-wider text-text-muted">
                  QR Image URL (Optional)
                </label>
                <input
                  type="text"
                  value={offlineUpiQrUrl}
                  onChange={(e) => setOfflineUpiQrUrl(e.target.value)}
                  placeholder="https://.../qr.png"
                  className="w-full bg-transparent text-xs font-medium text-foreground outline-none mt-0.5 placeholder:text-text-muted/50"
                />
              </div>
            </div>

            {/* Bank Details */}
            <div className="p-3.5 space-y-2.5 bg-surface/30">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-foreground">
                <Landmark className="w-3.5 h-3.5 text-primary" />
                <span>Bank Details (Optional)</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={offlineAccountHolder}
                  onChange={(e) => setOfflineAccountHolder(e.target.value)}
                  placeholder="Account Holder"
                  className="w-full px-3 py-2 rounded-xl bg-card border border-border/80 text-xs font-medium text-foreground outline-none focus:border-primary"
                />
                <input
                  type="text"
                  value={offlineAccountNumber}
                  onChange={(e) => setOfflineAccountNumber(e.target.value)}
                  placeholder="Account Number"
                  className="w-full px-3 py-2 rounded-xl bg-card border border-border/80 text-xs font-mono font-medium text-foreground outline-none focus:border-primary"
                />
                <input
                  type="text"
                  value={offlineIfscCode}
                  onChange={(e) => setOfflineIfscCode(e.target.value.toUpperCase())}
                  placeholder="IFSC Code"
                  className="w-full px-3 py-2 rounded-xl bg-card border border-border/80 text-xs font-mono uppercase font-medium text-foreground outline-none focus:border-primary"
                />
                <input
                  type="text"
                  value={offlineBankName}
                  onChange={(e) => setOfflineBankName(e.target.value)}
                  placeholder="Bank Name"
                  className="w-full px-3 py-2 rounded-xl bg-card border border-border/80 text-xs font-medium text-foreground outline-none focus:border-primary"
                />
              </div>

              <textarea
                rows={2}
                value={offlineInstructions}
                onChange={(e) => setOfflineInstructions(e.target.value)}
                placeholder="Checkout instructions for players (optional)..."
                className="w-full px-3 py-2 rounded-xl bg-card border border-border/80 text-xs font-medium text-foreground outline-none focus:border-primary resize-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Razorpay Online Gateway */}
      {(paymentMode === 'ONLINE_ONLY' || paymentMode === 'BOTH') && (
        <div className="rounded-2xl bg-card border border-border/80 p-3.5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-primary/12 text-primary flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-foreground">Razorpay Gateway</div>
                <div className="text-[10.5px] text-text-muted">
                  {isOnlineActive ? 'Connected for online payouts' : 'Not connected yet'}
                </div>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold uppercase ${
                isOnlineActive
                  ? 'bg-primary/12 text-primary'
                  : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
              }`}
            >
              {isOnlineActive ? 'Active' : 'Setup'}
            </span>
          </div>

          {!isOnlineActive ? (
            <button
              type="button"
              onClick={handleEnableOnlinePayments}
              disabled={enabling}
              className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-50"
            >
              {enabling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
              <span>{enabling ? 'Connecting...' : 'Connect Razorpay'}</span>
            </button>
          ) : (
            <div className="pt-2.5 border-t border-border/60 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-foreground">Accept Online Orders</div>
                <div className="text-[10.5px] text-text-muted font-mono">
                  {config?.maskedBankAccount || 'acc_connected'}
                </div>
              </div>
              <button
                type="button"
                onClick={handleTogglePayments}
                disabled={toggling}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                  config?.paymentsEnabled ? 'bg-primary justify-end' : 'bg-surface border border-border justify-start'
                }`}
              >
                <div className="w-5 h-5 rounded-full bg-white shadow-sm flex items-center justify-center">
                  {toggling && <Loader2 className="w-2.5 h-2.5 text-primary animate-spin" />}
                </div>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Bottom Save CTA */}
      <button
        type="button"
        onClick={handleSaveConfig}
        disabled={saving}
        className="w-full py-3 rounded-2xl bg-primary text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        <span>{saving ? 'Saving...' : 'Save Changes'}</span>
      </button>
    </div>

    {/* ── DESKTOP VIEW (UNTOUCHED, md+) ── */}
    <div className="hidden md:block space-y-4 sm:space-y-5 w-full pb-20 sm:pb-6 animate-in fade-in duration-300">
      {/* ── 1. Top Header Card ── */}
      <div className="rounded-2xl p-4 sm:p-5 bg-card border border-border/80 shadow-xs transition-all">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
          <div className="flex items-center sm:items-start gap-3 sm:gap-3.5">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>

            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
                  Payments &amp; Settlements
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-surface border border-border/80 text-text-muted text-[10px] font-semibold uppercase tracking-wide">
                  {paymentMode === 'BOTH' ? 'Hybrid Mode' : paymentMode === 'OFFLINE_ONLY' ? 'Spot / UPI Only' : 'Online Gateway'}
                </span>
              </div>
              <p className="text-xs text-text-muted leading-relaxed max-w-xl">
                Accept online registrations via Razorpay, collect spot cash at venue desk, or share direct UPI &amp; bank details.
              </p>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
            <button
              onClick={fetchConfig}
              disabled={loading}
              title="Refresh credentials from server"
              className="p-2 sm:px-3 sm:py-2 rounded-xl bg-surface border border-border/80 text-foreground/75 hover:text-foreground text-xs font-semibold transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>
            <button
              onClick={handleSaveConfig}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-xs active:scale-95 transition-all shadow-xs flex items-center gap-2 disabled:opacity-50 hover:opacity-90 cursor-pointer"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save Changes</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Alerts ── */}
      {errorMessage && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-3 text-rose-500 text-xs font-bold animate-in fade-in duration-200">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="leading-snug">{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 text-emerald-500 text-xs font-bold animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="leading-snug">{successMessage}</span>
        </div>
      )}

      {/* ── STEP 1: Payment Acceptance Mode ── */}
      <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border/80 space-y-3.5 sm:space-y-4 shadow-xs transition-all">
        <div className="flex items-center justify-between">
          <div>
            <span
              className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5"
              style={{ color: 'var(--athlon-primary)' }}
            >
              <span>01</span>
              <span className="text-foreground/30">•</span>
              <span>Core Policy</span>
            </span>
            <h3 className="text-sm sm:text-base font-black text-foreground mt-0.5">
              Payment Acceptance Mode
            </h3>
            <p className="text-[11px] sm:text-xs text-foreground/60 mt-0.5 leading-relaxed">
              Choose how players can pay when registering for your tournaments and bookings.
            </p>
          </div>
        </div>

        {/* 3 Mode Selection Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3.5 pt-1">
          {/* 1. Hybrid (BOTH) */}
          <button
            type="button"
            onClick={() => setPaymentMode('BOTH')}
            className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all relative flex flex-col justify-between group active:scale-[0.99] cursor-pointer ${
              paymentMode === 'BOTH'
                ? 'shadow-md ring-1'
                : 'hover:border-foreground/20 hover:bg-foreground/[0.02]'
            }`}
            style={{
              backgroundColor: paymentMode === 'BOTH' ? 'var(--athlon-primary-soft)' : 'var(--athlon-card)',
              borderColor: paymentMode === 'BOTH' ? 'var(--athlon-primary)' : 'var(--athlon-border)',
              outlineColor: 'var(--athlon-primary)',
            }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                    style={{
                      backgroundColor: paymentMode === 'BOTH' ? 'var(--athlon-primary)' : 'rgba(128,128,128,0.1)',
                      color: paymentMode === 'BOTH' ? '#000000' : 'var(--athlon-text)',
                    }}
                  >
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-foreground block">
                      Hybrid Checkout
                    </span>
                    <span className="text-[9px] font-black uppercase tracking-wider" style={{ color: 'var(--athlon-primary)' }}>
                      Both Online &amp; Offline
                    </span>
                  </div>
                </div>

                {paymentMode === 'BOTH' ? (
                  <div
                    className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 shadow-xs"
                    style={{ backgroundColor: 'var(--athlon-primary)', color: '#000000' }}
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                ) : (
                  <span
                    className="px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-black uppercase border"
                    style={{
                      backgroundColor: 'var(--athlon-primary-soft)',
                      borderColor: 'var(--athlon-primary)',
                      color: 'var(--athlon-primary)',
                    }}
                  >
                    POPULAR
                  </span>
                )}
              </div>

              <p className="text-[11px] text-foreground/60 leading-relaxed font-medium mt-1">
                Players can choose instant Razorpay card/UPI checkout or pay cash/spot UPI at venue.
              </p>
            </div>

            <div
              className="pt-2.5 mt-2.5 border-t flex items-center justify-between text-[10px] font-bold"
              style={{ borderColor: 'var(--athlon-border)' }}
            >
              <span className="font-black" style={{ color: 'var(--athlon-primary)' }}>RECOMMENDED</span>
              <span className="text-foreground/50">Max Registrations</span>
            </div>
          </button>

          {/* 2. Spot / Offline Only */}
          <button
            type="button"
            onClick={() => setPaymentMode('OFFLINE_ONLY')}
            className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all relative flex flex-col justify-between group active:scale-[0.99] cursor-pointer ${
              paymentMode === 'OFFLINE_ONLY'
                ? 'bg-emerald-500/10 border-emerald-500 shadow-md ring-1 ring-emerald-500/40'
                : 'hover:border-foreground/20 hover:bg-foreground/[0.02]'
            }`}
            style={{
              backgroundColor: paymentMode === 'OFFLINE_ONLY' ? 'rgba(16, 185, 129, 0.08)' : 'var(--athlon-card)',
              borderColor: paymentMode === 'OFFLINE_ONLY' ? '#10b981' : 'var(--athlon-border)',
            }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    paymentMode === 'OFFLINE_ONLY' ? 'bg-emerald-500 text-black' : 'bg-foreground/5 text-foreground/60'
                  }`}>
                    <Banknote className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-foreground block">
                      Spot / Direct Only
                    </span>
                    <span className="text-[9px] font-black uppercase tracking-wider text-emerald-500">
                      Zero Gateway Fees
                    </span>
                  </div>
                </div>

                {paymentMode === 'OFFLINE_ONLY' ? (
                  <div className="w-5 h-5 rounded-full bg-emerald-500 text-black flex items-center justify-center shrink-0 shadow-xs">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                ) : (
                  <span className="px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-bold uppercase bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    0% FEES
                  </span>
                )}
              </div>

              <p className="text-[11px] text-foreground/60 leading-relaxed font-medium mt-1">
                Zero gateway deductions. Players pay directly to your venue UPI QR, Bank, or Cash desk.
              </p>
            </div>

            <div
              className="pt-2.5 mt-2.5 border-t flex items-center justify-between text-[10px] font-bold"
              style={{ borderColor: 'var(--athlon-border)' }}
            >
              <span className="text-emerald-500">DIRECT SETTLEMENT</span>
              <span className="text-foreground/50">Manual Verification</span>
            </div>
          </button>

          {/* 3. Online Gateway Only */}
          <button
            type="button"
            onClick={() => setPaymentMode('ONLINE_ONLY')}
            className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all relative flex flex-col justify-between group active:scale-[0.99] cursor-pointer ${
              paymentMode === 'ONLINE_ONLY'
                ? 'bg-amber-500/10 border-amber-500 shadow-md ring-1 ring-amber-500/40'
                : 'hover:border-foreground/20 hover:bg-foreground/[0.02]'
            }`}
            style={{
              backgroundColor: paymentMode === 'ONLINE_ONLY' ? 'rgba(245, 158, 11, 0.08)' : 'var(--athlon-card)',
              borderColor: paymentMode === 'ONLINE_ONLY' ? '#f59e0b' : 'var(--athlon-border)',
            }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    paymentMode === 'ONLINE_ONLY' ? 'bg-amber-500 text-black' : 'bg-foreground/5 text-foreground/60'
                  }`}>
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-foreground block">
                      Online Gateway Only
                    </span>
                    <span className="text-[9px] font-black uppercase tracking-wider text-amber-500">
                      Fully Automated
                    </span>
                  </div>
                </div>

                {paymentMode === 'ONLINE_ONLY' ? (
                  <div className="w-5 h-5 rounded-full bg-amber-500 text-black flex items-center justify-center shrink-0 shadow-xs">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                ) : (
                  <span className="px-1.5 py-0.5 rounded text-[8px] sm:text-[9px] font-bold uppercase bg-amber-500/10 text-amber-500 border border-amber-500/20">
                    AUTO
                  </span>
                )}
              </div>

              <p className="text-[11px] text-foreground/60 leading-relaxed font-medium mt-1">
                Slots and registrations are only confirmed when an online payment is completed on Razorpay.
              </p>
            </div>

            <div
              className="pt-2.5 mt-2.5 border-t flex items-center justify-between text-[10px] font-bold"
              style={{ borderColor: 'var(--athlon-border)' }}
            >
              <span className="text-amber-500">INSTANT CONFIRMATION</span>
              <span className="text-foreground/50">Auto Reconciliation</span>
            </div>
          </button>
        </div>
      </div>

      {/* ── STEP 2: Direct Offline & Spot Settlement Setup ── */}
      {(paymentMode === 'OFFLINE_ONLY' || paymentMode === 'BOTH') && (
        <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border/80 space-y-4 sm:space-y-5 shadow-xs transition-all">
          <div
            className="flex items-center justify-between border-b pb-3"
            style={{ borderColor: 'var(--athlon-border)' }}
          >
            <div>
              <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-emerald-500 flex items-center gap-1.5">
                <span>02</span>
                <span className="text-foreground/30">•</span>
                <span>Direct Settlement</span>
              </span>
              <h3 className="text-sm sm:text-base font-black text-foreground mt-0.5">
                Offline Channels &amp; Direct UPI Details
              </h3>
              <p className="text-[11px] sm:text-xs text-foreground/60 mt-0.5 leading-relaxed">
                Configure which spot methods are accepted and your direct settlement credentials.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowPlayerPreview(!showPlayerPreview)}
              className="px-2.5 py-1.5 rounded-xl border text-foreground/80 hover:text-foreground text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 hover:bg-foreground/5"
              style={{
                backgroundColor: 'var(--athlon-card)',
                borderColor: 'var(--athlon-border)',
              }}
              title="Preview how participants see these details"
            >
              {showPlayerPreview ? (
                <EyeOff className="w-3.5 h-3.5" style={{ color: 'var(--athlon-primary)' }} />
              ) : (
                <Eye className="w-3.5 h-3.5" style={{ color: 'var(--athlon-primary)' }} />
              )}
              <span className="hidden sm:inline">{showPlayerPreview ? 'Hide Preview' : 'Player Preview'}</span>
            </button>
          </div>

          {/* Tactile Channel Switchers (Pills) */}
          <div className="space-y-2">
            <label className="text-xs font-black text-foreground uppercase tracking-wide">
              Accepted Offline Channels
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5">
              {/* Cash at Venue Desk */}
              <button
                type="button"
                onClick={() => setOfflineCashAllowed(!offlineCashAllowed)}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between active:scale-[0.98] cursor-pointer ${
                  offlineCashAllowed
                    ? 'bg-emerald-500/10 border-emerald-500/50 text-foreground shadow-xs'
                    : 'bg-foreground/[0.02] border-foreground/10 text-foreground/50 opacity-60 hover:opacity-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Banknote className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold block">Cash at Venue</span>
                    <span className="text-[10px] text-text-muted font-medium">Pay at reception desk</span>
                  </div>
                </div>
                <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                  offlineCashAllowed ? 'bg-emerald-500 text-black' : 'border border-foreground/20'
                }`}>
                  {offlineCashAllowed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>
              </button>

              {/* Direct UPI / QR */}
              <button
                type="button"
                onClick={() => setOfflineUpiAllowed(!offlineUpiAllowed)}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between active:scale-[0.98] cursor-pointer ${
                  offlineUpiAllowed
                    ? 'border-primary/50 text-foreground shadow-xs'
                    : 'bg-foreground/[0.02] border-foreground/10 text-foreground/50 opacity-60 hover:opacity-100'
                }`}
                style={{
                  backgroundColor: offlineUpiAllowed ? 'var(--athlon-primary-soft)' : undefined,
                  borderColor: offlineUpiAllowed ? 'var(--athlon-primary)' : undefined,
                }}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold block">Direct UPI / QR</span>
                    <span className="text-[10px] text-text-muted font-medium">Scan &amp; pay directly</span>
                  </div>
                </div>
                <div
                  className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                    offlineUpiAllowed ? 'text-black' : 'border border-foreground/20'
                  }`}
                  style={{ backgroundColor: offlineUpiAllowed ? 'var(--athlon-primary)' : undefined }}
                >
                  {offlineUpiAllowed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>
              </button>

              {/* Bank Transfer */}
              <button
                type="button"
                onClick={() => setOfflineBankTransferAllowed(!offlineBankTransferAllowed)}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between active:scale-[0.98] cursor-pointer ${
                  offlineBankTransferAllowed
                    ? 'bg-amber-500/10 border-amber-500/50 text-foreground shadow-xs'
                    : 'bg-foreground/[0.02] border-foreground/10 text-foreground/50 opacity-60 hover:opacity-100'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Landmark className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold block">Bank Transfer</span>
                    <span className="text-[10px] text-text-muted font-medium">IMPS / NEFT transfer</span>
                  </div>
                </div>
                <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                  offlineBankTransferAllowed ? 'bg-amber-500 text-black' : 'border border-foreground/20'
                }`}>
                  {offlineBankTransferAllowed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>
              </button>
            </div>
          </div>

          {/* Live Player Preview Card (Collapsible) */}
          {showPlayerPreview && (
            <div
              className="p-3.5 sm:p-4 rounded-2xl border space-y-3 animate-in fade-in duration-200"
              style={{
                backgroundColor: 'var(--athlon-primary-soft)',
                borderColor: 'var(--athlon-primary)',
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5"
                  style={{ color: 'var(--athlon-primary)' }}
                >
                  <Eye className="w-3.5 h-3.5" /> Player Checkout Preview
                </span>
                <span className="text-[10px] font-bold text-foreground/50">Simulated Participant View</span>
              </div>
              <div
                className="p-3.5 rounded-xl border space-y-2 text-xs"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <div className="font-bold text-foreground flex items-center justify-between">
                  <span>Pay Offline / Spot to Organizer</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 font-black">ACTIVE</span>
                </div>
                {offlineUpiId && (
                  <div className="flex items-center justify-between pt-1 text-[11px]">
                    <span className="text-foreground/60">UPI ID:</span>
                    <span className="font-mono font-bold" style={{ color: 'var(--athlon-primary)' }}>{offlineUpiId}</span>
                  </div>
                )}
                {offlineAccountNumber && (
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-foreground/60">A/C Number:</span>
                    <span className="font-mono font-bold text-foreground">{offlineAccountNumber} ({offlineIfscCode || 'IFSC'})</span>
                  </div>
                )}
                {offlineInstructions && (
                  <p className="text-[11px] text-foreground/75 italic bg-foreground/5 p-2 rounded-lg border border-foreground/10">
                    &ldquo;{offlineInstructions}&rdquo;
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Direct UPI Credentials */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
            {/* Direct UPI ID */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground flex items-center justify-between">
                <span>Direct UPI ID / VPA</span>
                {offlineUpiId && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(offlineUpiId, 'upi')}
                    className="text-[10px] flex items-center gap-1 hover:underline cursor-pointer"
                    style={{ color: 'var(--athlon-primary)' }}
                  >
                    {copiedKey === 'upi' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedKey === 'upi' ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-foreground/40 text-xs font-bold font-mono">
                  @
                </div>
                <input
                  type="text"
                  value={offlineUpiId}
                  onChange={(e) => setOfflineUpiId(e.target.value)}
                  placeholder="e.g. sportsclub@okhdfcbank"
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border text-foreground text-xs font-medium focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all placeholder:text-foreground/30 font-mono"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                />
              </div>
            </div>

            {/* UPI QR Code Image URL */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground flex items-center justify-between">
                <span>UPI QR Code Image URL</span>
                <span className="text-[10px] text-foreground/40 font-normal">Optional</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-foreground/40">
                  <QrCode className="w-3.5 h-3.5" />
                </div>
                <input
                  type="text"
                  value={offlineUpiQrUrl}
                  onChange={(e) => setOfflineUpiQrUrl(e.target.value)}
                  placeholder="https://.../upi-qr.png"
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border text-foreground text-xs font-medium focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all placeholder:text-foreground/30"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Direct Bank Account Details Card */}
          <div
            className="p-3.5 sm:p-4 rounded-2xl border space-y-3"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex items-center gap-2">
              <Landmark className="w-4 h-4 text-amber-500" />
              <span className="text-xs font-black text-foreground">
                Bank Transfer Credentials (NEFT / IMPS)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Account Holder Name */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-foreground/80 flex items-center gap-1">
                  <User className="w-3 h-3 text-foreground/40" />
                  <span>Account Holder Name</span>
                </label>
                <input
                  type="text"
                  value={offlineAccountHolder}
                  onChange={(e) => setOfflineAccountHolder(e.target.value)}
                  placeholder="e.g. Apex Sports Club"
                  className="w-full px-3 py-2 rounded-xl border text-foreground text-xs font-medium focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all placeholder:text-foreground/30"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                />
              </div>

              {/* Bank Account Number */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-foreground/80 flex items-center gap-1">
                  <Hash className="w-3 h-3 text-foreground/40" />
                  <span>Account Number</span>
                </label>
                <input
                  type="text"
                  value={offlineAccountNumber}
                  onChange={(e) => setOfflineAccountNumber(e.target.value)}
                  placeholder="e.g. 501002348912"
                  className="w-full px-3 py-2 rounded-xl border text-foreground text-xs font-medium focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all placeholder:text-foreground/30 font-mono"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                />
              </div>

              {/* IFSC Code */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-foreground/80 flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-foreground/40" />
                  <span>IFSC Code</span>
                </label>
                <input
                  type="text"
                  value={offlineIfscCode}
                  onChange={(e) => setOfflineIfscCode(e.target.value.toUpperCase())}
                  placeholder="e.g. HDFC0001234"
                  className="w-full px-3 py-2 rounded-xl border text-foreground text-xs font-medium focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all uppercase placeholder:text-foreground/30 font-mono"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                />
              </div>

              {/* Bank Name */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-foreground/80 flex items-center gap-1">
                  <Landmark className="w-3 h-3 text-foreground/40" />
                  <span>Bank &amp; Branch Name</span>
                </label>
                <input
                  type="text"
                  value={offlineBankName}
                  onChange={(e) => setOfflineBankName(e.target.value)}
                  placeholder="e.g. HDFC Bank, Koramangala"
                  className="w-full px-3 py-2 rounded-xl border text-foreground text-xs font-medium focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all placeholder:text-foreground/30"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Custom Offline Instructions */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-foreground flex items-center justify-between">
              <span>Custom Checkout Instructions for Players</span>
              <span className="text-[10px] text-foreground/40 font-normal">Shown on mobile registration</span>
            </label>
            <textarea
              rows={2}
              value={offlineInstructions}
              onChange={(e) => setOfflineInstructions(e.target.value)}
              placeholder="e.g. Please bring exact cash to reception 30m prior to match or WhatsApp payment screenshot to +91 9876543210 with your Team Name."
              className="w-full px-3.5 py-2 rounded-xl border text-foreground text-xs font-medium focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all resize-none placeholder:text-foreground/30"
              style={{
                backgroundColor: 'var(--athlon-card)',
                borderColor: 'var(--athlon-border)',
              }}
            />
          </div>
        </div>
      )}

      {/* ── STEP 3: Razorpay Route Online Gateway Integration ── */}
      {(paymentMode === 'ONLINE_ONLY' || paymentMode === 'BOTH') && (
        <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border/80 space-y-4 shadow-xs transition-all">
          <div
            className="flex items-center justify-between border-b pb-3"
            style={{ borderColor: 'var(--athlon-border)' }}
          >
            <div>
              <span
                className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5"
                style={{ color: 'var(--athlon-primary)' }}
              >
                <span>03</span>
                <span className="text-foreground/30">•</span>
                <span>Online Gateway</span>
              </span>
              <h3 className="text-sm sm:text-base font-black text-foreground mt-0.5">
                Razorpay Route Integration
              </h3>
              <p className="text-[11px] sm:text-xs text-foreground/60 mt-0.5 leading-relaxed">
                Automate instant checkout verification and direct payouts into your organization account.
              </p>
            </div>
            <div
              className="w-9 h-9 rounded-2xl border flex items-center justify-center shrink-0 shadow-xs"
              style={{
                backgroundColor: 'var(--athlon-primary-soft)',
                borderColor: 'var(--athlon-primary)',
                color: 'var(--athlon-primary)',
              }}
            >
              <Zap className="w-4 h-4" />
            </div>
          </div>

          {!isOnlineActive ? (
            <div
              className="p-5 sm:p-6 rounded-2xl border text-center space-y-3.5"
              style={{
                backgroundColor: 'var(--athlon-card)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-500 flex items-center justify-center mx-auto shadow-xs">
                <Lock className="w-5 h-5" />
              </div>
              <div className="max-w-md mx-auto space-y-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[10px] font-black uppercase">
                  Razorpay Not Connected
                </span>
                <p className="text-xs text-foreground/70 font-medium leading-relaxed">
                  Connect Razorpay Route to activate online payments for UPI Apps (GPay, PhonePe), Cards, and Netbanking.
                </p>
              </div>

              <button
                type="button"
                onClick={handleEnableOnlinePayments}
                disabled={enabling}
                className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs active:scale-95 transition-all shadow-xs inline-flex items-center gap-2 disabled:opacity-50 hover:opacity-90 cursor-pointer"
              >
                {enabling ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Connecting Gateway...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5" />
                    <span>Connect Razorpay Route</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Linked Gateway Status */}
              <div
                className="p-3.5 rounded-2xl border space-y-2"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <span className="text-[10px] font-black uppercase tracking-widest text-foreground/50">
                  Account Status
                </span>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground">Razorpay Route Account</span>
                  <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 text-[10px] font-black uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>ACTIVE</span>
                  </div>
                </div>
                <div
                  className="pt-2 border-t text-[11px] text-foreground/60 font-medium flex items-center justify-between"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  <span>Merchant ID:</span>
                  <span className="font-mono text-foreground font-bold">{config?.maskedBankAccount || 'acc_connected'}</span>
                </div>
              </div>

              {/* Online Acceptance Capability */}
              <div
                className="p-3.5 rounded-2xl border space-y-2"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <span className="text-[10px] font-black uppercase tracking-widest text-foreground/50">
                  Online Capability
                </span>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-foreground block">Accept Online Orders</span>
                    <span className="text-[10px] text-foreground/50">Auto-verify participant slot</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleTogglePayments}
                    disabled={toggling}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center active:scale-95 cursor-pointer ${
                      config?.paymentsEnabled ? 'bg-primary justify-end' : 'bg-surface border border-border justify-start'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-full bg-black shadow-md flex items-center justify-center">
                      {toggling && <Loader2 className="w-2.5 h-2.5 text-white animate-spin" />}
                    </div>
                  </button>
                </div>
                <div
                  className="pt-2 border-t text-[11px] text-emerald-500 font-bold flex items-center gap-1.5"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> Direct Bank Payouts Active
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
    </>
  );
};

