'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Megaphone,
  Plus,
  RefreshCw,
  Image as ImageIcon,
  Upload,
  Pencil,
  Trash2,
  Play,
  Pause,
  Globe,
  Home,
  Clock,
  CalendarRange,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowUp,
  ArrowDown,
  Eye,
  MousePointerClick,
  SlidersHorizontal,
  Video,
  Sparkles,
  LayoutGrid,
} from 'lucide-react';
import {
  AdminHeroBannerService,
  HeroBannerAudience,
  HeroBannerCategory,
  HeroBannerDto,
  HeroSettingsDto,
  HERO_BANNER_CATEGORY_OPTIONS,
  SaveHeroBannerPayload,
} from '@/lib/api/heroBanner';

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

export default function AdminHeroBannersPage() {
  const [banners, setBanners] = useState<HeroBannerDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'LIVE' | 'SCHEDULED' | 'PAUSED'>('ALL');
  const [heroSettings, setHeroSettings] = useState<HeroSettingsDto>({
    showIntroVideo: true,
    introVideoSeconds: 0,
    show3DSportsAnimation: true,
    sports3DSeconds: 12,
    showAthlonCard: true,
    athlonCardSeconds: 7,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Create / Edit Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<'DETAILS' | 'PLACEMENT' | 'SCHEDULE'>('DETAILS');
  const [editingBanner, setEditingBanner] = useState<HeroBannerDto | null>(null);
  const [savingEditor, setSavingEditor] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [formState, setFormState] = useState<{
    title: string;
    subtitle: string;
    category: HeroBannerCategory;
    badgeLabel: string;
    imageUrl: string;
    ctaUrl: string;
    openInNewTab: boolean;
    showOnMarketplace: boolean;
    showOnUserHome: boolean;
    targetAudience: HeroBannerAudience;
    displaySeconds: string;
    isActive: boolean;
    scheduleEnabled: boolean;
    startDate: string;
    endDate: string;
  }>({
    title: '',
    subtitle: '',
    category: 'ADVERTISEMENT',
    badgeLabel: '',
    imageUrl: '',
    ctaUrl: '',
    openInNewTab: false,
    showOnMarketplace: true,
    showOnUserHome: true,
    targetAudience: 'ALL',
    displaySeconds: '6',
    isActive: true,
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

  const loadBanners = async () => {
    setLoading(true);
    try {
      const [bannersRes, settingsRes] = await Promise.all([
        AdminHeroBannerService.getAll(),
        AdminHeroBannerService.getSettings().catch(() => null),
      ]);
      if (bannersRes?.success && Array.isArray(bannersRes.data)) {
        setBanners(bannersRes.data);
      }
      if (settingsRes?.success && settingsRes.data) {
        setHeroSettings(settingsRes.data);
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to load hero banners.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateHeroSettings = async (patch: Partial<HeroSettingsDto>) => {
    const next: HeroSettingsDto = { ...heroSettings, ...patch };
    setHeroSettings(next);
    setSavingSettings(true);
    try {
      const res = await AdminHeroBannerService.updateSettings(next);
      if (res?.success && res.data) {
        setHeroSettings(res.data);
      }
      showToast('success', 'Hero display controls updated!');
    } catch (err: any) {
      showToast('error', err?.data?.message || err?.message || 'Failed to update hero controls.');
      await loadBanners();
    } finally {
      setSavingSettings(false);
    }
  };

  useEffect(() => {
    loadBanners();
  }, []);

  const stats = useMemo(() => {
    const live = banners.filter((b) => b.effectiveStatus === 'LIVE').length;
    const scheduled = banners.filter((b) => b.effectiveStatus === 'SCHEDULED').length;
    const totalImpressions = banners.reduce((acc, b) => acc + (b.impressionsCount || 0), 0);
    const totalClicks = banners.reduce((acc, b) => acc + (b.clicksCount || 0), 0);
    return { live, scheduled, totalImpressions, totalClicks };
  }, [banners]);

  const filteredBanners = useMemo(() => {
    if (statusFilter === 'ALL') return banners;
    if (statusFilter === 'PAUSED') {
      return banners.filter((b) => b.effectiveStatus === 'PAUSED' || b.effectiveStatus === 'EXPIRED');
    }
    return banners.filter((b) => b.effectiveStatus === statusFilter);
  }, [banners, statusFilter]);

  const openCreateModal = () => {
    setEditingBanner(null);
    setEditorTab('DETAILS');
    setFormState({
      title: '',
      subtitle: '',
      category: 'ADVERTISEMENT',
      badgeLabel: '',
      imageUrl: '',
      ctaUrl: '',
      openInNewTab: false,
      showOnMarketplace: true,
      showOnUserHome: true,
      targetAudience: 'ALL',
      displaySeconds: '6',
      isActive: true,
      scheduleEnabled: false,
      startDate: '',
      endDate: '',
    });
    setEditorOpen(true);
  };

  const openEditModal = (b: HeroBannerDto) => {
    setEditingBanner(b);
    setEditorTab('DETAILS');
    setFormState({
      title: b.title,
      subtitle: b.subtitle || '',
      category: b.category,
      badgeLabel: b.badgeLabel || '',
      imageUrl: b.imageUrl,
      ctaUrl: b.ctaUrl || '',
      openInNewTab: Boolean(b.openInNewTab),
      showOnMarketplace: b.showOnMarketplace,
      showOnUserHome: b.showOnUserHome,
      targetAudience: b.targetAudience || 'ALL',
      displaySeconds: String(b.displaySeconds ?? 6),
      isActive: b.isActive,
      scheduleEnabled: b.scheduleEnabled,
      startDate: toDateInputValue(b.startDate),
      endDate: toDateInputValue(b.endDate),
    });
    setEditorOpen(true);
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await AdminHeroBannerService.uploadImage(file);
      if (res?.success && res.data?.url) {
        setFormState((s) => ({ ...s, imageUrl: res.data.url }));
        showToast('success', 'Banner image uploaded!');
      } else {
        showToast('error', res?.message || 'Failed to upload image.');
      }
    } catch (err: any) {
      showToast('error', err?.data?.message || err?.message || 'Failed to upload image.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.imageUrl.trim()) {
      setEditorTab('DETAILS');
      showToast('error', 'Please upload a banner image.');
      return;
    }

    setSavingEditor(true);
    try {
      const payload: SaveHeroBannerPayload = {
        title: formState.title.trim(),
        subtitle: formState.subtitle.trim() || undefined,
        category: formState.category,
        badgeLabel: formState.badgeLabel.trim() || undefined,
        imageUrl: formState.imageUrl.trim(),
        ctaUrl: formState.ctaUrl.trim() || undefined,
        openInNewTab: formState.openInNewTab,
        showOnMarketplace: formState.showOnMarketplace,
        showOnUserHome: formState.showOnUserHome,
        targetAudience: formState.targetAudience,
        displayOrder: editingBanner ? editingBanner.displayOrder : banners.length,
        displaySeconds: Math.max(3, Math.min(30, Number(formState.displaySeconds) || 6)),
        isActive: formState.isActive,
        scheduleEnabled: formState.scheduleEnabled,
        startDate: formState.scheduleEnabled && formState.startDate ? `${formState.startDate}T00:00:00` : null,
        endDate: formState.scheduleEnabled && formState.endDate ? `${formState.endDate}T23:59:59` : null,
      };

      if (editingBanner) {
        await AdminHeroBannerService.update(editingBanner.bannerUuid, payload);
        showToast('success', payload.title ? `Updated "${payload.title}".` : 'Hero banner updated.');
      } else {
        await AdminHeroBannerService.create(payload);
        showToast('success', payload.title ? `Created "${payload.title}".` : 'Hero banner created.');
      }
      setEditorOpen(false);
      await loadBanners();
    } catch (err: any) {
      showToast('error', err?.data?.message || err?.message || 'Failed to save hero banner.');
    } finally {
      setSavingEditor(false);
    }
  };

  const handleToggle = async (b: HeroBannerDto) => {
    setBusyId(b.bannerUuid);
    try {
      await AdminHeroBannerService.toggleActive(b.bannerUuid);
      showToast('success', b.isActive ? `Paused "${b.title}".` : `"${b.title}" is now live!`);
      await loadBanners();
    } catch (err: any) {
      showToast('error', err?.data?.message || err?.message || 'Failed to update status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= banners.length) return;
    const reordered = [...banners];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    setBanners(reordered);
    try {
      await AdminHeroBannerService.reorder(reordered.map((b) => b.bannerUuid));
    } catch {
      showToast('error', 'Failed to save new banner order.');
      await loadBanners();
    }
  };

  const handleDelete = async (b: HeroBannerDto) => {
    if (!window.confirm(`Delete hero banner "${b.title}"?`)) return;
    setBusyId(b.bannerUuid);
    try {
      await AdminHeroBannerService.delete(b.bannerUuid);
      showToast('success', `Deleted "${b.title}".`);
      await loadBanners();
    } catch (err: any) {
      showToast('error', err?.data?.message || err?.message || 'Failed to delete banner.');
    } finally {
      setBusyId(null);
    }
  };

  const getCategoryMeta = (cat: HeroBannerCategory) =>
    HERO_BANNER_CATEGORY_OPTIONS.find((c) => c.value === cat) || HERO_BANNER_CATEGORY_OPTIONS[0];

  return (
    <div className="space-y-5 pb-24">
      {/* ── Top Bar ────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-2xl font-black tracking-tight text-foreground truncate">
              Hero Banners
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 shrink-0">
              {banners.length}
            </span>
          </div>
          <p className="text-[11px] sm:text-xs text-foreground/60 truncate">
            Ads, announcements &amp; promos rotating in Marketplace &amp; User Home Hero
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadBanners}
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
            <span>New Banner</span>
          </button>
        </div>
      </div>

      {/* Toast */}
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

      {/* ── Live Metrics Strip ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          { label: 'Live Now', value: stats.live, icon: Play, tone: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Scheduled', value: stats.scheduled, icon: CalendarRange, tone: 'text-primary' },
          { label: 'Total Views', value: stats.totalImpressions.toLocaleString(), icon: Eye, tone: 'text-sky-600 dark:text-sky-400' },
          { label: 'Total Clicks', value: stats.totalClicks.toLocaleString(), icon: MousePointerClick, tone: 'text-amber-600 dark:text-amber-400' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="p-3.5 rounded-2xl bg-card border border-border flex items-center justify-between gap-2 shadow-2xs"
            >
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-foreground/55 truncate">
                  {kpi.label}
                </p>
                <p className="text-lg font-black text-foreground mt-0.5">{kpi.value}</p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-surface border border-border/80 flex items-center justify-center shrink-0">
                <Icon className={`w-4 h-4 ${kpi.tone}`} />
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Dynamic Hero Section Controls (Video, 3D Sports & Athlon Card) ── */}
      <div className="p-4 rounded-[24px] bg-card border border-border shadow-2xs space-y-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-primary shrink-0" />
          <div>
            <h2 className="text-xs sm:text-sm font-black text-foreground">Hero Section Controls</h2>
            <p className="text-[10.5px] text-foreground/55">
              Enable, disable, and set display duration for each built-in hero section
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            {
              key: 'showIntroVideo' as const,
              timeKey: 'introVideoSeconds' as const,
              label: 'Intro Video',
              desc: 'Opening theme video stream',
              icon: Video,
              enabled: heroSettings.showIntroVideo,
              seconds: heroSettings.introVideoSeconds ?? 0,
              presets: [
                { val: 0, label: 'Full' },
                { val: 3, label: '3s' },
                { val: 5, label: '5s' },
                { val: 8, label: '8s' },
                { val: 10, label: '10s' },
              ],
            },
            {
              key: 'show3DSportsAnimation' as const,
              timeKey: 'sports3DSeconds' as const,
              label: '3D Sports Animation',
              desc: 'Rotating 3D courts & arenas',
              icon: Sparkles,
              enabled: heroSettings.show3DSportsAnimation,
              seconds: heroSettings.sports3DSeconds ?? 12,
              presets: [
                { val: 6, label: '6s' },
                { val: 8, label: '8s' },
                { val: 10, label: '10s' },
                { val: 12, label: '12s' },
                { val: 15, label: '15s' },
              ],
            },
            {
              key: 'showAthlonCard' as const,
              timeKey: 'athlonCardSeconds' as const,
              label: 'Athlon Hero Card',
              desc: 'Workspace & market intro card',
              icon: LayoutGrid,
              enabled: heroSettings.showAthlonCard,
              seconds: heroSettings.athlonCardSeconds ?? 7,
              presets: [
                { val: 5, label: '5s' },
                { val: 7, label: '7s' },
                { val: 10, label: '10s' },
                { val: 15, label: '15s' },
              ],
            },
          ].map((ctrl) => {
            const Icon = ctrl.icon;
            return (
              <div
                key={ctrl.key}
                className={`p-3 rounded-2xl border transition flex flex-col justify-between gap-2.5 ${
                  ctrl.enabled
                    ? 'bg-primary/10 border-primary/45 text-foreground'
                    : 'bg-surface/65 border-border text-foreground/60'
                }`}
              >
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={() => handleUpdateHeroSettings({ [ctrl.key]: !ctrl.enabled })}
                  className="w-full text-left flex items-center justify-between gap-2.5 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                        ctrl.enabled
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-card text-foreground/45 border-border'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold truncate">{ctrl.label}</p>
                      <p className="text-[10px] text-foreground/55 truncate">{ctrl.desc}</p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider shrink-0 ${
                      ctrl.enabled
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                        : 'bg-card text-foreground/50 border border-border'
                    }`}
                  >
                    {ctrl.enabled ? 'ON' : 'OFF'}
                  </span>
                </button>

                {ctrl.enabled && (
                  <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-1.5 flex-wrap">
                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-foreground/60 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-primary" />
                      <span>Time</span>
                    </span>
                    <div className="flex items-center gap-1 flex-wrap">
                      {ctrl.presets.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          disabled={savingSettings}
                          onClick={() => handleUpdateHeroSettings({ [ctrl.timeKey]: p.val })}
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                            ctrl.seconds === p.val
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-card text-foreground/75 border-border hover:border-primary/50'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Filter Pills ───────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'ALL', label: `All (${banners.length})` },
            { id: 'LIVE', label: `Live (${stats.live})` },
            { id: 'SCHEDULED', label: `Scheduled (${stats.scheduled})` },
            {
              id: 'PAUSED',
              label: `Paused (${banners.filter((b) => b.effectiveStatus === 'PAUSED' || b.effectiveStatus === 'EXPIRED').length})`,
            },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setStatusFilter(pill.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition whitespace-nowrap cursor-pointer ${
              statusFilter === pill.id
                ? 'bg-primary text-primary-foreground border-primary shadow-2xs'
                : 'bg-card text-foreground/70 border-border hover:text-foreground'
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {/* ── Banner Cards Grid ──────────────────────────────────────────────── */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-64 rounded-3xl bg-card border border-border animate-pulse" />
          ))}
        </div>
      ) : filteredBanners.length === 0 ? (
        <div className="p-10 rounded-3xl bg-card border border-dashed border-border text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto">
            <Megaphone className="w-6 h-6 text-primary" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-black text-foreground">No hero banners yet</h3>
            <p className="text-xs text-foreground/60 max-w-sm mx-auto">
              Upload an advertisement, important notice, or promotional banner to rotate automatically in the Home &amp; Marketplace Hero section.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create First Banner</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBanners.map((b) => {
            const catMeta = getCategoryMeta(b.category);
            const isLive = b.effectiveStatus === 'LIVE';
            const isBusy = busyId === b.bannerUuid;
            const globalIndex = banners.findIndex((x) => x.bannerUuid === b.bannerUuid);

            return (
              <div
                key={b.bannerUuid}
                className="rounded-[24px] bg-card border border-border overflow-hidden shadow-xs flex flex-col justify-between transition hover:border-primary/40"
              >
                {/* Full-Bleed 16:7 Banner Preview */}
                <div className="relative w-full h-40 sm:h-44 bg-surface overflow-hidden border-b border-border/70">
                  <img
                    src={b.imageUrl}
                    alt={b.title}
                    className="w-full h-full object-cover"
                  />
                  {/* Top-Left Category Pill */}
                  <span
                    className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold text-white shadow-sm backdrop-blur-xs"
                    style={{ backgroundColor: catMeta.accent }}
                  >
                    {b.badgeLabel || catMeta.label}
                  </span>

                  {/* Top-Right Status Pill */}
                  <span
                    className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold backdrop-blur-sm border ${
                      isLive
                        ? 'bg-emerald-600/90 text-white border-emerald-400/50'
                        : b.effectiveStatus === 'SCHEDULED'
                          ? 'bg-sky-600/90 text-white border-sky-400/50'
                          : 'bg-black/70 text-white/90 border-white/15'
                    }`}
                  >
                    {b.effectiveStatus}
                  </span>

                  {/* Bottom-Right Order Pill */}
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-black/65 text-white text-[10px] font-mono font-bold backdrop-blur-xs">
                    #{globalIndex + 1} · {b.displaySeconds}s
                  </span>
                </div>

                {/* Card Details */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-black text-foreground truncate">
                          {b.title || `${catMeta.label} Banner`}
                        </h3>
                        {b.subtitle && (
                          <p className="text-[11px] text-foreground/60 line-clamp-1 mt-0.5">{b.subtitle}</p>
                        )}
                      </div>
                      {statusFilter === 'ALL' && banners.length > 1 && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={globalIndex <= 0}
                            onClick={() => handleMove(globalIndex, -1)}
                            className="w-7 h-7 rounded-lg bg-surface border border-border flex items-center justify-center text-foreground/70 hover:text-foreground disabled:opacity-30 cursor-pointer"
                            title="Move Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={globalIndex >= banners.length - 1}
                            onClick={() => handleMove(globalIndex, 1)}
                            className="w-7 h-7 rounded-lg bg-surface border border-border flex items-center justify-center text-foreground/70 hover:text-foreground disabled:opacity-30 cursor-pointer"
                            title="Move Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {b.showOnMarketplace && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface border border-border/80 text-[10px] font-semibold text-foreground/75">
                            <Globe className="w-2.5 h-2.5 text-primary" />
                            Market
                          </span>
                        )}
                        {b.showOnUserHome && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface border border-border/80 text-[10px] font-semibold text-foreground/75">
                            <Home className="w-2.5 h-2.5 text-primary" />
                            Home
                          </span>
                        )}
                        {b.ctaUrl && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface border border-border/80 text-[10px] font-semibold text-foreground/65 max-w-[130px] truncate">
                            <ExternalLink className="w-2.5 h-2.5 text-primary shrink-0" />
                            <span className="truncate">{b.ctaUrl}</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 text-[10.5px] font-bold text-foreground/60">
                        <span className="inline-flex items-center gap-1" title="Impressions">
                          <Eye className="w-3 h-3 text-sky-500" />
                          {b.impressionsCount || 0}
                        </span>
                        <span className="inline-flex items-center gap-1" title="Clicks">
                          <MousePointerClick className="w-3 h-3 text-amber-500" />
                          {b.clicksCount || 0}
                        </span>
                      </div>
                    </div>

                    {b.scheduleEnabled && b.startDate && b.endDate && (
                      <div className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-primary">
                        <Clock className="w-3 h-3" />
                        <span>Window: {formatDateRange(b.startDate, b.endDate)}</span>
                      </div>
                    )}
                  </div>

                  {/* Action Bar */}
                  <div className="pt-3 border-t border-border/60 flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggle(b)}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60 ${
                        b.isActive
                          ? 'bg-surface hover:bg-surface-hover border border-border text-foreground'
                          : 'bg-primary hover:opacity-90 text-primary-foreground'
                      }`}
                    >
                      {b.isActive ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Activate</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(b)}
                      className="w-8 h-8 rounded-xl bg-surface hover:bg-surface-hover border border-border text-foreground/75 flex items-center justify-center transition cursor-pointer"
                      title="Edit Banner"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(b)}
                      className="w-8 h-8 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-600 dark:text-rose-400 flex items-center justify-center transition cursor-pointer disabled:opacity-50"
                      title="Delete Banner"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── 3-Tab Studio Create / Edit Modal ───────────────────────────────── */}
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
            {/* Header */}
            <div className="px-5 pt-4 pb-3.5 border-b border-border/70 shrink-0 bg-card">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/25 flex items-center justify-center shrink-0">
                    <Megaphone className="w-5 h-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                      {editingBanner ? 'Edit Hero Banner' : 'New Hero Banner'}
                    </p>
                    <h3 className="text-sm sm:text-base font-black truncate text-foreground">
                      {formState.title.trim() || (editingBanner ? editingBanner.title : 'Upload Ad or Notice')}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="w-8 h-8 rounded-full bg-surface border border-border flex items-center justify-center text-foreground/60 hover:text-foreground transition cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 3-Tab Switcher */}
              <div className="grid grid-cols-3 gap-1 p-1 mt-3.5 rounded-2xl bg-surface/90 border border-border/80">
                {(
                  [
                    { id: 'DETAILS', label: 'Details', icon: ImageIcon },
                    { id: 'PLACEMENT', label: 'Placement', icon: SlidersHorizontal },
                    { id: 'SCHEDULE', label: 'Schedule', icon: CalendarRange },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = editorTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setEditorTab(tab.id)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                        active
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-foreground/65 hover:text-foreground'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1">
              {editorTab === 'DETAILS' && (
                <>
                  {/* Banner Image Uploader */}
                  <div className="p-3.5 rounded-2xl bg-surface/65 border border-border/80 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground/70">
                        Banner Image *
                      </label>
                      <span className="text-[10px] font-medium text-foreground/50">1200×500 recommended</span>
                    </div>

                    {formState.imageUrl ? (
                      <div className="space-y-2">
                        <div className="relative w-full h-36 rounded-2xl overflow-hidden border border-border bg-card">
                          <img
                            src={formState.imageUrl}
                            alt="Hero banner preview"
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => setFormState((s) => ({ ...s, imageUrl: '' }))}
                            className="absolute top-2 right-2 px-2.5 py-1 rounded-xl bg-black/75 hover:bg-rose-600 text-white text-[10px] font-bold transition cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                        <label className="w-full py-2 px-3 rounded-xl bg-card border border-border hover:border-primary text-xs font-bold text-foreground flex items-center justify-center gap-1.5 cursor-pointer transition">
                          <Upload className="w-3.5 h-3.5 text-primary" />
                          <span>{uploadingImage ? 'Uploading...' : 'Replace Banner Image'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploadingImage}
                            onChange={handleUploadImage}
                            className="hidden"
                          />
                        </label>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center gap-2 py-7 px-4 rounded-2xl border-2 border-dashed border-border hover:border-primary/60 bg-card/70 cursor-pointer transition text-center">
                        <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                          <Upload className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="text-xs font-extrabold text-foreground">
                            {uploadingImage ? 'Uploading image...' : 'Upload Advertisement / Notice Banner'}
                          </p>
                          <p className="text-[10.5px] text-foreground/55 mt-0.5">
                            PNG, JPG or WebP · Max 5 MB
                          </p>
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingImage}
                          onChange={handleUploadImage}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  {/* Title, Category & Optional Badge */}
                  <div className="p-3.5 rounded-2xl bg-surface/65 border border-border/80 space-y-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/60 block">
                        Banner Title (Optional)
                      </label>
                      <input
                        type="text"
                        value={formState.title}
                        onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                        placeholder="e.g. Summer Badminton Championship 2027"
                        className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-semibold text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 items-end">
                      <div className="space-y-1">
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/60 block whitespace-nowrap">
                          Category
                        </label>
                        <select
                          value={formState.category}
                          onChange={(e) =>
                            setFormState((s) => ({
                              ...s,
                              category: e.target.value as HeroBannerCategory,
                            }))
                          }
                          className="w-full h-9 px-3 rounded-xl bg-card border border-border text-xs font-bold text-foreground focus:outline-none focus:border-primary"
                        >
                          {HERO_BANNER_CATEGORY_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value} className="bg-card text-foreground">
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/60 block whitespace-nowrap">
                          Badge
                        </label>
                        <input
                          type="text"
                          value={formState.badgeLabel}
                          onChange={(e) => setFormState((s) => ({ ...s, badgeLabel: e.target.value }))}
                          placeholder="e.g. Sponsored"
                          className="w-full h-9 px-3 rounded-xl bg-card border border-border text-xs font-semibold text-foreground focus:outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/60 block">
                        Tap Link URL (Optional)
                      </label>
                      <input
                        type="text"
                        value={formState.ctaUrl}
                        onChange={(e) => setFormState((s) => ({ ...s, ctaUrl: e.target.value }))}
                        placeholder="e.g. /tournaments or https://sponsor.com"
                        className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-semibold text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>

                    {formState.ctaUrl.trim() && (
                      <label className="flex items-center gap-2 text-xs font-semibold text-foreground/80 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formState.openInNewTab}
                          onChange={(e) =>
                            setFormState((s) => ({ ...s, openInNewTab: e.target.checked }))
                          }
                          className="accent-primary"
                        />
                        <span>Open external link in a new tab</span>
                      </label>
                    )}
                  </div>
                </>
              )}

              {editorTab === 'PLACEMENT' && (
                <>
                  {/* Target Pages */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/60 block px-0.5">
                      Display On Hero Section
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

                  {/* Slide Duration */}
                  <div className="p-3.5 rounded-2xl bg-surface/65 border border-border/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground/75 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-primary" />
                        <span>Slide Display Duration</span>
                      </label>
                      <div className="flex items-center gap-1">
                        {['5', '6', '8', '10'].map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => setFormState((s) => ({ ...s, displaySeconds: sec }))}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                              formState.displaySeconds === sec
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'bg-card text-foreground/70 border-border'
                            }`}
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>
                    </div>

                    <input
                      type="number"
                      min={3}
                      max={30}
                      value={formState.displaySeconds}
                      onChange={(e) => setFormState((s) => ({ ...s, displaySeconds: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl bg-card border border-border text-xs font-bold text-foreground focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Target Audience */}
                  <div className="p-3.5 rounded-2xl bg-surface/65 border border-border/80 space-y-2">
                    <label className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground/75 block">
                      Target Audience
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-card border border-border">
                      {(['ALL', 'PLAYERS', 'ORGANIZATIONS'] as HeroBannerAudience[]).map((aud) => (
                        <button
                          key={aud}
                          type="button"
                          onClick={() => setFormState((s) => ({ ...s, targetAudience: aud }))}
                          className={`py-1.5 rounded-lg text-[10px] font-extrabold transition cursor-pointer ${
                            formState.targetAudience === aud
                              ? 'bg-primary text-primary-foreground'
                              : 'text-foreground/60 hover:text-foreground'
                          }`}
                        >
                          {aud}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {editorTab === 'SCHEDULE' && (
                <>
                  <div className="p-3.5 rounded-2xl bg-surface/65 border border-border/80 space-y-3">
                    <label className="flex items-center justify-between cursor-pointer">
                      <div>
                        <span className="text-xs font-extrabold text-foreground block">Active / Enabled</span>
                        <span className="text-[10.5px] text-foreground/55">
                          Turn off to pause this banner immediately
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={formState.isActive}
                        onChange={(e) => setFormState((s) => ({ ...s, isActive: e.target.checked }))}
                        className="w-4 h-4 accent-primary"
                      />
                    </label>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-surface/65 border border-border/80 space-y-3">
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-foreground/75 flex items-center gap-1.5">
                        <CalendarRange className="w-3.5 h-3.5 text-primary" />
                        <span>Schedule Date Window</span>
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

                    {formState.scheduleEnabled ? (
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
                    ) : (
                      <p className="text-[11px] text-foreground/55 font-medium">
                        Runs immediately whenever Active. Enable date window for timed campaigns or ads.
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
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
                disabled={savingEditor || uploadingImage}
                className="px-5 py-2 rounded-xl bg-primary hover:opacity-90 text-primary-foreground text-xs font-bold transition cursor-pointer disabled:opacity-60 shadow-xs"
              >
                {savingEditor ? 'Saving...' : editingBanner ? 'Save Banner' : 'Publish Banner'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
