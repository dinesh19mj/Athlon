'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Calendar,
  Play,
  Square,
  Eye,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Globe,
  Home,
  X,
  CalendarRange,
  Radio,
  SlidersHorizontal,
  Image as ImageIcon,
  Upload,
} from 'lucide-react';
import {
  AdminFestivalService,
  FestivalAnimationDto,
  FestivalAnimationType,
  FestivalIntensity,
  FESTIVAL_ANIMATION_OPTIONS,
  SaveFestivalAnimationPayload,
} from '@/lib/api/festival';
import { FestivalAnimationLayer } from '@/components/festival/FestivalAnimationLayer';

function toDateInputValue(iso?: string | null): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function formatDateRange(start?: string | null, end?: string | null): string {
  if (!start || !end) return '';
  const s = formatShortDate(start);
  const e = formatShortDate(end);
  return s === e ? s : `${s} – ${e}`;
}

function FestivalIconGlyph({ type, size = 'md' }: { type?: FestivalAnimationType; size?: 'sm' | 'md' | 'lg' }) {
  if (type === 'TRICOLOR_CONFETTI') {
    const dim = size === 'lg' ? 'w-7 h-5' : size === 'sm' ? 'w-5 h-3.5' : 'w-6 h-4';
    return (
      <svg viewBox="0 0 36 24" className={`${dim} rounded-[3px] shadow-2xs shrink-0`} aria-label="Indian Flag">
        <rect width="36" height="8" y="0" fill="#FF9933" />
        <rect width="36" height="8" y="8" fill="#FFFFFF" />
        <rect width="36" height="8" y="16" fill="#138808" />
        <circle cx="18" cy="12" r="3" fill="none" stroke="#000080" strokeWidth="1.1" />
        <circle cx="18" cy="12" r="0.8" fill="#000080" />
      </svg>
    );
  }
  const meta = FESTIVAL_ANIMATION_OPTIONS.find((o) => o.value === type);
  return <span>{meta?.emoji || '✨'}</span>;
}

export default function AdminFestivalsPage() {
  const [festivals, setFestivals] = useState<FestivalAnimationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'LIVE' | 'SCHEDULED' | 'CUSTOM'>('ALL');

  // Live Preview State
  const [previewFestival, setPreviewFestival] = useState<FestivalAnimationDto | null>(null);

  // Schedule Modal State
  const [scheduleTarget, setScheduleTarget] = useState<FestivalAnimationDto | null>(null);
  const [schedStartDate, setSchedStartDate] = useState('');
  const [schedEndDate, setSchedEndDate] = useState('');
  const [schedEnabled, setSchedEnabled] = useState(true);
  const [savingSchedule, setSavingSchedule] = useState(false);

  // Create / Edit Modal State
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<'GENERAL' | 'BANNER' | 'TIMING'>('GENERAL');
  const [editingFestival, setEditingFestival] = useState<FestivalAnimationDto | null>(null);
  const [savingEditor, setSavingEditor] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [formState, setFormState] = useState<{
    name: string;
    greetingTitle: string;
    greetingSubtitle: string;
    animationType: FestivalAnimationType;
    intensity: FestivalIntensity;
    accentColor: string;
    showOnMarketplace: boolean;
    showOnUserHome: boolean;
    showGreetingBanner: boolean;
    ctaLabel: string;
    ctaUrl: string;
    heroBannerImageUrl: string;
    frameDisplaySeconds: string;
    frameRepeatMinutes: string;
    animationDisplaySeconds: string;
    animationRepeatMinutes: string;
    scheduleEnabled: boolean;
    startDate: string;
    endDate: string;
  }>({
    name: '',
    greetingTitle: '',
    greetingSubtitle: '',
    animationType: 'FIREWORKS',
    intensity: 'MEDIUM',
    accentColor: '#f59e0b',
    showOnMarketplace: true,
    showOnUserHome: true,
    showGreetingBanner: false,
    ctaLabel: '',
    ctaUrl: '',
    heroBannerImageUrl: '',
    frameDisplaySeconds: '10',
    frameRepeatMinutes: '10',
    animationDisplaySeconds: '0',
    animationRepeatMinutes: '10',
    scheduleEnabled: false,
    startDate: '',
    endDate: '',
  });

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const loadFestivals = async () => {
    setLoading(true);
    try {
      const res = await AdminFestivalService.getAll();
      if (res?.success && Array.isArray(res.data)) {
        setFestivals(res.data);
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to load festival animations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFestivals();
  }, []);

  const liveFestival = useMemo(
    () =>
      festivals.find(
        (f) => f.effectiveStatus === 'LIVE_MANUAL' || f.effectiveStatus === 'LIVE_SCHEDULED'
      ) || null,
    [festivals]
  );

  const upcomingScheduled = useMemo(
    () =>
      festivals
        .filter((f) => f.effectiveStatus === 'SCHEDULED' || f.effectiveStatus === 'LIVE_SCHEDULED')
        .sort((a, b) => (a.startDate || '').localeCompare(b.startDate || '')),
    [festivals]
  );

  const filteredFestivals = useMemo(() => {
    if (activeFilter === 'LIVE') {
      return festivals.filter(
        (f) => f.effectiveStatus === 'LIVE_MANUAL' || f.effectiveStatus === 'LIVE_SCHEDULED'
      );
    }
    if (activeFilter === 'SCHEDULED') {
      return festivals.filter(
        (f) => f.effectiveStatus === 'SCHEDULED' || f.effectiveStatus === 'LIVE_SCHEDULED'
      );
    }
    if (activeFilter === 'CUSTOM') {
      return festivals.filter((f) => !f.isSystemPreset);
    }
    return festivals;
  }, [festivals, activeFilter]);

  const handleActivate = async (f: FestivalAnimationDto) => {
    setActionLoadingId(f.festivalUuid);
    try {
      await AdminFestivalService.activate(f.festivalUuid);
      showToast('success', `"${f.name}" is now live on home pages!`);
      await loadFestivals();
    } catch (err: any) {
      showToast('error', err?.data?.message || err?.message || 'Failed to activate festival.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeactivateAll = async () => {
    setActionLoadingId('DEACTIVATE_ALL');
    try {
      await AdminFestivalService.deactivateAll();
      showToast('success', 'Active festival animation stopped.');
      await loadFestivals();
    } catch (err: any) {
      showToast('error', err?.data?.message || err?.message || 'Failed to stop animations.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const openScheduleModal = (f: FestivalAnimationDto) => {
    setScheduleTarget(f);
    const today = new Date().toISOString().slice(0, 10);
    setSchedStartDate(toDateInputValue(f.startDate) || today);
    setSchedEndDate(toDateInputValue(f.endDate) || today);
    setSchedEnabled(true);
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleTarget) return;
    setSavingSchedule(true);
    try {
      await AdminFestivalService.schedule(scheduleTarget.festivalUuid, {
        startDate: schedEnabled && schedStartDate ? `${schedStartDate}T00:00:00` : null,
        endDate: schedEnabled && schedEndDate ? `${schedEndDate}T23:59:59` : null,
        scheduleEnabled: schedEnabled,
      });
      showToast(
        'success',
        schedEnabled
          ? `Scheduled "${scheduleTarget.name}" (${schedStartDate} to ${schedEndDate}).`
          : `Cleared schedule for "${scheduleTarget.name}".`
      );
      setScheduleTarget(null);
      await loadFestivals();
    } catch (err: any) {
      showToast('error', err?.data?.message || err?.message || 'Could not save schedule.');
    } finally {
      setSavingSchedule(false);
    }
  };

  const openCreateModal = () => {
    setEditingFestival(null);
    setFormState({
      name: '',
      greetingTitle: '',
      greetingSubtitle: '',
      animationType: 'GOLDEN_CONFETTI',
      intensity: 'MEDIUM',
      accentColor: '#f59e0b',
      showOnMarketplace: true,
      showOnUserHome: true,
      showGreetingBanner: false,
      ctaLabel: '',
      ctaUrl: '',
      heroBannerImageUrl: '',
      frameDisplaySeconds: '10',
      frameRepeatMinutes: '10',
      animationDisplaySeconds: '0',
      animationRepeatMinutes: '10',
      scheduleEnabled: false,
      startDate: '',
      endDate: '',
    });
    setEditorTab('GENERAL');
    setEditorOpen(true);
  };

  const openEditModal = (f: FestivalAnimationDto) => {
    setEditingFestival(f);
    setEditorTab('GENERAL');
    setFormState({
      name: f.name,
      greetingTitle: f.greetingTitle,
      greetingSubtitle: f.greetingSubtitle || '',
      animationType: f.animationType,
      intensity: f.intensity,
      accentColor: f.accentColor || '#f59e0b',
      showOnMarketplace: f.showOnMarketplace,
      showOnUserHome: f.showOnUserHome,
      showGreetingBanner: false,
      ctaLabel: f.ctaLabel || '',
      ctaUrl: f.ctaUrl || '',
      heroBannerImageUrl: f.heroBannerImageUrl || '',
      frameDisplaySeconds: String(f.frameDisplaySeconds ?? 10),
      frameRepeatMinutes: String(f.frameRepeatMinutes ?? 10),
      animationDisplaySeconds: String(f.animationDisplaySeconds ?? 0),
      animationRepeatMinutes: String(f.animationRepeatMinutes ?? 10),
      scheduleEnabled: f.scheduleEnabled,
      startDate: toDateInputValue(f.startDate),
      endDate: toDateInputValue(f.endDate),
    });
    setEditorOpen(true);
  };

  const handleBannerFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    try {
      const res = await AdminFestivalService.uploadBanner(file);
      if (res?.success && res.data?.url) {
        setFormState((s) => ({ ...s, heroBannerImageUrl: res.data.url }));
        showToast('success', 'Hero banner image uploaded!');
      } else {
        showToast('error', res?.message || 'Failed to upload banner image.');
      }
    } catch (err: any) {
      showToast('error', err?.data?.message || err?.message || 'Failed to upload banner image.');
    } finally {
      setUploadingBanner(false);
      e.target.value = '';
    }
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.greetingTitle.trim()) {
      showToast('error', 'Festival Name and Greeting Title are required.');
      return;
    }
    setSavingEditor(true);
    try {
      const payload: SaveFestivalAnimationPayload = {
        name: formState.name.trim(),
        greetingTitle: formState.greetingTitle.trim(),
        greetingSubtitle: formState.greetingSubtitle.trim() || undefined,
        animationType: formState.animationType,
        intensity: formState.intensity,
        accentColor: formState.accentColor.trim() || undefined,
        showOnMarketplace: formState.showOnMarketplace,
        showOnUserHome: formState.showOnUserHome,
        showGreetingBanner: false,
        ctaLabel: formState.ctaLabel.trim() || undefined,
        ctaUrl: formState.ctaUrl.trim() || undefined,
        heroBannerImageUrl: formState.heroBannerImageUrl.trim() || null,
        frameDisplaySeconds: Math.max(3, Math.min(120, Number(formState.frameDisplaySeconds) || 10)),
        frameRepeatMinutes: Math.max(1, Math.min(1440, Number(formState.frameRepeatMinutes) || 10)),
        animationDisplaySeconds: Math.max(0, Math.min(600, Number(formState.animationDisplaySeconds) || 0)),
        animationRepeatMinutes: Math.max(1, Math.min(1440, Number(formState.animationRepeatMinutes) || 10)),
        scheduleEnabled: formState.scheduleEnabled,
        startDate: formState.scheduleEnabled && formState.startDate ? `${formState.startDate}T00:00:00` : null,
        endDate: formState.scheduleEnabled && formState.endDate ? `${formState.endDate}T23:59:59` : null,
      };

      if (editingFestival) {
        await AdminFestivalService.update(editingFestival.festivalUuid, payload);
        showToast('success', `Updated "${payload.name}".`);
      } else {
        await AdminFestivalService.create(payload);
        showToast('success', `Created "${payload.name}".`);
      }
      setEditorOpen(false);
      await loadFestivals();
    } catch (err: any) {
      showToast('error', err?.data?.message || err?.message || 'Failed to save festival.');
    } finally {
      setSavingEditor(false);
    }
  };

  const handleDelete = async (f: FestivalAnimationDto) => {
    if (!window.confirm(`Delete custom festival "${f.name}"?`)) return;
    setActionLoadingId(f.festivalUuid);
    try {
      await AdminFestivalService.delete(f.festivalUuid);
      showToast('success', `Deleted "${f.name}".`);
      await loadFestivals();
    } catch (err: any) {
      showToast('error', err?.data?.message || err?.message || 'Failed to delete festival.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const liveAccent = liveFestival?.accentColor || 'var(--athlon-primary)';
  const liveMeta = liveFestival
    ? FESTIVAL_ANIMATION_OPTIONS.find((o) => o.value === liveFestival.animationType)
    : null;

  return (
    <div className="space-y-5 pb-24">
      {/* Live In-Page Preview Overlay */}
      {previewFestival && (
        <>
          <FestivalAnimationLayer
            animationType={previewFestival.animationType}
            intensity={previewFestival.intensity}
            accentColor={previewFestival.accentColor}
            frameDisplaySeconds={previewFestival.frameDisplaySeconds}
            frameRepeatMinutes={previewFestival.frameRepeatMinutes}
            animationDisplaySeconds={previewFestival.animationDisplaySeconds}
            animationRepeatMinutes={previewFestival.animationRepeatMinutes}
          />
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-card border border-primary/40 shadow-2xl">
            <Sparkles className="w-4 h-4 text-primary animate-pulse shrink-0" />
            <span className="text-xs font-bold text-foreground whitespace-nowrap">
              Preview: {previewFestival.name}
            </span>
            <button
              type="button"
              onClick={() => setPreviewFestival(null)}
              className="px-3 py-1 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              Stop
            </button>
          </div>
        </>
      )}

      {/* ── Compact Studio Top Bar ─────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-2xl font-black tracking-tight text-foreground truncate">
              Festival Studio
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 shrink-0">
              {festivals.length}
            </span>
          </div>
          <p className="text-[11px] sm:text-xs text-foreground/60 truncate">
            Live &amp; scheduled animations for Marketplace &amp; User Home
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadFestivals}
            disabled={loading}
            className="w-9 h-9 rounded-xl bg-card border border-border hover:bg-surface text-foreground/70 hover:text-foreground flex items-center justify-center transition cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-primary' : ''}`} />
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="h-9 px-3.5 rounded-xl bg-primary hover:opacity-90 text-primary-foreground text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
        </div>
      </div>

      {/* Preview Hero Banner (if uploaded) */}
      {previewFestival && previewFestival.heroBannerImageUrl && (
        <div className="relative w-full h-[185px] sm:h-[205px] rounded-[20px] overflow-hidden border border-primary/40 shadow-md">
          <img
            src={previewFestival.heroBannerImageUrl}
            alt={previewFestival.greetingTitle || previewFestival.name}
            className="w-full h-full object-cover"
          />
          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-black/65 text-white text-[10px] font-bold backdrop-blur-sm">
            Hero Banner Preview
          </span>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`p-3 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-2 ${
            toast.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="leading-snug">{toast.message}</span>
          </div>
          <button type="button" onClick={() => setToast(null)} className="p-1 cursor-pointer shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ── Signature "On-Air" Broadcast Hero Card ─────────────────────────── */}
      <div
        className="relative rounded-[26px] border bg-card overflow-hidden shadow-sm transition-all"
        style={{
          borderColor: liveFestival
            ? `color-mix(in srgb, ${liveAccent} 40%, var(--athlon-border))`
            : 'var(--athlon-border)',
        }}
      >
        {/* Subtle Accent Ambient Glow */}
        <div
          className="absolute -top-12 -right-12 w-44 h-44 rounded-full blur-3xl pointer-events-none opacity-20 dark:opacity-30"
          style={{ backgroundColor: liveFestival ? liveAccent : 'var(--athlon-primary)' }}
        />

        <div className="relative z-10 p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border shadow-xs"
                style={{
                  backgroundColor: liveFestival
                    ? `color-mix(in srgb, ${liveAccent} 14%, var(--athlon-surface))`
                    : 'var(--athlon-surface)',
                  borderColor: liveFestival
                    ? `color-mix(in srgb, ${liveAccent} 35%, var(--athlon-border))`
                    : 'var(--athlon-border)',
                }}
              >
                {liveFestival ? <FestivalIconGlyph type={liveFestival.animationType} size="lg" /> : '🌙'}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {liveFestival ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                      <Radio className="w-3 h-3 animate-pulse" />
                      {liveFestival.effectiveStatus === 'LIVE_SCHEDULED' ? 'On Air · Scheduled' : 'On Air · Manual'}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider bg-surface text-foreground/60 border border-border">
                      Standby
                    </span>
                  )}
                </div>
                <h2 className="text-base sm:text-lg font-black text-foreground tracking-tight mt-1 truncate">
                  {liveFestival ? liveFestival.name : 'No Festival Active'}
                </h2>
                <p className="text-[11px] text-foreground/65 truncate mt-0.5">
                  {liveFestival
                    ? `${liveMeta?.label || liveFestival.animationType} · ${liveFestival.intensity}${
                        liveFestival.scheduleEnabled && liveFestival.startDate && liveFestival.endDate
                          ? ` · ${formatDateRange(liveFestival.startDate, liveFestival.endDate)}`
                          : ''
                      }`
                    : 'Activate any preset or schedule dates below'}
                </p>
              </div>
            </div>

            {liveFestival && (
              <button
                type="button"
                onClick={() =>
                  setPreviewFestival((prev) =>
                    prev?.festivalUuid === liveFestival.festivalUuid ? null : liveFestival
                  )
                }
                className="w-9 h-9 rounded-xl bg-surface hover:bg-surface-hover border border-border flex items-center justify-center text-primary shrink-0 cursor-pointer transition"
                title="Preview Live Animation"
              >
                <Eye className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Bottom Strip: Active Surfaces + Stop CTA */}
          <div className="pt-3 border-t border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap text-[11px]">
              {liveFestival ? (
                <>
                  {liveFestival.showOnMarketplace && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-border font-semibold text-foreground/80">
                      <Globe className="w-3 h-3 text-primary" />
                      Marketplace
                    </span>
                  )}
                  {liveFestival.showOnUserHome && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-border font-semibold text-foreground/80">
                      <Home className="w-3 h-3 text-primary" />
                      User Home
                    </span>
                  )}
                </>
              ) : (
                <span className="text-foreground/55 font-medium">
                  {upcomingScheduled.length > 0
                    ? `${upcomingScheduled.length} upcoming festival${upcomingScheduled.length > 1 ? 's' : ''} scheduled`
                    : 'No upcoming schedules configured'}
                </span>
              )}
            </div>

            {liveFestival && (
              <button
                type="button"
                disabled={actionLoadingId === 'DEACTIVATE_ALL'}
                onClick={handleDeactivateAll}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>{actionLoadingId === 'DEACTIVATE_ALL' ? 'Stopping...' : 'Stop Animation'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Horizontal Upcoming Schedule Timeline ──────────────────────────── */}
      {upcomingScheduled.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10.5px] font-black uppercase tracking-wider text-foreground/65 flex items-center gap-1.5">
              <CalendarRange className="w-3.5 h-3.5 text-primary" />
              <span>Scheduled Timeline</span>
            </span>
            <span className="text-[10px] font-mono font-bold text-primary">
              {upcomingScheduled.length} active
            </span>
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-1 hide-scrollbar">
            {upcomingScheduled.map((f) => {
              const emoji =
                FESTIVAL_ANIMATION_OPTIONS.find((o) => o.value === f.animationType)?.emoji || '✨';
              return (
                <button
                  key={`sched-${f.festivalUuid}`}
                  type="button"
                  onClick={() => openScheduleModal(f)}
                  className="shrink-0 flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-card hover:border-primary/40 border border-border transition cursor-pointer shadow-2xs"
                >
                  <FestivalIconGlyph type={f.animationType} size="sm" />
                  <div className="text-left">
                    <p className="text-xs font-bold text-foreground leading-tight">{f.name}</p>
                    <p className="text-[10px] font-mono font-semibold text-primary mt-0.5">
                      {formatDateRange(f.startDate, f.endDate)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Filter Pill Tabs ───────────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
        {([
          { key: 'ALL' as const, label: `All (${festivals.length})` },
          {
            key: 'LIVE' as const,
            label: `Live (${festivals.filter((f) => f.effectiveStatus === 'LIVE_MANUAL' || f.effectiveStatus === 'LIVE_SCHEDULED').length})`,
          },
          {
            key: 'SCHEDULED' as const,
            label: `Scheduled (${upcomingScheduled.length})`,
          },
          {
            key: 'CUSTOM' as const,
            label: `Custom (${festivals.filter((f) => !f.isSystemPreset).length})`,
          },
        ]).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveFilter(tab.key)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer border ${
              activeFilter === tab.key
                ? 'bg-primary text-primary-foreground border-primary shadow-2xs'
                : 'bg-card text-foreground/70 border-border hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Stylish Festival Cards Grid ────────────────────────────────────── */}
      {loading ? (
        <div className="py-14 text-center text-xs text-foreground/60 space-y-2">
          <RefreshCw className="w-6 h-6 animate-spin text-primary mx-auto" />
          <p>Loading festival studio...</p>
        </div>
      ) : filteredFestivals.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-10 text-center space-y-2">
          <SlidersHorizontal className="w-7 h-7 text-foreground/35 mx-auto" />
          <p className="text-sm font-bold text-foreground">No festivals in this filter</p>
          <p className="text-xs text-foreground/60">Switch filters or create a custom special day.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredFestivals.map((f) => {
            const animMeta = FESTIVAL_ANIMATION_OPTIONS.find((o) => o.value === f.animationType);
            const accent = f.accentColor || '#f59e0b';
            const isLive =
              f.effectiveStatus === 'LIVE_MANUAL' || f.effectiveStatus === 'LIVE_SCHEDULED';
            const isScheduled = f.effectiveStatus === 'SCHEDULED';
            const isBusy = actionLoadingId === f.festivalUuid;
            const isPreviewing = previewFestival?.festivalUuid === f.festivalUuid;

            return (
              <div
                key={f.festivalUuid}
                className={`rounded-[24px] border bg-card overflow-hidden flex flex-col justify-between transition-all shadow-xs ${
                  isLive
                    ? 'border-2 border-emerald-500 ring-1 ring-emerald-500/20'
                    : 'border-border hover:border-primary/40'
                }`}
              >
                {/* Tinted Festival Top Header */}
                <div
                  className="relative px-4 pt-4 pb-3.5 border-b border-border/60 overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, color-mix(in srgb, ${accent} 13%, var(--athlon-card)) 0%, var(--athlon-card) 75%)`,
                  }}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 border shadow-2xs"
                        style={{
                          backgroundColor: `color-mix(in srgb, ${accent} 16%, var(--athlon-card))`,
                          borderColor: `color-mix(in srgb, ${accent} 32%, var(--athlon-border))`,
                        }}
                      >
                        <FestivalIconGlyph type={f.animationType} size="md" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-black text-foreground tracking-tight truncate">
                          {f.name}
                        </h3>
                        <p className="text-[11px] font-medium text-foreground/60 truncate mt-0.5">
                          {animMeta?.label || f.animationType} · {f.intensity}
                        </p>
                      </div>
                    </div>

                    {isLive ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Live
                      </span>
                    ) : isScheduled ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-sky-500/12 text-sky-600 dark:text-sky-400 border border-sky-500/30 shrink-0">
                        <Calendar className="w-2.5 h-2.5" />
                        Scheduled
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-surface text-foreground/50 border border-border shrink-0">
                        {f.effectiveStatus === 'EXPIRED' ? 'Ended' : 'Off'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Body */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
                  <div className="space-y-2.5">
                    <div>
                      <p className="text-xs font-extrabold text-foreground truncate">
                        &ldquo;{f.greetingTitle}&rdquo;
                      </p>
                      {f.greetingSubtitle && (
                        <p className="text-[11px] text-foreground/60 line-clamp-2 mt-0.5 leading-relaxed">
                          {f.greetingSubtitle}
                        </p>
                      )}
                    </div>

                    {f.heroBannerImageUrl && (
                      <div className="relative w-full h-24 rounded-xl overflow-hidden border border-border/80 bg-surface">
                        <img
                          src={f.heroBannerImageUrl}
                          alt={f.name}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/65 text-white text-[9px] font-bold backdrop-blur-xs">
                          <ImageIcon className="w-2.5 h-2.5" />
                          Hero Banner
                        </span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                      <div className="flex items-center gap-1.5">
                        {f.showOnMarketplace && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface border border-border/80 text-[10px] font-semibold text-foreground/75">
                            <Globe className="w-2.5 h-2.5 text-primary" />
                            Market
                          </span>
                        )}
                        {f.showOnUserHome && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface border border-border/80 text-[10px] font-semibold text-foreground/75">
                            <Home className="w-2.5 h-2.5 text-primary" />
                            Home
                          </span>
                        )}
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface border border-border/80 text-[10px] font-semibold text-foreground/70"
                          title="Top & Bottom Frame Display Time & Repeat Interval"
                        >
                          <Clock className="w-2.5 h-2.5 text-primary" />
                          {f.frameDisplaySeconds ?? 10}s / {f.frameRepeatMinutes ?? 10}m
                        </span>
                      </div>

                      {f.scheduleEnabled && f.startDate && f.endDate && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-primary">
                          <Clock className="w-3 h-3" />
                          {formatDateRange(f.startDate, f.endDate)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Clean Bottom Action Bar */}
                  <div className="pt-3 border-t border-border/60 flex items-center gap-1.5">
                    {isLive ? (
                      <button
                        type="button"
                        disabled={actionLoadingId === 'DEACTIVATE_ALL'}
                        onClick={handleDeactivateAll}
                        className="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                      >
                        <Square className="w-3 h-3 fill-current" />
                        <span>Stop</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleActivate(f)}
                        className="flex-1 py-2 px-3 rounded-xl bg-primary hover:opacity-90 text-primary-foreground text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>{isBusy ? '...' : 'Activate'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openScheduleModal(f)}
                      className="h-8 px-2.5 rounded-xl bg-surface hover:bg-surface-hover border border-border text-foreground text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                      title="Schedule Date Range"
                    >
                      <Calendar className="w-3.5 h-3.5 text-primary" />
                      <span className="hidden sm:inline">Schedule</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreviewFestival(isPreviewing ? null : f)}
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center transition cursor-pointer ${
                        isPreviewing
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-surface hover:bg-surface-hover border-border text-foreground/75'
                      }`}
                      title="Preview Animation"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(f)}
                      className="w-8 h-8 rounded-xl bg-surface hover:bg-surface-hover border border-border text-foreground/75 flex items-center justify-center transition cursor-pointer"
                      title="Edit Festival"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    {!f.isSystemPreset && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(f)}
                        className="w-8 h-8 rounded-xl bg-surface hover:bg-rose-500/10 border border-border hover:border-rose-500/30 text-foreground/60 hover:text-rose-500 flex items-center justify-center transition cursor-pointer"
                        title="Delete Custom Festival"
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

      {/* ── Schedule Date Range Modal ─────────────────────────────────────── */}
      {scheduleTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setScheduleTarget(null)}
        >
          <form
            onSubmit={handleSaveSchedule}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-card border border-border shadow-2xl overflow-hidden text-foreground animate-in zoom-in-95 duration-200"
          >
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                  <CalendarRange className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
                    Schedule Date Range
                  </p>
                  <h3 className="text-sm font-black truncate">{scheduleTarget.name}</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setScheduleTarget(null)}
                className="w-8 h-8 rounded-full bg-surface border border-border flex items-center justify-center text-foreground/60 hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <label className="flex items-center justify-between p-3.5 rounded-2xl bg-surface border border-border cursor-pointer">
                <div>
                  <span className="text-xs font-bold text-foreground block">
                    Enable Auto-Schedule
                  </span>
                  <span className="text-[11px] text-foreground/60">
                    Runs automatically between Start Date &amp; End Date
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={schedEnabled}
                  onChange={(e) => setSchedEnabled(e.target.checked)}
                  className="w-4 h-4 accent-primary cursor-pointer"
                />
              </label>

              {schedEnabled && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-foreground/70 block">
                      Start Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={schedStartDate}
                      onChange={(e) => setSchedStartDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-xs font-semibold text-foreground focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-foreground/70 block">
                      End Date *
                    </label>
                    <input
                      type="date"
                      required
                      min={schedStartDate || undefined}
                      value={schedEndDate}
                      onChange={(e) => setSchedEndDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-surface border border-border text-xs font-semibold text-foreground focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setScheduleTarget(null)}
                  className="px-4 py-2 rounded-xl bg-surface border border-border text-xs font-bold text-foreground cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSchedule}
                  className="px-5 py-2 rounded-xl bg-primary hover:opacity-90 text-primary-foreground text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {savingSchedule ? 'Saving...' : schedEnabled ? 'Save Schedule' : 'Clear Schedule'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ── Redesigned Studio Create / Edit Festival Modal ───────────────── */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setEditorOpen(false)}
        >
          <form
            onSubmit={handleSaveEditor}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] max-h-[88vh] flex flex-col rounded-[28px] bg-card border border-border shadow-2xl text-foreground overflow-hidden animate-in zoom-in-95 duration-200"
          >
            {/* Accent-Tinted Studio Modal Header */}
            <div
              className="px-5 pt-4 pb-3.5 border-b border-border/70 shrink-0"
              style={{
                background: `linear-gradient(135deg, color-mix(in srgb, ${formState.accentColor || 'var(--athlon-primary)'} 14%, var(--athlon-card)), var(--athlon-card) 72%)`,
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-2xl flex items-center justify-center text-xl shrink-0 border shadow-2xs"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${formState.accentColor || 'var(--athlon-primary)'} 16%, var(--athlon-surface))`,
                      borderColor: `color-mix(in srgb, ${formState.accentColor || 'var(--athlon-primary)'} 35%, var(--athlon-border))`,
                    }}
                  >
                    <FestivalIconGlyph type={formState.animationType} size="md" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                      {editingFestival ? 'Edit Festival' : 'New Special Day'}
                    </p>
                    <h3 className="text-sm sm:text-base font-black truncate text-foreground">
                      {formState.name.trim() || (editingFestival ? editingFestival.name : 'Create Festival')}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="w-8 h-8 rounded-full bg-surface/90 border border-border flex items-center justify-center text-foreground/60 hover:text-foreground transition cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 3-Tab Segmented Switcher */}
              <div className="grid grid-cols-3 gap-1 p-1 mt-3.5 rounded-2xl bg-surface/90 border border-border/80">
                {(
                  [
                    { id: 'GENERAL', label: 'General', icon: SlidersHorizontal, dot: false },
                    { id: 'BANNER', label: 'Banner', icon: ImageIcon, dot: Boolean(formState.heroBannerImageUrl) },
                    { id: 'TIMING', label: 'Timing', icon: Clock, dot: formState.scheduleEnabled || Number(formState.animationDisplaySeconds) > 0 },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = editorTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setEditorTab(tab.id)}
                      className={`relative py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        active
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-foreground/65 hover:text-foreground'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{tab.label}</span>
                      {tab.dot && !active && (
                        <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Tab Body */}
            <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1">
              {editorTab === 'GENERAL' && (
                <>
                  {/* Identity Group */}
                  <div className="p-3.5 rounded-2xl bg-surface/65 border border-border/80 space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/60 block">
                        Festival / Day Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formState.name}
                        onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                        placeholder="e.g. Onam — Kerala Festival"
                        className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-semibold text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/60 block">
                        Greeting Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={formState.greetingTitle}
                        onChange={(e) => setFormState((s) => ({ ...s, greetingTitle: e.target.value }))}
                        placeholder="e.g. Happy Onam!"
                        className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-semibold text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/60 block">
                        Short Wish / Subtitle
                      </label>
                      <textarea
                        rows={2}
                        value={formState.greetingSubtitle}
                        onChange={(e) => setFormState((s) => ({ ...s, greetingSubtitle: e.target.value }))}
                        placeholder="Short festive wish for players & community"
                        className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-medium text-foreground focus:outline-none focus:border-primary resize-none"
                      />
                    </div>
                  </div>

                  {/* Animation Style & Intensity */}
                  <div className="p-3.5 rounded-2xl bg-surface/65 border border-border/80 space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/60 block">
                        Animation Theme
                      </label>
                      <select
                        value={formState.animationType}
                        onChange={(e) =>
                          setFormState((s) => ({
                            ...s,
                            animationType: e.target.value as FestivalAnimationType,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-bold text-foreground focus:outline-none focus:border-primary"
                      >
                        {FESTIVAL_ANIMATION_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value} className="bg-card text-foreground">
                            {opt.emoji} {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/60 block">
                        Particle Intensity
                      </label>
                      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-card border border-border">
                        {(['LOW', 'MEDIUM', 'HIGH'] as FestivalIntensity[]).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setFormState((s) => ({ ...s, intensity: lvl }))}
                            className={`py-1.5 rounded-lg text-[10.5px] font-extrabold transition cursor-pointer ${
                              formState.intensity === lvl
                                ? 'bg-primary text-primary-foreground shadow-2xs'
                                : 'text-foreground/60 hover:text-foreground'
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Display Surfaces */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/60 block px-0.5">
                      Show On Pages
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setFormState((s) => ({ ...s, showOnMarketplace: !s.showOnMarketplace }))
                        }
                        className={`p-3 rounded-2xl border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                          formState.showOnMarketplace
                            ? 'bg-primary/10 border-primary text-foreground'
                            : 'bg-surface/65 border-border text-foreground/60'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Globe className={`w-4 h-4 shrink-0 ${formState.showOnMarketplace ? 'text-primary' : 'text-foreground/45'}`} />
                          <span className="text-xs font-bold truncate">Marketplace</span>
                        </div>
                        <span
                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                            formState.showOnMarketplace ? 'bg-primary text-primary-foreground' : 'border border-border bg-card'
                          }`}
                        >
                          {formState.showOnMarketplace && <CheckCircle2 className="w-3 h-3" />}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setFormState((s) => ({ ...s, showOnUserHome: !s.showOnUserHome }))
                        }
                        className={`p-3 rounded-2xl border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                          formState.showOnUserHome
                            ? 'bg-primary/10 border-primary text-foreground'
                            : 'bg-surface/65 border-border text-foreground/60'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Home className={`w-4 h-4 shrink-0 ${formState.showOnUserHome ? 'text-primary' : 'text-foreground/45'}`} />
                          <span className="text-xs font-bold truncate">User Home</span>
                        </div>
                        <span
                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                            formState.showOnUserHome ? 'bg-primary text-primary-foreground' : 'border border-border bg-card'
                          }`}
                        >
                          {formState.showOnUserHome && <CheckCircle2 className="w-3 h-3" />}
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              )}

              {editorTab === 'BANNER' && (
                <>
                  {/* Hero Section Banner Image Upload */}
                  <div className="p-3.5 rounded-2xl bg-surface/65 border border-border/80 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground/70 flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-primary" />
                        <span>Home Hero Banner</span>
                      </label>
                      <span className="text-[10px] font-semibold text-foreground/50">
                        Auto-rotates in Hero
                      </span>
                    </div>

                    {formState.heroBannerImageUrl ? (
                      <div className="space-y-2.5">
                        <div className="relative w-full h-40 rounded-2xl overflow-hidden border border-border bg-card shadow-xs">
                          <img
                            src={formState.heroBannerImageUrl}
                            alt="Hero banner preview"
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => setFormState((s) => ({ ...s, heroBannerImageUrl: '' }))}
                            className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-black/75 hover:bg-rose-600 text-white text-[10px] font-bold transition cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                        <label className="w-full py-2 px-3 rounded-xl bg-card border border-border hover:border-primary text-xs font-bold text-foreground flex items-center justify-center gap-1.5 cursor-pointer transition">
                          <Upload className="w-3.5 h-3.5 text-primary" />
                          <span>{uploadingBanner ? 'Uploading...' : 'Replace Banner Image'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingBanner}
                            onChange={handleBannerFileChange}
                            className="hidden"
                          />
                        </label>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center gap-2 py-8 px-4 rounded-2xl border-2 border-dashed border-border hover:border-primary/60 bg-card/70 cursor-pointer transition text-center">
                        <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                          <Upload className="w-5 h-5 text-primary" />
                        </div>
                        <div className="space-y-0.5">
                          <p className="text-xs font-extrabold text-foreground">
                            {uploadingBanner ? 'Uploading banner...' : 'Upload Hero Banner Image'}
                          </p>
                          <p className="text-[10.5px] text-foreground/55">
                            PNG, JPG or WebP · Max 5 MB · 1200×500 recommended
                          </p>
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingBanner}
                          onChange={handleBannerFileChange}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  {/* Optional Tap Destination */}
                  <div className="p-3.5 rounded-2xl bg-surface/65 border border-border/80 space-y-3">
                    <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground/70">
                      Optional Banner Link
                    </p>
                    <div className="space-y-2.5">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-foreground/60 block">
                          Tap URL
                        </label>
                        <input
                          type="text"
                          value={formState.ctaUrl}
                          onChange={(e) => setFormState((s) => ({ ...s, ctaUrl: e.target.value }))}
                          placeholder="e.g. /tournaments or /venues"
                          className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-semibold text-foreground focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-foreground/60 block">
                          Label (Optional)
                        </label>
                        <input
                          type="text"
                          value={formState.ctaLabel}
                          onChange={(e) => setFormState((s) => ({ ...s, ctaLabel: e.target.value }))}
                          placeholder="e.g. Explore Tournaments"
                          className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-semibold text-foreground focus:outline-none focus:border-primary"
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {editorTab === 'TIMING' && (
                <>
                  {/* Top & Bottom Decorative Image Timing */}
                  <div className="p-3.5 rounded-2xl bg-surface/65 border border-border/80 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground/75 flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-primary" />
                        <span>Top &amp; Bottom Images</span>
                      </span>
                      <div className="flex items-center gap-1">
                        {[
                          { s: '10', m: '10', label: '10s / 10m' },
                          { s: '15', m: '5', label: '15s / 5m' },
                        ].map((p) => (
                          <button
                            key={p.label}
                            type="button"
                            onClick={() =>
                              setFormState((st) => ({
                                ...st,
                                frameDisplaySeconds: p.s,
                                frameRepeatMinutes: p.m,
                              }))
                            }
                            className="px-2 py-0.5 rounded-lg bg-card border border-border hover:border-primary text-[9.5px] font-bold text-foreground/70 hover:text-primary transition cursor-pointer"
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-foreground/60 block">
                          Show For (sec)
                        </label>
                        <input
                          type="number"
                          min={3}
                          max={120}
                          value={formState.frameDisplaySeconds}
                          onChange={(e) =>
                            setFormState((s) => ({ ...s, frameDisplaySeconds: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-bold text-foreground focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-foreground/60 block">
                          Repeat Every (min)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={1440}
                          value={formState.frameRepeatMinutes}
                          onChange={(e) =>
                            setFormState((s) => ({ ...s, frameRepeatMinutes: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-bold text-foreground focus:outline-none focus:border-primary"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Canvas Animation Timing */}
                  <div className="p-3.5 rounded-2xl bg-surface/65 border border-border/80 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground/75 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-primary" />
                        <span>Particle Animation</span>
                      </span>
                      <div className="flex items-center gap-1 p-0.5 rounded-lg bg-card border border-border">
                        <button
                          type="button"
                          onClick={() =>
                            setFormState((s) => ({ ...s, animationDisplaySeconds: '0' }))
                          }
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition cursor-pointer ${
                            Number(formState.animationDisplaySeconds) <= 0
                              ? 'bg-primary text-primary-foreground'
                              : 'text-foreground/60'
                          }`}
                        >
                          Always On
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFormState((s) => ({
                              ...s,
                              animationDisplaySeconds:
                                Number(s.animationDisplaySeconds) > 0 ? s.animationDisplaySeconds : '20',
                            }))
                          }
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition cursor-pointer ${
                            Number(formState.animationDisplaySeconds) > 0
                              ? 'bg-primary text-primary-foreground'
                              : 'text-foreground/60'
                          }`}
                        >
                          Timed
                        </button>
                      </div>
                    </div>

                    {Number(formState.animationDisplaySeconds) > 0 ? (
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-foreground/60 block">
                            Play For (sec)
                          </label>
                          <input
                            type="number"
                            min={3}
                            max={600}
                            value={formState.animationDisplaySeconds}
                            onChange={(e) =>
                              setFormState((s) => ({ ...s, animationDisplaySeconds: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-bold text-foreground focus:outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-foreground/60 block">
                            Repeat Every (min)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={1440}
                            value={formState.animationRepeatMinutes}
                            onChange={(e) =>
                              setFormState((s) => ({ ...s, animationRepeatMinutes: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-bold text-foreground focus:outline-none focus:border-primary"
                          />
                        </div>
                      </div>
                    ) : (
                      <p className="text-[11px] text-foreground/55 font-medium">
                        Plays continuously while this festival is active. Switch to <span className="font-bold text-foreground">Timed</span> to auto-pause &amp; repeat.
                      </p>
                    )}
                  </div>

                  {/* Date-Range Auto-Schedule */}
                  <div className="p-3.5 rounded-2xl bg-surface/65 border border-border/80 space-y-3">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground/75 flex items-center gap-1.5">
                        <CalendarRange className="w-3.5 h-3.5 text-primary" />
                        <span>Auto-Schedule Dates</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={formState.scheduleEnabled}
                        onChange={(e) =>
                          setFormState((s) => ({ ...s, scheduleEnabled: e.target.checked }))
                        }
                        className="w-4 h-4 accent-primary"
                      />
                    </label>
                    {formState.scheduleEnabled && (
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-foreground/60 block">
                            Start Date
                          </label>
                          <input
                            type="date"
                            required
                            value={formState.startDate}
                            onChange={(e) => setFormState((s) => ({ ...s, startDate: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-semibold text-foreground focus:outline-none focus:border-primary"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-foreground/60 block">
                            End Date
                          </label>
                          <input
                            type="date"
                            required
                            min={formState.startDate || undefined}
                            value={formState.endDate}
                            onChange={(e) => setFormState((s) => ({ ...s, endDate: e.target.value }))}
                            className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-semibold text-foreground focus:outline-none focus:border-primary"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Sticky Bottom Action Footer */}
            <div className="px-5 py-3.5 border-t border-border/80 bg-card flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2 rounded-xl bg-surface hover:bg-surface-hover border border-border text-xs font-bold text-foreground transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEditor || uploadingBanner}
                className="px-5 py-2 rounded-xl bg-primary hover:opacity-90 text-primary-foreground text-xs font-bold transition cursor-pointer disabled:opacity-60 shadow-xs"
              >
                {savingEditor ? 'Saving...' : editingFestival ? 'Save Changes' : 'Create Festival'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
