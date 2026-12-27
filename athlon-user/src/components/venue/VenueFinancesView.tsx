'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Wallet,
  RefreshCw,
  Plus,
  Search,
  Clock,
  CheckCircle2,
  Building2,
  IndianRupee,
  TrendingUp,
  TrendingDown,
  CreditCard,
  Receipt,
  Trash2,
  X,
  CalendarDays,
  Phone,
  Loader2,
  ArrowUpRight,
  ArrowDownRight,
  Banknote,
} from 'lucide-react';
import { venueApi, bookingApi, VenueDto, BookingDto } from '@/lib/api/venue';
import { ClubFinanceService, ClubFinance, CreateFinancePayload } from '@/lib/api/clubFinance';

interface VenueFinancesViewProps {
  orgUuid: string;
  orgName: string;
}

const VENUE_EXPENSE_CATEGORIES = [
  { id: 'Court Maintenance', label: 'Court Maintenance', icon: '🔧' },
  { id: 'Electricity & Lighting', label: 'Electricity & Lights', icon: '💡' },
  { id: 'Staff Salary', label: 'Staff & Umpires', icon: '👥' },
  { id: 'Equipment & Nets', label: 'Nets & Gear', icon: '🏸' },
  { id: 'Cleaning & Hygiene', label: 'Cleaning', icon: '🧹' },
  { id: 'Rent / Lease', label: 'Rent / Lease', icon: '🏟️' },
  { id: 'Other Expense', label: 'Other', icon: '📦' },
];

const VENUE_INCOME_CATEGORIES = [
  { id: 'Equipment Rental', label: 'Gear Rental', icon: '🏸' },
  { id: 'Pro Shop / Drinks', label: 'Pro Shop & Drinks', icon: '🥤' },
  { id: 'Event / Tournament Rent', label: 'Event Rent', icon: '🏆' },
  { id: 'Membership Pass', label: 'Membership', icon: '🎫' },
  { id: 'Other Income', label: 'Other Income', icon: '💰' },
];

const PAYMENT_METHODS = [
  { id: 'UPI', label: 'UPI' },
  { id: 'CASH', label: 'Cash' },
  { id: 'CARD', label: 'Card' },
  { id: 'BANK_TRANSFER', label: 'Bank' },
];

const AMOUNT_PRESETS = [300, 500, 1000, 2000, 5000];

const getLocalDateString = (d: Date = new Date()): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatTime12H = (timeStr?: string) => {
  if (!timeStr) return '';
  const [hStr, mStr] = timeStr.split(':');
  let h = parseInt(hStr, 10);
  const m = mStr || '00';
  if (isNaN(h)) return timeStr;
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
};

const formatShortDate = (dateStr?: string) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return dateStr;
  }
};

export default function VenueFinancesView({ orgUuid, orgName }: VenueFinancesViewProps) {
  const [venue, setVenue] = useState<VenueDto | null>(null);
  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<ClubFinance[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Active tab & filters
  const [activeTab, setActiveTab] = useState<'settlements' | 'ledger'>('settlements');
  const [searchQuery, setSearchQuery] = useState('');
  const [settlementFilter, setSettlementFilter] = useState<'ALL' | 'UNPAID' | 'PAID'>('ALL');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<'ALL' | 'EXPENSE' | 'INCOME'>('ALL');

  // Action states
  const [collectingId, setCollectingId] = useState<string | null>(null);
  const [deletingLedgerId, setDeletingLedgerId] = useState<string | null>(null);

  // Add Expense / Income Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [entryType, setEntryType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(VENUE_EXPENSE_CATEGORIES[0].id);
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [transactionDate, setTransactionDate] = useState(getLocalDateString());
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadAll = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      else setRefreshing(true);

      const [venuesRes, ledgerRes] = await Promise.allSettled([
        venueApi.getVenuesByOrganization(orgUuid),
        ClubFinanceService.getFinances(orgUuid),
      ]);

      if (venuesRes.status === 'fulfilled' && venuesRes.value?.success && venuesRes.value.data?.length > 0) {
        const v = venuesRes.value.data[0];
        setVenue(v);
        try {
          const bkRes = await bookingApi.getBookingsByVenue(v.venueId);
          if (bkRes?.success && Array.isArray(bkRes.data)) {
            setBookings(bkRes.data);
          } else {
            setBookings([]);
          }
        } catch {
          setBookings([]);
        }
      } else {
        setBookings([]);
      }

      if (ledgerRes.status === 'fulfilled' && ledgerRes.value) {
        const val: any = ledgerRes.value;
        const rows = Array.isArray(val) ? val : Array.isArray(val?.data) ? val.data : [];
        setLedgerEntries(rows);
      } else {
        setLedgerEntries([]);
      }
    } catch (err) {
      console.error('Failed to load venue finances:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (orgUuid) {
      loadAll(false);
    }
  }, [orgUuid]);

  const openEntryModal = (type: 'EXPENSE' | 'INCOME') => {
    setEntryType(type);
    setTitle('');
    setCategory(type === 'EXPENSE' ? VENUE_EXPENSE_CATEGORIES[0].id : VENUE_INCOME_CATEGORIES[0].id);
    setAmount('');
    setPaymentMethod('UPI');
    setTransactionDate(getLocalDateString());
    setNotes('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!title.trim()) {
      setFormError('Please enter a short description.');
      return;
    }
    if (!numericAmount || numericAmount <= 0) {
      setFormError('Please enter a valid amount greater than ₹0.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError(null);
      const payload: CreateFinancePayload = {
        organizationUuid: orgUuid,
        title: title.trim(),
        category,
        amount: numericAmount,
        transactionType: entryType,
        paymentMethod,
        transactionDate,
        notes: notes.trim() || undefined,
      };
      await ClubFinanceService.createFinance(payload);
      setIsModalOpen(false);
      await loadAll(true);
    } catch (err: any) {
      console.error('Failed to save finance entry:', err);
      setFormError(err?.message || 'Could not save entry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEntry = async (financeUuid: string) => {
    try {
      setDeletingLedgerId(financeUuid);
      await ClubFinanceService.deleteFinance(financeUuid);
      await loadAll(true);
    } catch (err) {
      console.error('Failed to delete entry:', err);
    } finally {
      setDeletingLedgerId(null);
    }
  };

  const handleMarkBookingPaid = async (b: BookingDto) => {
    try {
      setCollectingId(b.bookingUuid);
      const balance = Math.max(0, (Number(b.totalAmount) || 0) - (Number(b.paidAmount) || 0));
      await bookingApi.recordPayment(b.bookingUuid, {
        amount: balance > 0 ? balance : Number(b.totalAmount) || 0,
        paymentMethod: b.paymentMethod || 'CASH',
        paymentReference: `COUNTER_${Date.now()}`,
        notes: 'Settled from Venue Finances',
      });
      await loadAll(true);
    } catch (err) {
      console.error('Failed to record booking payment:', err);
    } finally {
      setCollectingId(null);
    }
  };

  // Financial Metrics (combining live booking collections + venue ledger)
  const metrics = useMemo(() => {
    const activeBookings = bookings.filter((b) => b.bookingStatus !== 'CANCELLED');
    const bookingCollected = activeBookings.reduce((sum, b) => {
      if (b.paymentStatus === 'PAID') return sum + (Number(b.totalAmount) || 0);
      return sum + (Number(b.paidAmount) || 0);
    }, 0);
    const bookingPending = activeBookings.reduce((sum, b) => {
      if (b.paymentStatus === 'PAID') return sum;
      const due = Math.max(0, (Number(b.totalAmount) || 0) - (Number(b.paidAmount) || 0));
      return sum + due;
    }, 0);
    const unpaidCount = activeBookings.filter((b) => b.paymentStatus !== 'PAID').length;
    const paidCount = activeBookings.filter((b) => b.paymentStatus === 'PAID').length;

    const miscIncome = ledgerEntries
      .filter((e) => e.transactionType === 'INCOME')
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const totalExpenses = ledgerEntries
      .filter((e) => e.transactionType === 'EXPENSE')
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    const totalInflow = bookingCollected + miscIncome;
    const netCashflow = totalInflow - totalExpenses;

    return {
      bookingCollected,
      bookingPending,
      miscIncome,
      totalInflow,
      totalExpenses,
      netCashflow,
      activeBookingsCount: activeBookings.length,
      unpaidCount,
      paidCount,
    };
  }, [bookings, ledgerEntries]);

  const filteredSettlements = useMemo(() => {
    return bookings
      .filter((b) => b.bookingStatus !== 'CANCELLED')
      .filter((b) => {
        if (settlementFilter === 'PAID') return b.paymentStatus === 'PAID';
        if (settlementFilter === 'UNPAID') return b.paymentStatus !== 'PAID';
        return true;
      })
      .filter((b) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          b.guestName?.toLowerCase().includes(q) ||
          b.bookingNumber?.toLowerCase().includes(q) ||
          b.facilityName?.toLowerCase().includes(q) ||
          b.guestPhone?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.bookingDate || '').localeCompare(a.bookingDate || ''));
  }, [bookings, settlementFilter, searchQuery]);

  const filteredLedger = useMemo(() => {
    return ledgerEntries
      .filter((e) => {
        if (ledgerTypeFilter !== 'ALL' && e.transactionType !== ledgerTypeFilter) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          e.title?.toLowerCase().includes(q) ||
          e.category?.toLowerCase().includes(q) ||
          e.notes?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.transactionDate || '').localeCompare(a.transactionDate || ''));
  }, [ledgerEntries, ledgerTypeFilter, searchQuery]);

  return (
    <div className="px-3.5 sm:px-6 md:p-8 pt-3 md:pt-8 pb-28 md:pb-12 max-w-7xl mx-auto animate-in fade-in duration-300">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md) - 100% UNTOUCHED
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden space-y-3.5 sm:space-y-5">
      {/* ── UNIFIED HERO + ACTIONS + 4-COLUMN TELEMETRY CARD ── */}
      <div className="rounded-[22px] bg-card border border-border/80 shadow-sm overflow-hidden">
        <div className="px-4 sm:px-5 pt-3.5 pb-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-[16px] sm:text-xl font-black tracking-tight text-foreground leading-tight truncate">
                {venue?.name || orgName} Finances
              </h1>
              <p className="text-[11px] sm:text-xs font-semibold text-foreground/55 truncate mt-0.5">
                Settlements, dues &amp; expenses
              </p>
            </div>
          </div>

          <button
            onClick={() => loadAll(true)}
            disabled={refreshing}
            aria-label="Refresh finances"
            className="w-9 h-9 rounded-xl bg-surface border border-border/80 flex items-center justify-center text-foreground/70 hover:text-primary active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-primary' : ''}`} />
          </button>
        </div>

        {/* Side-by-Side Quick Actions */}
        <div className="px-4 sm:px-5 pb-3.5 grid grid-cols-2 sm:inline-flex gap-2">
          <button
            type="button"
            onClick={() => openEntryModal('EXPENSE')}
            className="flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-rose-500/12 hover:bg-rose-500/20 border border-rose-500/25 text-rose-600 dark:text-rose-400 font-bold text-xs active:scale-[0.98] transition-all cursor-pointer"
          >
            <ArrowDownRight className="w-3.5 h-3.5" />
            <span>Add Expense</span>
          </button>
          <button
            type="button"
            onClick={() => openEntryModal('INCOME')}
            className="flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:brightness-110 active:scale-[0.98] transition-all shadow-xs cursor-pointer"
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Other Income</span>
          </button>
        </div>

        {/* 4-Column Inline Telemetry Strip */}
        <div className="grid grid-cols-4 divide-x divide-border/70 border-t border-border/70 bg-surface/55">
          <div className="py-2.5 sm:py-3 px-1.5 sm:px-3 text-center">
            <div
              className={`text-[13px] sm:text-lg font-black leading-none tabular-nums truncate ${metrics.netCashflow >= 0
                ? 'text-foreground'
                : 'text-rose-600 dark:text-rose-400'
                }`}
            >
              {metrics.netCashflow < 0 ? '-' : ''}₹{Math.abs(metrics.netCashflow).toLocaleString('en-IN')}
            </div>
            <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
              {metrics.netCashflow >= 0 ? 'Net' : 'Deficit'}
            </div>
          </div>

          <div className="py-2.5 sm:py-3 px-1.5 sm:px-3 text-center">
            <div className="text-[13px] sm:text-lg font-black text-emerald-600 dark:text-emerald-400 leading-none tabular-nums truncate">
              +₹{metrics.totalInflow.toLocaleString('en-IN')}
            </div>
            <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
              Collected
            </div>
          </div>

          <div className="py-2.5 sm:py-3 px-1.5 sm:px-3 text-center">
            <div className="text-[13px] sm:text-lg font-black text-amber-600 dark:text-amber-400 leading-none tabular-nums truncate">
              ₹{metrics.bookingPending.toLocaleString('en-IN')}
            </div>
            <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
              Pending
            </div>
          </div>

          <div className="py-2.5 sm:py-3 px-1.5 sm:px-3 text-center">
            <div className="text-[13px] sm:text-lg font-black text-rose-600 dark:text-rose-400 leading-none tabular-nums truncate">
              -₹{metrics.totalExpenses.toLocaleString('en-IN')}
            </div>
            <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-foreground/50 mt-1">
              Expenses
            </div>
          </div>
        </div>
      </div>

      {/* Standalone Segmented Tab Switcher */}
      <div className="p-1 rounded-2xl bg-card border border-border/80 shadow-xs grid grid-cols-2 sm:inline-flex gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('settlements')}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeTab === 'settlements'
            ? 'bg-primary text-primary-foreground shadow-xs'
            : 'text-foreground/60 hover:text-foreground'
            }`}
        >
          <CreditCard className="w-3.5 h-3.5 shrink-0" />
          <span>Booking Fees</span>
          <span
            className={`text-[9.5px] px-1.5 py-0.5 rounded-full font-mono font-bold leading-none ${activeTab === 'settlements'
              ? 'bg-primary-foreground/20 text-primary-foreground'
              : 'bg-foreground/10 text-foreground/60'
              }`}
          >
            {metrics.activeBookingsCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('ledger')}
          className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${activeTab === 'ledger'
            ? 'bg-primary text-primary-foreground shadow-xs'
            : 'text-foreground/60 hover:text-foreground'
            }`}
        >
          <Receipt className="w-3.5 h-3.5 shrink-0" />
          <span>Ops Ledger</span>
          <span
            className={`text-[9.5px] px-1.5 py-0.5 rounded-full font-mono font-bold leading-none ${activeTab === 'ledger'
              ? 'bg-primary-foreground/20 text-primary-foreground'
              : 'bg-foreground/10 text-foreground/60'
              }`}
          >
            {ledgerEntries.length}
          </span>
        </button>
      </div>

      {/* ── INLINE SEARCH & FILTER PILLS ── */}
      <div className="space-y-2.5">
        <div className="relative w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-foreground/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeTab === 'settlements'
                ? 'Search player, court, or booking ref...'
                : 'Search expenses, categories, or notes...'
            }
            className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-card border border-border/80 text-xs font-semibold text-foreground placeholder:text-foreground/40 outline-none focus:border-primary/60 shadow-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-foreground/45 hover:text-foreground p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {activeTab === 'settlements' ? (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
            {([
              { id: 'ALL' as const, label: 'All Bookings', count: metrics.activeBookingsCount },
              { id: 'UNPAID' as const, label: 'Pending Dues', count: metrics.unpaidCount },
              { id: 'PAID' as const, label: 'Paid', count: metrics.paidCount },
            ]).map((f) => {
              const isActive = settlementFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSettlementFilter(f.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${isActive
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'border-border/80 bg-card text-foreground/65 hover:text-foreground'
                    }`}
                >
                  <span>{f.label}</span>
                  <span
                    className={`text-[9.5px] px-1.5 py-0.5 rounded-full font-mono font-bold leading-none ${isActive ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-foreground/10 text-foreground/60'
                      }`}
                  >
                    {f.count}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
            {([
              { id: 'ALL' as const, label: 'All Entries' },
              { id: 'EXPENSE' as const, label: 'Expenses' },
              { id: 'INCOME' as const, label: 'Other Income' },
            ]).map((f) => {
              const isActive = ledgerTypeFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setLedgerTypeFilter(f.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${isActive
                    ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                    : 'border-border/80 bg-surface text-muted-foreground hover:text-foreground'
                    }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ── ACTIVE TAB CONTENT ── */}
      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-[20px] bg-card border border-border/80" />
          ))}
        </div>
      ) : activeTab === 'settlements' ? (
        filteredSettlements.length === 0 ? (
          <div className="p-10 text-center rounded-[22px] bg-card border border-border/80 space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center mx-auto">
              <CreditCard className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-black text-foreground">No Booking Settlements</h3>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto">
              Court reservation fees and pending collections will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredSettlements.map((b) => {
              const isPaid = b.paymentStatus === 'PAID';
              const due = Math.max(0, (Number(b.totalAmount) || 0) - (Number(b.paidAmount) || 0));

              return (
                <div
                  key={b.bookingUuid || b.bookingId}
                  className="rounded-[20px] bg-card border border-border/80 overflow-hidden shadow-sm transition-all hover:border-primary/40"
                >
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-black text-foreground truncate leading-tight">
                          {b.guestName || 'Walk-In Player'}
                        </h3>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] font-semibold text-muted-foreground flex-wrap">
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="w-3 h-3 text-primary" />
                            {b.facilityName}
                          </span>
                          {b.guestPhone && (
                            <>
                              <span>•</span>
                              <span className="font-mono">{b.guestPhone}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider shrink-0 ${isPaid
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
                          : 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25'
                          }`}
                      >
                        {b.paymentStatus}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface/75 border border-border/60 text-[11px] font-mono font-bold text-foreground/85">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <CalendarDays className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span>{formatShortDate(b.bookingDate)}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 shrink-0">
                        <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>
                          {formatTime12H(b.startTime)} – {formatTime12H(b.endTime)}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Tinted Footer Band */}
                  <div className="px-4 py-2.5 bg-surface/60 border-t border-border/70 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-base font-black font-mono text-foreground leading-none">
                        ₹{b.totalAmount}
                      </span>
                      <span className="text-[9.5px] font-mono font-bold text-muted-foreground block mt-0.5">
                        #{b.bookingNumber}
                      </span>
                    </div>

                    {isPaid ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-black">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Settled</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleMarkBookingPaid(b)}
                        disabled={collectingId === b.bookingUuid}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground font-black text-[11px] hover:brightness-110 active:scale-95 transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                      >
                        {collectingId === b.bookingUuid ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Banknote className="w-3.5 h-3.5" />
                        )}
                        <span>Collect ₹{due > 0 ? due : b.totalAmount}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : filteredLedger.length === 0 ? (
        <div className="p-10 text-center rounded-[22px] bg-card border border-border/80 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center mx-auto">
            <Receipt className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-black text-foreground">No Ledger Entries Yet</h3>
          <p className="text-xs text-muted-foreground max-w-xs mx-auto">
            Track court maintenance, electricity bills, staff payouts, or pro-shop &amp; rental income here.
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => openEntryModal('EXPENSE')}
              className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-black text-xs shadow-xs cursor-pointer"
            >
              + Log Expense
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredLedger.map((entry) => {
            const isIncome = entry.transactionType === 'INCOME';
            return (
              <div
                key={entry.financeUuid || entry.financeId}
                className="rounded-[20px] bg-card border border-border/80 overflow-hidden shadow-sm"
              >
                <div className="p-4 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${isIncome
                        ? 'bg-emerald-500/12 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                        : 'bg-rose-500/12 border-rose-500/25 text-rose-600 dark:text-rose-400'
                        }`}
                    >
                      {isIncome ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-black text-foreground truncate leading-snug">
                        {entry.title}
                      </h4>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[10.5px] font-semibold text-muted-foreground flex-wrap">
                        <span>{entry.category}</span>
                        <span>•</span>
                        <span>{formatShortDate(entry.transactionDate)}</span>
                        {entry.paymentMethod && (
                          <>
                            <span>•</span>
                            <span className="uppercase">{entry.paymentMethod}</span>
                          </>
                        )}
                      </div>
                      {entry.notes && (
                        <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">
                          {entry.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span
                      className={`text-base font-black font-mono ${isIncome
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                        }`}
                    >
                      {isIncome ? '+' : '-'}₹{Number(entry.amount).toLocaleString('en-IN')}
                    </span>
                    {entry.financeUuid && (
                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(entry.financeUuid!)}
                        disabled={deletingLedgerId === entry.financeUuid}
                        aria-label="Delete entry"
                        className="w-7 h-7 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center hover:bg-rose-500/20 transition-all cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (>= md) - CLEAN FINANCIAL COMMAND CENTER
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block space-y-5">
        {/* 1. Clean Top Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground truncate">
                Finances
              </h1>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-card border border-border/80 text-text-muted font-semibold">
                {venue?.name || orgName}
              </span>
            </div>
            <p className="text-xs font-medium text-text-muted">
              Booking settlements, pending dues, and operational income &amp; expenses
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openEntryModal('EXPENSE')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-error/10 hover:bg-error/15 border border-error/25 text-error font-bold text-xs transition-all cursor-pointer"
            >
              <ArrowDownRight className="w-3.5 h-3.5" />
              <span>Add Expense</span>
            </button>
            <button
              type="button"
              onClick={() => openEntryModal('INCOME')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:opacity-95 active:scale-[0.98] transition-all shadow-xs cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Other Income</span>
            </button>
          </div>
        </div>

        {/* 2. Sculpted 4-Card Financial Summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-xs flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-semibold text-text-muted">
                {metrics.netCashflow >= 0 ? 'Net Cashflow' : 'Net Deficit'}
              </div>
              <div
                className={`text-2xl font-extrabold tabular-nums truncate ${
                  metrics.netCashflow >= 0 ? 'text-foreground' : 'text-error'
                }`}
              >
                {metrics.netCashflow < 0 ? '-' : ''}₹{Math.abs(metrics.netCashflow).toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-text-muted truncate">Collected minus expenses</div>
            </div>
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-primary shrink-0"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            >
              <Wallet className="w-4 h-4" />
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-xs flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-semibold text-text-muted">Collected</div>
              <div className="text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400 truncate">
                +₹{metrics.totalInflow.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-text-muted truncate">{metrics.paidCount} settled bookings</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-xs flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-semibold text-text-muted">Pending Dues</div>
              <div className="text-2xl font-extrabold tabular-nums text-warning truncate">
                ₹{metrics.bookingPending.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-text-muted truncate">{metrics.unpaidCount} unpaid bookings</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-warning/12 text-warning flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-border/80 bg-card shadow-xs flex items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[11px] font-semibold text-text-muted">Expenses</div>
              <div className="text-2xl font-extrabold tabular-nums text-error truncate">
                -₹{metrics.totalExpenses.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-text-muted truncate">{ledgerEntries.length} ledger entries</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-error/10 text-error flex items-center justify-center shrink-0">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* 3. Unified Tab & Filter Command Bar */}
        <div className="p-3.5 rounded-2xl border border-border/80 bg-card shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* Primary Tabs */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface border border-border/70">
              <button
                type="button"
                onClick={() => setActiveTab('settlements')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'settlements'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Booking Fees</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold tabular-nums leading-none ${
                    activeTab === 'settlements' ? '' : 'bg-card text-text-muted'
                  }`}
                  style={
                    activeTab === 'settlements'
                      ? { backgroundColor: 'rgba(0, 0, 0, 0.22)', color: '#FFFFFF' }
                      : undefined
                  }
                >
                  {metrics.activeBookingsCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('ledger')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'ledger'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-text-muted hover:text-foreground'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Ops Ledger</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold tabular-nums leading-none ${
                    activeTab === 'ledger' ? '' : 'bg-card text-text-muted'
                  }`}
                  style={
                    activeTab === 'ledger'
                      ? { backgroundColor: 'rgba(0, 0, 0, 0.22)', color: '#FFFFFF' }
                      : undefined
                  }
                >
                  {ledgerEntries.length}
                </span>
              </button>
            </div>

            {/* Sub-Filter Pills */}
            {activeTab === 'settlements' ? (
              <div className="flex items-center gap-1.5">
                {([
                  { id: 'ALL' as const, label: 'All', count: metrics.activeBookingsCount },
                  { id: 'UNPAID' as const, label: 'Pending Dues', count: metrics.unpaidCount },
                  { id: 'PAID' as const, label: 'Paid', count: metrics.paidCount },
                ]).map((f) => {
                  const isActive = settlementFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSettlementFilter(f.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all flex items-center gap-1.5 cursor-pointer ${
                        isActive
                          ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                          : 'bg-surface border-border/70 text-text-muted hover:text-foreground hover:border-primary/30'
                      }`}
                    >
                      <span>{f.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold tabular-nums leading-none ${
                          isActive ? '' : 'bg-card text-text-muted'
                        }`}
                        style={
                          isActive
                            ? { backgroundColor: 'rgba(0, 0, 0, 0.22)', color: '#FFFFFF' }
                            : undefined
                        }
                      >
                        {f.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                {([
                  { id: 'ALL' as const, label: 'All Entries' },
                  { id: 'EXPENSE' as const, label: 'Expenses' },
                  { id: 'INCOME' as const, label: 'Other Income' },
                ]).map((f) => {
                  const isActive = ledgerTypeFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setLedgerTypeFilter(f.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                          : 'bg-surface border-border/70 text-text-muted hover:text-foreground hover:border-primary/30'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === 'settlements'
                  ? 'Search player, court, booking #...'
                  : 'Search expenses, categories...'
              }
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-surface border border-border/80 text-xs font-medium text-foreground placeholder:text-text-muted/70 outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 4. Active Tab Content */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 rounded-2xl bg-card border border-border/70" />
            ))}
          </div>
        ) : activeTab === 'settlements' ? (
          filteredSettlements.length === 0 ? (
            <div className="p-14 text-center rounded-3xl bg-card border border-border/80 space-y-3 max-w-lg mx-auto">
              <div
                className="w-12 h-12 rounded-2xl text-primary flex items-center justify-center mx-auto"
                style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
              >
                <CreditCard className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-foreground">No Booking Settlements</h3>
              <p className="text-sm text-text-muted max-w-sm mx-auto leading-relaxed">
                Court reservation fees and pending collections will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredSettlements.map((b) => {
                const isPaid = b.paymentStatus === 'PAID';
                const due = Math.max(0, (Number(b.totalAmount) || 0) - (Number(b.paidAmount) || 0));

                return (
                  <div
                    key={b.bookingUuid || b.bookingId}
                    className="rounded-2xl bg-card border border-border/80 hover:border-primary/40 transition-all shadow-xs flex flex-col justify-between p-5 gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-extrabold text-foreground truncate">
                            {b.guestName || 'Walk-In Player'}
                          </h3>
                          <div className="flex items-center gap-1.5 mt-0.5 text-xs font-medium text-text-muted flex-wrap">
                            <span>{b.facilityName}</span>
                            {b.guestPhone && (
                              <>
                                <span>·</span>
                                <span className="font-mono">{b.guestPhone}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[10.5px] font-bold uppercase shrink-0 ${
                            isPaid
                              ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                              : 'bg-warning/12 text-warning border-warning/25'
                          }`}
                        >
                          {b.paymentStatus}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-surface/60 border border-border/70 text-xs font-medium text-foreground">
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <CalendarDays className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span>{formatShortDate(b.bookingDate)}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-text-muted shrink-0">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>
                            {formatTime12H(b.startTime)} – {formatTime12H(b.endTime)}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-border/60 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-lg font-extrabold tabular-nums text-foreground leading-none">
                          ₹{Number(b.totalAmount || 0).toLocaleString('en-IN')}
                        </span>
                        <span className="text-[11px] font-mono text-text-muted block mt-0.5">
                          {b.bookingNumber}
                        </span>
                      </div>

                      {isPaid ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Settled</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleMarkBookingPaid(b)}
                          disabled={collectingId === b.bookingUuid}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs hover:opacity-95 active:scale-[0.98] transition-all shadow-xs disabled:opacity-50 cursor-pointer whitespace-nowrap"
                        >
                          {collectingId === b.bookingUuid ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Banknote className="w-3.5 h-3.5" />
                          )}
                          <span>Collect ₹{due > 0 ? due : b.totalAmount}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : filteredLedger.length === 0 ? (
          <div className="p-14 text-center rounded-3xl bg-card border border-border/80 space-y-3 max-w-lg mx-auto">
            <div
              className="w-12 h-12 rounded-2xl text-primary flex items-center justify-center mx-auto"
              style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
            >
              <Receipt className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-foreground">No Ledger Entries Yet</h3>
            <p className="text-sm text-text-muted max-w-sm mx-auto leading-relaxed">
              Track court maintenance, electricity bills, staff payouts, or rental income here.
            </p>
            <button
              type="button"
              onClick={() => openEntryModal('EXPENSE')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Log Expense</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredLedger.map((entry) => {
              const isIncome = entry.transactionType === 'INCOME';
              return (
                <div
                  key={entry.financeUuid || entry.financeId}
                  className="p-5 rounded-2xl bg-card border border-border/80 hover:border-primary/40 transition-all shadow-xs flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isIncome
                          ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                          : 'bg-error/10 text-error'
                      }`}
                    >
                      {isIncome ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-extrabold text-foreground truncate">{entry.title}</h4>
                      <div className="flex items-center gap-1.5 mt-0.5 text-xs font-medium text-text-muted flex-wrap">
                        <span>{entry.category}</span>
                        <span>·</span>
                        <span>{formatShortDate(entry.transactionDate)}</span>
                        {entry.paymentMethod && (
                          <>
                            <span>·</span>
                            <span className="uppercase">{entry.paymentMethod}</span>
                          </>
                        )}
                      </div>
                      {entry.notes && (
                        <p className="text-xs text-text-muted mt-1.5 line-clamp-2">{entry.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span
                      className={`text-base font-extrabold tabular-nums ${
                        isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-error'
                      }`}
                    >
                      {isIncome ? '+' : '-'}₹{Number(entry.amount).toLocaleString('en-IN')}
                    </span>
                    {entry.financeUuid && (
                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(entry.financeUuid!)}
                        disabled={deletingLedgerId === entry.financeUuid}
                        aria-label="Delete entry"
                        className="p-1.5 rounded-lg border border-border/80 bg-surface text-text-muted hover:text-error hover:border-error/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── ADD EXPENSE / OTHER INCOME MODAL ── */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-card border border-border/80 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-border/70 flex items-center justify-between">
              <h3 className="text-sm font-black text-foreground">
                {entryType === 'EXPENSE' ? 'Log Venue Expense' : 'Record Venue Income'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-surface border border-border/70 flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEntry} className="p-5 space-y-4 max-h-[82vh] overflow-y-auto">
              {/* Type Toggle */}
              <div className="p-1 rounded-xl bg-surface border border-border/70 grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEntryType('EXPENSE');
                    setCategory(VENUE_EXPENSE_CATEGORIES[0].id);
                  }}
                  className={`py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${entryType === 'EXPENSE'
                    ? 'bg-rose-500 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                    }`}
                >
                  Expense
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEntryType('INCOME');
                    setCategory(VENUE_INCOME_CATEGORIES[0].id);
                  }}
                  className={`py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${entryType === 'INCOME'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                    }`}
                >
                  Other Income
                </button>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-foreground/75">Description</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={entryType === 'EXPENSE' ? 'e.g., LED floodlight repair' : 'e.g., Racket & shoe rentals'}
                  className="w-full px-3 py-2.5 rounded-xl bg-surface border border-border/80 text-xs font-medium text-foreground outline-none focus:border-primary"
                />
              </div>

              {/* Amount + Quick Presets */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-foreground/75">Amount (₹)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2.5 rounded-xl bg-surface border border-border/80 text-sm font-mono font-black text-foreground outline-none focus:border-primary"
                />
                <div className="flex items-center gap-1.5 flex-wrap">
                  {AMOUNT_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmount(String(preset))}
                      className="px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[10px] font-mono font-bold text-foreground/75 hover:border-primary hover:text-primary transition-colors cursor-pointer"
                    >
                      ₹{preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category Chips */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-foreground/75">Category</label>
                <div className="flex flex-wrap gap-1.5">
                  {(entryType === 'EXPENSE' ? VENUE_EXPENSE_CATEGORIES : VENUE_INCOME_CATEGORIES).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all flex items-center gap-1 cursor-pointer ${category === cat.id
                        ? 'bg-primary text-primary-foreground border-primary font-black'
                        : 'bg-surface border-border/70 text-foreground/75 hover:text-foreground'
                        }`}
                    >
                      <span>{cat.icon}</span>
                      <span>{cat.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Date & Payment Method */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-foreground/75">Date</label>
                  <input
                    type="date"
                    value={transactionDate}
                    onChange={(e) => setTransactionDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-surface border border-border/80 text-xs font-mono font-bold text-foreground outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-foreground/75">Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-surface border border-border/80 text-xs font-bold text-foreground outline-none focus:border-primary"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-foreground/75">Notes (Optional)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Vendor name, invoice #, or remarks..."
                  className="w-full px-3 py-2 rounded-xl bg-surface border border-border/80 text-xs font-medium text-foreground outline-none focus:border-primary"
                />
              </div>

              {formError && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-400 text-xs font-bold">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-black text-xs hover:brightness-110 active:scale-[0.98] transition-all shadow-sm shadow-primary/25 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'Saving...' : entryType === 'EXPENSE' ? 'Save Venue Expense' : 'Save Venue Income'}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
