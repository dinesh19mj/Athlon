'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Building2, MapPin, Plus, Phone, Mail, Clock, Users,
  Layers, Search, CheckCircle2, AlertCircle, Edit2, Trash2,
  X, Loader2, ArrowRight, ChevronDown, ChevronUp, Shield,
  Check,
} from 'lucide-react';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { AcademyService, AcademyCentre } from '@/lib/api/academy';
import {
  LocationService,
  FALLBACK_INDIAN_STATES,
  FALLBACK_STATE_DISTRICTS,
} from '@/lib/api/location';
import { usePermissions } from '@/hooks/use-permissions';
import { Athlon3DFAB } from '@/components/common/Athlon3DFAB';
import { useOrgEntitlementsStore } from '@/store/useOrgEntitlementsStore';

import { useOrgSports, getSportEmoji } from '@/lib/hooks/useOrgSports';

/* ─── Sport emoji helper ─── */
function sportEmoji(s: string) {
  return getSportEmoji(s);
}

/* ─── Tiny input ─── */
function Field({
  label, value, onChange, placeholder, type = 'text', required = false, colSpan = false,
}: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; type?: string; required?: boolean; colSpan?: boolean;
}) {
  return (
    <div className={colSpan ? 'col-span-2' : ''}>
      <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      <input
        type={type}
        required={required}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition"
      />
    </div>
  );
}

export default function AcademyCentresPage() {
  const params = useParams();
  const orgId = (params?.orgId as string) || '';
  const { getActiveOrganization } = useWorkspaceStore();
  const org = getActiveOrganization();
  const { sports: orgSports, sportOptions: orgSportOptions } = useOrgSports(orgId);
  const { canManageModule } = usePermissions(orgId);
  const canManage = canManageModule('centres');

  const [centres, setCentres] = useState<AcademyCentre[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingCentre, setEditingCentre] = useState<AcademyCentre | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Location lists
  const [statesList, setStatesList] = useState<string[]>(FALLBACK_INDIAN_STATES);
  const [districtsList, setDistrictsList] = useState<string[]>(FALLBACK_STATE_DISTRICTS['Karnataka'] || []);
  const [loadingDistricts, setLoadingDistricts] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Bangalore');
  const [stateVal, setStateVal] = useState('Karnataka');
  const [districtVal, setDistrictVal] = useState('Bengaluru Urban');
  const [postalCode, setPostalCode] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [operatingHours, setOperatingHours] = useState('06:00 AM - 10:00 PM');
  const [selectedSports, setSelectedSports] = useState<string[]>([]);
  const [managerName, setManagerName] = useState('');
  const [managerPhone, setManagerPhone] = useState('');

  // Fetch states on mount
  useEffect(() => {
    const fetchStates = async () => {
      try {
        const res = await LocationService.getAllStates();
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          const names = Array.from(new Set(res.data.map((s) => s.name))).sort();
          setStatesList(names);
        } else {
          setStatesList(FALLBACK_INDIAN_STATES);
        }
      } catch {
        setStatesList(FALLBACK_INDIAN_STATES);
      }
    };
    fetchStates();
  }, []);

  // Fetch districts when state changes
  useEffect(() => {
    if (!stateVal) {
      setDistrictsList([]);
      return;
    }

    const fetchDistricts = async () => {
      setLoadingDistricts(true);
      try {
        const res = await LocationService.getDistrictsByStateName(stateVal);
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          const names = Array.from(new Set(res.data.map((d) => d.name))).sort();
          setDistrictsList(names);
        } else if (FALLBACK_STATE_DISTRICTS[stateVal]) {
          setDistrictsList(FALLBACK_STATE_DISTRICTS[stateVal]);
        } else {
          setDistrictsList([]);
        }
      } catch {
        if (FALLBACK_STATE_DISTRICTS[stateVal]) {
          setDistrictsList(FALLBACK_STATE_DISTRICTS[stateVal]);
        } else {
          setDistrictsList([]);
        }
      } finally {
        setLoadingDistricts(false);
      }
    };

    fetchDistricts();
  }, [stateVal]);

  const loadCentres = async () => {
    if (!orgId) return;
    setLoading(true);
    try {
      const data = await AcademyService.getCentres(orgId);
      setCentres(data || []);
    } catch { /* silent */ } finally { setLoading(false); }
  };

  useEffect(() => { loadCentres(); }, [orgId]);

  const isClub = org?.type === 'CLUB';

  const toggleSport = (sportName: string) => {
    if (isClub) {
      setSelectedSports([sportName]);
      return;
    }
    setSelectedSports((prev) =>
      prev.includes(sportName)
        ? prev.filter((s) => s !== sportName)
        : [...prev, sportName]
    );
  };

  const resetForm = () => {
    setEditingCentre(null);
    setName('');
    setCode('');
    setAddress('');
    setCity('Bangalore');
    setStateVal('Karnataka');
    setDistrictVal('Bengaluru Urban');
    setPostalCode('');
    setContactPhone('');
    setContactEmail('');
    setOperatingHours('06:00 AM - 10:00 PM');
    setSelectedSports(orgSports.length > 0 ? orgSports : ['Badminton']);
    setManagerName('');
    setManagerPhone('');
  };

  const openCreate = () => {
    const entStore = useOrgEntitlementsStore.getState();
    if (org?.type === 'ACADEMY') {
      if (entStore.isExpired(orgId, 'ACADEMY')) {
        entStore.openTrialExpiredPaywall(orgId, 'ACADEMY');
        return;
      }
      if (!entStore.canAddCentre(orgId, centres.length)) {
        if (centres.length >= 1 && !entStore.hasFeature(orgId, 'ACADEMY', 'ACADEMY_MULTI_CENTRE') && (entStore.academyByOrg[orgId]?.maxCentres ?? 1) <= 1) {
          entStore.openFeaturePaywall(
            orgId,
            'ACADEMY',
            'ACADEMY_MULTI_CENTRE',
            'Multi-Campus Branch Management',
            'Adding multiple campuses requires Professional Academy or a +1 Campus booster pack.'
          );
          return;
        }
        entStore.openQuotaPaywall(
          orgId,
          'ACADEMY',
          'MAX_CENTRES',
          'Campus Branch Limit Reached',
          entStore.academyByOrg[orgId]?.currentCentres ?? centres.length,
          entStore.academyByOrg[orgId]?.maxCentres ?? 1
        );
        return;
      }
    }
    resetForm();
    setShowModal(true);
  };
  const openEdit = (c: AcademyCentre) => {
    setEditingCentre(c);
    setName(c.name || '');
    setCode(c.code || '');
    setAddress(c.address || '');
    setCity(c.city || '');
    setStateVal(c.state || 'Karnataka');
    setDistrictVal(c.district || '');
    setPostalCode(c.postalCode || '');
    setContactPhone(c.contactPhone || '');
    setContactEmail(c.contactEmail || '');
    setOperatingHours(c.operatingHours || '');
    
    // Parse selected sports from comma-separated string
    const existingSports = (c.sportsAvailable || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setSelectedSports(existingSports.length > 0 ? existingSports : ['Badminton']);

    setManagerName(c.managerName || '');
    setManagerPhone(c.managerPhone || '');
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (selectedSports.length === 0) {
      setErrorMsg('Please select at least one sport.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    const sportsString = selectedSports.join(', ');

    try {
      if (editingCentre) {
        await AcademyService.updateCentre(editingCentre.centreUuid, {
          name,
          code,
          address,
          city,
          state: stateVal,
          district: districtVal,
          postalCode,
          contactPhone,
          contactEmail,
          operatingHours,
          sportsAvailable: sportsString,
          managerName,
          managerPhone,
        });
        setSuccessMsg(`"${name}" updated`);
      } else {
        await AcademyService.createCentre({
          organizationUuid: orgId,
          name,
          code,
          address,
          city,
          state: stateVal,
          district: districtVal,
          postalCode,
          contactPhone,
          contactEmail,
          operatingHours,
          sportsAvailable: sportsString,
          managerName,
          managerPhone,
          status: 'ACTIVE',
        });
        setSuccessMsg(`"${name}" added`);
      }
      setShowModal(false);
      await loadCentres();
      if (org?.type === 'ACADEMY') {
        useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgId, 'ACADEMY');
      }
      setTimeout(() => setSuccessMsg(''), 3500);
    } catch (err: any) {
      setErrorMsg(err?.data?.message || err.message || 'Failed to save. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (centreUuid: string, centreName: string) => {
    if (!confirm(`Remove "${centreName}"?`)) return;
    try {
      await AcademyService.deleteCentre(centreUuid);
      setCentres(prev => prev.filter(c => c.centreUuid !== centreUuid));
      if (org?.type === 'ACADEMY') {
        useOrgEntitlementsStore.getState().refreshOrgEntitlements(orgId, 'ACADEMY');
      }
      setSuccessMsg(`"${centreName}" removed`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch { alert('Could not delete centre.'); }
  };

  const filtered = centres.filter(c => {
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      (c.city && c.city.toLowerCase().includes(q)) ||
      (c.district && c.district.toLowerCase().includes(q)) ||
      (c.state && c.state.toLowerCase().includes(q)) ||
      (c.sportsAvailable && c.sportsAvailable.toLowerCase().includes(q)) ||
      (c.code && c.code.toLowerCase().includes(q))
    );
  });

  return (
    <>
    <div className="block md:hidden min-h-screen bg-background px-4 pt-3 pb-28 sm:p-6 md:p-8 max-w-5xl mx-auto space-y-4">

      {/* ── TOAST NOTIFICATIONS ── */}
      {(successMsg || errorMsg) && (
        <div className="space-y-2">
          {successMsg && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-xs font-semibold animate-in fade-in slide-in-from-top-2">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              {successMsg}
            </div>
          )}
          {errorMsg && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-red-500/12 border border-red-500/25 text-red-600 dark:text-red-400 text-xs font-semibold animate-in fade-in">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errorMsg}
            </div>
          )}
        </div>
      )}

      {/* ── UNIFIED HERO HEADER & TELEMETRY CARD ── */}
      <div
        className="rounded-[22px] border shadow-xs overflow-hidden"
        style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
      >
        <div className="px-4 pt-3.5 pb-3 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-black text-foreground tracking-tight leading-tight whitespace-nowrap">
                Campuses
              </h1>
              <p className="text-[11px] font-semibold text-muted-foreground truncate mt-0.5">
                {org?.name || 'Academy'} • {centres.length} centre{centres.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          <Link
            href={`/org/${orgId}/facilities`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-border/80 hover:border-primary/40 text-[11px] font-bold text-foreground/80 hover:text-foreground transition-all active:scale-95 shrink-0"
          >
            <Layers className="w-3.5 h-3.5 text-primary" />
            <span>Courts</span>
          </Link>
        </div>

        {/* 2-Column Live Telemetry Strip */}
        <div className="grid grid-cols-2 divide-x divide-border/60 border-t border-border/70 bg-surface/55 py-2.5 text-center">
          <div className="px-2">
            <div className="text-sm font-mono font-black text-primary leading-tight">
              {centres.length}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Total Campuses
            </div>
          </div>
          <div className="px-2">
            <div className="text-sm font-mono font-black text-emerald-600 dark:text-emerald-400 leading-tight">
              {centres.filter(c => (c.status || 'ACTIVE') === 'ACTIVE').length}
            </div>
            <div className="text-[9.5px] uppercase tracking-wider font-bold text-muted-foreground mt-0.5">
              Active Centres
            </div>
          </div>
        </div>
      </div>

      {/* ── SEARCH BAR ── */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Search campus, city, district, sport..."
          className="w-full pl-10 pr-9 py-2.5 rounded-2xl text-xs sm:text-sm font-medium text-foreground placeholder:text-muted-foreground/70 bg-card border border-border/80 focus:outline-none focus:border-primary transition-all shadow-2xs"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ── CONTENT ── */}
      <div className="space-y-3">
        {/* Count hint */}
        {!loading && filtered.length > 0 && (
          <p className="text-[11px] text-muted-foreground font-semibold px-1">
            Showing {filtered.length} of {centres.length}
          </p>
        )}

        {loading ? (
          <div
            className="flex flex-col items-center justify-center py-16 gap-3 rounded-[22px] border"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            </div>
            <p className="text-xs text-muted-foreground font-semibold">Loading campuses…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-12 px-6 text-center space-y-4 rounded-[22px] border shadow-xs"
            style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
          >
            <div className="w-14 h-14 rounded-2xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary">
              <Building2 className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-black text-foreground tracking-tight">
                {searchQuery ? 'No matching campuses' : 'No campuses added yet'}
              </p>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
                {searchQuery
                  ? 'Try adjusting your search query.'
                  : 'Add your first training campus to organize courts, coaches, and coaching batches.'}
              </p>
            </div>
            {!searchQuery && canManage && (
              <button
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary text-primary-foreground text-xs font-black rounded-xl shadow-sm shadow-primary/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
                <span>Add Campus</span>
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((centre) => {
              const isExpanded = expandedId === centre.centreUuid;
              const sports = (centre.sportsAvailable || 'Badminton').split(',').map(s => s.trim());

              // Build location subtitle
              const locationParts = [
                centre.address,
                centre.city,
                centre.district,
                centre.state,
              ].filter(Boolean);
              const locationDisplay = locationParts.length > 0 ? locationParts.join(', ') : 'Location not set';

              return (
                <div
                  key={centre.centreUuid}
                  className="rounded-[20px] border overflow-hidden transition-all shadow-2xs"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  {/* ── Card Header (always visible) ── */}
                  <button
                    className="w-full text-left p-3.5 sm:p-4 flex items-start justify-between gap-3 hover:bg-surface/40 transition cursor-pointer"
                    onClick={() => setExpandedId(isExpanded ? null : centre.centreUuid)}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-black text-foreground truncate leading-tight">
                            {centre.name}
                          </span>
                          {centre.code && (
                            <span className="px-1.5 py-0.5 rounded-md bg-surface border border-border/80 text-[9px] font-mono font-bold text-muted-foreground shrink-0">
                              {centre.code}
                            </span>
                          )}
                          {centre.district && (
                            <span className="px-1.5 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-[9px] font-bold text-primary shrink-0">
                              {centre.district}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 mt-1">
                          <MapPin className="w-3 h-3 text-primary shrink-0" />
                          <span className="text-[11px] text-muted-foreground truncate">
                            {locationDisplay}
                          </span>
                        </div>

                        {/* Sport chips preview */}
                        <div className="flex gap-1 mt-2 flex-wrap">
                          {sports.slice(0, 3).map((s, i) => (
                            <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-bold">
                              {sportEmoji(s)} {s}
                            </span>
                          ))}
                          {sports.length > 3 && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-surface text-muted-foreground border border-border/80 font-bold">
                              +{sports.length - 3}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-muted-foreground mt-1">
                      {isExpanded
                        ? <ChevronUp className="w-4 h-4" />
                        : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </button>

                  {/* ── Stats strip (always visible) ── */}
                  <div
                    className="grid grid-cols-4 divide-x divide-white/5 border-t text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    {[
                      { label: 'Courts', value: centre.facilitiesCount ?? 0, color: 'text-cyan-400' },
                      { label: 'Batches', value: centre.activeBatchesCount ?? 0, color: 'text-indigo-400' },
                      { label: 'Students', value: centre.activeStudentsCount ?? 0, color: 'text-primary' },
                      { label: 'Coaches', value: centre.activeCoachesCount ?? 0, color: 'text-purple-400' },
                    ].map(({ label, value, color }) => (
                      <div key={label} className="py-2.5 px-1">
                        <div className={`text-sm font-extrabold ${color} font-mono`}>{value}</div>
                        <div className="text-[9px] text-foreground/40 font-bold uppercase tracking-wide">{label}</div>
                      </div>
                    ))}
                  </div>

                  {/* ── Expanded detail ── */}
                  {isExpanded && (
                    <div className="border-t" style={{ borderColor: 'var(--athlon-border)' }}>
                      {/* Operating & contact */}
                      <div className="px-4 py-3 space-y-2">
                        {/* District & Location Pill */}
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-foreground/45 flex items-center gap-1.5">
                            <MapPin className="w-3 h-3 text-cyan-400" />
                            <span>District: <strong className="text-foreground font-semibold">{centre.district || 'Not Specified'}</strong></span>
                          </span>
                          {centre.state && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-foreground/60">
                              {centre.state}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-[11px]">
                          <span className="flex items-center gap-1.5 text-foreground/50">
                            <Clock className="w-3 h-3 text-primary" />
                            {centre.operatingHours || '06:00 AM – 10:00 PM'}
                          </span>
                          {centre.contactPhone && (
                            <a
                              href={`tel:${centre.contactPhone}`}
                              className="flex items-center gap-1 text-primary font-semibold active:opacity-70"
                            >
                              <Phone className="w-3 h-3" />
                              {centre.contactPhone}
                            </a>
                          )}
                        </div>

                        {centre.contactEmail && (
                          <div className="flex items-center gap-1.5 text-[11px] text-foreground/45">
                            <Mail className="w-3 h-3 text-primary" />
                            {centre.contactEmail}
                          </div>
                        )}

                        {centre.managerName && (
                          <div
                            className="flex items-center justify-between rounded-xl px-3 py-2.5 text-[11px]"
                            style={{ backgroundColor: 'var(--athlon-surface)', border: '1px solid var(--athlon-border)' }}
                          >
                            <span className="flex items-center gap-1.5 text-foreground/50">
                              <Shield className="w-3 h-3 text-primary" />
                              Manager
                            </span>
                            <div className="text-right">
                              <div className="font-semibold text-foreground text-[11px]">{centre.managerName}</div>
                              {centre.managerPhone && (
                                <div className="text-[10px] text-foreground/40 font-mono">{centre.managerPhone}</div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Action row */}
                      <div
                        className="flex items-center justify-between px-4 py-3 border-t"
                        style={{ borderColor: 'var(--athlon-border)' }}
                      >
                        <Link
                          href={`/org/${orgId}/facilities?centreUuid=${centre.centreUuid}`}
                          className="flex items-center gap-1.5 text-[11px] font-bold text-primary active:opacity-70"
                        >
                          <Layers className="w-3.5 h-3.5" />
                          View Courts
                          <ArrowRight className="w-3 h-3" />
                        </Link>

                        {canManage && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => openEdit(centre)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold text-foreground/60 hover:text-foreground border border-transparent hover:border-white/10 transition active:scale-95"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(centre.centreUuid, centre.name)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold text-red-400/70 hover:text-red-400 border border-transparent hover:border-red-500/20 transition active:scale-95"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Remove
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── FLOATING ACTION BUTTON ── */}
      {canManage && (
        <Athlon3DFAB
          onClick={openCreate}
          label="Add Campus"
          title="Add Campus"
          ariaLabel="Add Campus"
        />
      )}
    </div>

    {/* ── DESKTOP VIEW ── */}
    <div className="hidden md:block max-w-7xl mx-auto px-6 lg:px-8 py-6 space-y-6">
      {(successMsg || errorMsg) && (
        <div className="space-y-2">
          {successMsg && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {successMsg}
            </div>
          )}
          {errorMsg && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-500/12 border border-red-500/25 text-red-600 dark:text-red-400 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {errorMsg}
            </div>
          )}
        </div>
      )}

      {/* Header & KPI Pods */}
      <div className="bg-card border border-border/80 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-foreground tracking-tight">
                {isClub ? 'Club Branch & Venue' : 'Centres & Campuses'}
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/10 text-primary">
                {centres.length} {centres.length === 1 ? 'Campus' : 'Campuses'}
              </span>
            </div>
            <p className="text-sm text-text-muted mt-1">
              {org?.name ? `${org.name} — ` : ''}Manage training locations, operating hours, campus managers, and available sports.
            </p>
          </div>
          {canManage && (
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold shadow-xs hover:brightness-105 active:scale-[0.99] transition-all shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Campus
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/70">
          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Total Campuses</p>
              <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">{centres.length}</p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Active Locations</p>
              <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
                {centres.filter(c => c.status !== 'INACTIVE').length}
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="bg-surface/60 border border-border/70 rounded-xl px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-text-muted">Cities Covered</p>
              <p className="text-2xl font-bold text-foreground tabular-nums mt-0.5">
                {new Set(centres.map(c => (c.city || c.district || '').trim()).filter(Boolean)).size}
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* Unified Search Bar */}
      <div className="p-2 rounded-2xl bg-card border border-border/80 flex items-center justify-between gap-3 shadow-xs">
        <div className="px-3 text-xs font-medium text-text-muted">
          Showing <span className="font-semibold text-foreground">{filtered.length}</span> of {centres.length} {centres.length === 1 ? 'campus' : 'campuses'}
        </div>
        <div className="relative w-72 shrink-0">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search campus, city, code, sport..."
            className="w-full pl-9 pr-8 py-2 rounded-xl bg-surface/60 border border-border/70 text-xs text-foreground placeholder:text-text-muted focus:outline-none focus:border-primary/60 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-foreground cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Campuses Grid */}
      {loading ? (
        <div className="bg-card border border-border/80 rounded-2xl py-20 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-6 h-6 text-primary animate-spin" />
          <p className="text-sm text-text-muted font-medium">Loading campuses...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-card border border-border/80 rounded-2xl py-16 px-6 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-foreground">
              {searchQuery ? 'No matching campuses' : 'No campuses added yet'}
            </h3>
            <p className="text-sm text-text-muted mt-1 max-w-sm mx-auto">
              {searchQuery
                ? 'Try clearing or adjusting your search query.'
                : 'Add your first academy campus to organize courts, coaching batches, and staff.'}
            </p>
          </div>
          {canManage && !searchQuery && (
            <button
              onClick={openCreate}
              className="mt-1 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold shadow-xs hover:brightness-105 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add First Campus
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((centre) => {
            const sportsList = (centre.sportsAvailable || '')
              .split(',')
              .map(s => s.trim())
              .filter(Boolean);
            const locationText = [centre.address, centre.city, centre.district, centre.state]
              .filter(Boolean)
              .join(', ');

            return (
              <div
                key={centre.centreUuid}
                className="rounded-2xl bg-card border border-border/80 p-5 shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3.5">
                  {/* Top Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-foreground truncate">
                          {centre.name}
                        </h3>
                        <div className="flex items-center gap-2 mt-0.5">
                          {centre.code && (
                            <span className="text-[11px] font-mono font-semibold text-text-muted">
                              {centre.code}
                            </span>
                          )}
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            {centre.status || 'ACTIVE'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Location & Hours */}
                  <div className="space-y-2 text-xs text-text-muted">
                    {locationText && (
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-primary/80 shrink-0 mt-0.5" />
                        <span className="line-clamp-2 leading-relaxed">{locationText}</span>
                      </div>
                    )}
                    {centre.operatingHours && (
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-text-muted shrink-0" />
                        <span>{centre.operatingHours}</span>
                      </div>
                    )}
                  </div>

                  {/* Contact / Manager box */}
                  {(centre.contactPhone || centre.contactEmail || centre.managerName) && (
                    <div className="bg-surface/60 border border-border/70 rounded-xl p-3 space-y-1.5 text-xs">
                      {centre.managerName && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-text-muted flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5" />
                            Manager
                          </span>
                          <span className="font-medium text-foreground truncate">
                            {centre.managerName}
                            {centre.managerPhone ? ` · ${centre.managerPhone}` : ''}
                          </span>
                        </div>
                      )}
                      {centre.contactPhone && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-text-muted flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5" />
                            Phone
                          </span>
                          <span className="font-medium text-foreground">{centre.contactPhone}</span>
                        </div>
                      )}
                      {centre.contactEmail && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-text-muted flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5" />
                            Email
                          </span>
                          <span className="font-medium text-foreground truncate">{centre.contactEmail}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Sports Tags */}
                  {sportsList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {sportsList.map((sp) => (
                        <span
                          key={sp}
                          className="px-2.5 py-1 rounded-lg bg-surface border border-border/70 text-[11px] font-medium text-foreground/85"
                        >
                          {sp}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="pt-3.5 border-t border-border/70 flex items-center justify-between gap-2">
                  <Link
                    href={`/org/${orgId}/facilities?centreUuid=${centre.centreUuid}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    View Courts
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  {canManage && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEdit(centre)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-text-muted hover:text-foreground hover:bg-surface transition-colors cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(centre.centreUuid, centre.name)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-500/80 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>

      {/* ══════════════════════════════════════════════════════════════════
          BOTTOM SHEET MODAL
         ══════════════════════════════════════════════════════════════════ */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in"
          onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}
        >
          <div
            className="relative w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-4 sm:zoom-in-95"
            style={{ backgroundColor: 'var(--athlon-card)', maxHeight: '92dvh' }}
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-1 sm:hidden">
              <div className="w-10 h-1 rounded-full bg-white/15" />
            </div>

            {/* Sheet header */}
            <div
              className="flex items-center justify-between px-5 py-3 border-b"
              style={{ borderColor: 'var(--athlon-border)' }}
            >
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center">
                  <Building2 className="w-3.5 h-3.5 text-primary" />
                </div>
                <span className="text-sm font-extrabold text-foreground">
                  {editingCentre ? 'Edit Campus' : 'New Campus'}
                </span>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-foreground/50 hover:text-foreground hover:bg-white/5 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSave} className="overflow-y-auto flex-1 px-5 py-4 space-y-4">

              {/* Section: Identity */}
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-primary mb-2">Identity</p>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Campus Name" value={name} onChange={setName} placeholder="Indiranagar Campus" required colSpan />
                  <Field label="Campus Code" value={code} onChange={setCode} placeholder="MAIN-01" />
                  <Field label="Operating Hours" value={operatingHours} onChange={setOperatingHours} placeholder="06:00 AM - 10:00 PM" />
                </div>
              </div>

              {/* Section: Location */}
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-cyan-400 mb-2">Location</p>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Street Address" value={address} onChange={setAddress} placeholder="100ft Road, Near Metro" colSpan />
                  
                  {/* Dynamic State Dropdown */}
                  <div>
                    <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                      State <span className="text-red-400 ml-0.5">*</span>
                    </label>
                    <div className="relative">
                      <select
                        value={stateVal}
                        onChange={(e) => {
                          const newState = e.target.value;
                          setStateVal(newState);
                          // Default district to first in list or empty
                          const fallbackDistricts = FALLBACK_STATE_DISTRICTS[newState] || [];
                          if (fallbackDistricts.length > 0) {
                            setDistrictVal(fallbackDistricts[0]);
                          } else {
                            setDistrictVal('');
                          }
                        }}
                        className="w-full px-3 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition appearance-none cursor-pointer"
                      >
                        <option value="" disabled className="bg-card text-foreground">Select State</option>
                        {statesList.map((st) => (
                          <option key={st} value={st} className="bg-card text-foreground">
                            {st}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none" />
                    </div>
                  </div>

                  {/* Dynamic District Dropdown */}
                  <div>
                    <label className="block text-[10px] font-bold text-foreground/50 uppercase tracking-wider mb-1">
                      District <span className="text-red-400 ml-0.5">*</span>
                    </label>
                    <div className="relative">
                      {districtsList.length > 0 ? (
                        <select
                          value={districtVal}
                          onChange={(e) => setDistrictVal(e.target.value)}
                          disabled={loadingDistricts}
                          className="w-full px-3 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition appearance-none cursor-pointer disabled:opacity-50"
                        >
                          <option value="" disabled className="bg-card text-foreground">
                            {loadingDistricts ? 'Loading...' : 'Select District'}
                          </option>
                          {districtsList.map((dst) => (
                            <option key={dst} value={dst} className="bg-card text-foreground">
                              {dst}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={districtVal}
                          onChange={(e) => setDistrictVal(e.target.value)}
                          placeholder="e.g. Bengaluru Urban"
                          className="w-full px-3 py-2.5 bg-background/60 border border-white/10 rounded-xl text-xs text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/20 transition"
                        />
                      )}
                      {districtsList.length > 0 && (
                        <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-foreground/40 pointer-events-none" />
                      )}
                    </div>
                  </div>

                  <Field label="City / Town" value={city} onChange={setCity} placeholder="e.g. Bangalore" />
                  <Field label="Postal / PIN Code" value={postalCode} onChange={setPostalCode} placeholder="560038" />
                </div>
              </div>

              {/* Section: Contact */}
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-400 mb-2">Contact</p>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Phone / WhatsApp" value={contactPhone} onChange={setContactPhone} placeholder="+91 98765 43210" type="tel" />
                  <Field label="Email" value={contactEmail} onChange={setContactEmail} placeholder="campus@athlon.sport" type="email" />
                  <Field label="Manager Name" value={managerName} onChange={setManagerName} placeholder="Vikram Sethi" />
                  <Field label="Manager Phone" value={managerPhone} onChange={setManagerPhone} placeholder="+91 98450 11223" type="tel" />
                </div>
              </div>

              {/* Section: Sports Selection */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary">
                    {isClub ? 'Sport Discipline' : 'Sports Available'} ({selectedSports.length} Selected)
                  </p>
                  {selectedSports.length === 0 && (
                    <span className="text-[10px] text-amber-400 font-semibold">Select at least one</span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {orgSportOptions.map((sport) => {
                    const isSelected = selectedSports.includes(sport.name);
                    return (
                      <button
                        key={sport.value}
                        type="button"
                        onClick={() => toggleSport(sport.name)}
                        className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left border ${
                          isSelected
                            ? 'bg-primary/15 text-primary border-primary/50 shadow-sm shadow-primary/10 ring-1 ring-primary/20'
                            : 'bg-background/40 text-foreground/70 border-white/10 hover:border-white/20 active:scale-95'
                        }`}
                      >
                        <span className="text-base shrink-0">{sport.emoji}</span>
                        <span className="truncate flex-1">{sport.name}</span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-primary shrink-0 animate-in zoom-in-50" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {errorMsg && (
                <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errorMsg}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-1 pb-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 rounded-2xl text-xs font-bold text-foreground/70 border transition active:scale-95"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || selectedSports.length === 0}
                  className="flex-1 py-3 rounded-2xl text-xs font-extrabold text-black bg-primary shadow-lg shadow-primary/25 transition active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {editingCentre ? 'Update' : 'Create Campus'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
