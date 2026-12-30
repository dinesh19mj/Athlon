'use client';

import React, { useState, useRef, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Wrench,
  Lightbulb,
  Users,
  Sparkles,
  Building2,
  Package,
  Trophy,
  Ticket,
  Coins,
  Smartphone,
  Banknote,
  CreditCard,
  Landmark,
  Calendar,
  AlertCircle,
  TrendingDown,
  TrendingUp,
  ShoppingBag,
  FileText,
  StickyNote,
  Check,
  SprayCan,
} from 'lucide-react';
import { ClubFinanceService, CreateFinancePayload } from '@/lib/api/clubFinance';

const VENUE_EXPENSE_CATEGORIES = [
  { id: 'Court Maintenance', label: 'Maintenance', icon: Wrench },
  { id: 'Electricity & Lighting', label: 'Electricity', icon: Lightbulb },
  { id: 'Staff Salary', label: 'Staff', icon: Users },
  { id: 'Equipment & Nets', label: 'Nets & Gear', icon: Sparkles },
  { id: 'Cleaning & Hygiene', label: 'Cleaning', icon: SprayCan },
  { id: 'Rent / Lease', label: 'Rent / Lease', icon: Building2 },
  { id: 'Other Expense', label: 'Other', icon: Package },
];

const VENUE_INCOME_CATEGORIES = [
  { id: 'Equipment Rental', label: 'Gear Rental', icon: ShoppingBag },
  { id: 'Pro Shop / Drinks', label: 'Pro Shop', icon: Sparkles },
  { id: 'Event / Tournament Rent', label: 'Event Rent', icon: Trophy },
  { id: 'Membership Pass', label: 'Membership', icon: Ticket },
  { id: 'Other Income', label: 'Other', icon: Coins },
];

const PAYMENT_METHODS = [
  { id: 'UPI', label: 'UPI', icon: Smartphone },
  { id: 'CASH', label: 'Cash', icon: Banknote },
  { id: 'CARD', label: 'Card', icon: CreditCard },
  { id: 'BANK_TRANSFER', label: 'Bank', icon: Landmark },
] as const;

const AMOUNT_PRESETS = [
  { value: 300, label: '₹300' },
  { value: 500, label: '₹500' },
  { value: 1000, label: '₹1K' },
  { value: 2000, label: '₹2K' },
  { value: 5000, label: '₹5K' },
];

const getLocalTodayIso = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

function NewVenueFinanceContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const orgId = (params?.orgId as string) || '';
  const amountInputRef = useRef<HTMLInputElement>(null);

  const initialType =
    searchParams?.get('type')?.toUpperCase() === 'INCOME' ? 'INCOME' : 'EXPENSE';
  const returnTo = searchParams?.get('returnTo') || `/org/${orgId}/venue/finances`;

  const [entryType, setEntryType] = useState<'EXPENSE' | 'INCOME'>(initialType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(
    initialType === 'INCOME'
      ? VENUE_INCOME_CATEGORIES[0].id
      : VENUE_EXPENSE_CATEGORIES[0].id
  );
  const [transactionDate, setTransactionDate] = useState(getLocalTodayIso);
  const [paymentMethod, setPaymentMethod] = useState<string>('UPI');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const categories =
    entryType === 'EXPENSE' ? VENUE_EXPENSE_CATEGORIES : VENUE_INCOME_CATEGORIES;
  const isExpense = entryType === 'EXPENSE';
  const numericAmount = Number(amount) || 0;

  const handleTypeSwitch = (nextType: 'EXPENSE' | 'INCOME') => {
    setEntryType(nextType);
    setCategory(
      nextType === 'EXPENSE'
        ? VENUE_EXPENSE_CATEGORIES[0].id
        : VENUE_INCOME_CATEGORIES[0].id
    );
    setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMessage('Please enter a short description.');
      return;
    }
    if (!numericAmount || numericAmount <= 0) {
      setErrorMessage('Please enter a valid amount greater than ₹0.');
      return;
    }

    try {
      setSubmitting(true);
      setErrorMessage(null);

      const payload: CreateFinancePayload = {
        organizationUuid: orgId,
        title: title.trim(),
        category,
        amount: numericAmount,
        transactionType: entryType,
        paymentMethod,
        transactionDate,
        notes: notes.trim() || undefined,
      };
      await ClubFinanceService.createFinance(payload);
      router.push(returnTo);
    } catch (err: any) {
      console.error('Failed to save venue finance entry:', err);
      setErrorMessage(err?.message || 'Could not save entry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-28 md:pb-12">
      {/* Minimal Sticky Top Bar */}
      <div className="sticky top-0 z-20 bg-background/85 backdrop-blur-md border-b border-border/60">
        <div className="max-w-xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link
            href={returnTo}
            className="w-8 h-8 rounded-full bg-card border border-border/80 hover:border-primary/50 flex items-center justify-center text-text-muted hover:text-foreground transition-colors shrink-0"
            aria-label="Back to finances"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          {/* Compact Centered Mode Pill */}
          <div className="inline-flex items-center p-0.5 rounded-full bg-card border border-border/80 shadow-xs">
            <button
              type="button"
              onClick={() => handleTypeSwitch('EXPENSE')}
              className={`px-3.5 py-1 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1 transition-all cursor-pointer ${
                isExpense
                  ? 'bg-rose-500 text-white shadow-xs'
                  : 'text-text-muted hover:text-foreground'
              }`}
            >
              <TrendingDown className="w-3 h-3" />
              <span>Expense</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('INCOME')}
              className={`px-3.5 py-1 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1 transition-all cursor-pointer ${
                !isExpense
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-text-muted hover:text-foreground'
              }`}
            >
              <TrendingUp className="w-3 h-3" />
              <span>Income</span>
            </button>
          </div>

          <div className="w-8 shrink-0" />
        </div>
      </div>

      {/* Main Fintech-Style Studio Layout */}
      <form onSubmit={handleSubmit} className="max-w-xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {errorMessage && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* 1. Open Hero Amount Stage */}
        <div
          onClick={() => amountInputRef.current?.focus()}
          className="relative overflow-hidden rounded-2xl bg-card border border-border/80 px-4 py-3.5 shadow-xs text-center space-y-2.5 cursor-text"
        >
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface border border-border/70 text-[9.5px] font-bold uppercase tracking-wider text-text-muted">
            <span className={`w-1.5 h-1.5 rounded-full ${isExpense ? 'bg-rose-500' : 'bg-primary'}`} />
            <span>{isExpense ? 'Outgoing Expense' : 'Incoming Revenue'}</span>
          </div>

          {/* Centered Currency Input */}
          <div className="flex items-baseline justify-center gap-1">
            <span
              className={`text-2xl sm:text-3xl font-black leading-none ${
                isExpense ? 'text-rose-500' : 'text-primary'
              }`}
            >
              {isExpense ? '−₹' : '+₹'}
            </span>
            <input
              ref={amountInputRef}
              type="number"
              inputMode="numeric"
              required
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              style={{ width: `${Math.max(2, (amount || '0').length + 1)}ch` }}
              className="max-w-[200px] bg-transparent text-3xl sm:text-4xl font-black text-foreground tracking-tight tabular-nums outline-none text-left placeholder:text-text-muted/40"
            />
          </div>

          {/* Quick Amount Pills */}
          <div className="flex items-center justify-center gap-1.5 flex-wrap">
            {AMOUNT_PRESETS.map((preset) => {
              const active = numericAmount === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAmount(String(preset.value));
                  }}
                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums border transition-all cursor-pointer ${
                    active
                      ? 'bg-primary/12 border-primary text-primary'
                      : 'bg-surface/70 border-border/70 text-text-muted hover:text-foreground hover:border-primary/40'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Symmetrical Icon-Tile Category Grid */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
              Category
            </span>
            <span className="text-[11px] font-semibold text-primary">
              {categories.find((c) => c.id === category)?.label}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`relative px-1.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    active
                      ? 'bg-primary/10 border-primary ring-1 ring-primary/25 shadow-xs'
                      : 'bg-card border-border/80 hover:border-primary/40 active:scale-[0.98]'
                  }`}
                >
                  {active && (
                    <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-primary text-white flex items-center justify-center">
                      <Check className="w-2 h-2 stroke-[3]" />
                    </span>
                  )}
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                      active
                        ? 'bg-primary text-white shadow-xs'
                        : 'bg-surface text-text-muted'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span
                    className={`text-[10px] font-bold leading-tight text-center truncate w-full ${
                      active ? 'text-primary' : 'text-foreground'
                    }`}
                  >
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Hairline-Divided Details Sheet */}
        <div className="bg-card border border-border/80 rounded-3xl shadow-xs divide-y divide-border/60 overflow-hidden">
          {/* Description Row */}
          <div className="px-4 py-3.5 flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-surface text-primary flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-text-muted">
                Description *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  isExpense ? 'LED floodlight repair, shuttle stock...' : 'Racket rental, tournament fee...'
                }
                className="w-full bg-transparent text-xs font-semibold text-foreground outline-none mt-0.5 placeholder:text-text-muted/60"
              />
            </div>
          </div>

          {/* Payment Method Row */}
          <div className="px-4 py-3.5 space-y-2">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-text-muted">
              Payment Method
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {PAYMENT_METHODS.map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`py-2 px-1.5 rounded-xl border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-primary/12 border-primary text-primary'
                        : 'bg-surface/60 border-border/70 text-text-muted hover:text-foreground'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[11px] font-bold">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date Row */}
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-surface text-primary flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-foreground">Date</span>
            </div>
            <input
              type="date"
              required
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-surface/70 border border-border/80 focus:border-primary text-xs font-bold text-foreground tabular-nums outline-none"
            />
          </div>

          {/* Optional Notes Row */}
          <div className="px-4 py-3.5 flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-surface text-text-muted flex items-center justify-center shrink-0">
              <StickyNote className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-text-muted">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Vendor name, invoice #, or remarks..."
                className="w-full bg-transparent text-xs font-medium text-foreground outline-none mt-0.5 placeholder:text-text-muted/60"
              />
            </div>
          </div>
        </div>

        {/* 4. Action Bar */}
        <div className="flex items-center gap-2.5 pt-1">
          <Link
            href={returnTo}
            className="flex-1 py-3 rounded-2xl border border-border/80 bg-card hover:bg-surface font-bold text-xs text-foreground text-center transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="flex-[1.7] py-3 rounded-2xl bg-primary text-white font-extrabold text-xs hover:brightness-105 active:scale-[0.99] disabled:opacity-50 transition-all shadow-md cursor-pointer"
          >
            {submitting
              ? 'Saving...'
              : numericAmount > 0
                ? `${isExpense ? 'Save Expense' : 'Save Income'} · ₹${numericAmount.toLocaleString('en-IN')}`
                : isExpense
                  ? 'Save Expense'
                  : 'Save Income'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function NewVenueFinancePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <NewVenueFinanceContent />
    </Suspense>
  );
}
