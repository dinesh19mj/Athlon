'use client';

import { Suspense, useState, useEffect, useMemo } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { ClubMatchService } from '@/lib/api/clubMatch';
import { OrganizationService, OrganizationMemberResponse } from '@/lib/api/organization';
import { UserService } from '@/lib/api/user';
import {
  ArrowLeft,
  Trophy,
  User,
  Users,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  X,
  Crown,
  ChevronDown,
  Check,
  Calendar,
  Search,
} from 'lucide-react';

const AVAILABLE_SPORTS_ICONS: Record<string, string> = {
  Badminton: '🏸',
  Cricket: '🏏',
  Football: '⚽',
  Tennis: '🎾',
  'Table Tennis': '🏓',
  Pickleball: '🥒',
  Basketball: '🏀',
  Volleyball: '🏐',
  Squash: '🎾',
};

const getLocalDateString = (d: Date = new Date()): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

type PickerSlotKey = 'A1' | 'A2' | 'B1' | 'B2';
type TeamSide = 'A' | 'B';

interface PlayerSlotButtonProps {
  placeholder: string;
  value: string;
  members: OrganizationMemberResponse[];
  side: TeamSide;
  onOpen: () => void;
  onClear: () => void;
}

function PlayerSlotButton({
  placeholder,
  value,
  members,
  side,
  onOpen,
  onClear,
}: PlayerSlotButtonProps) {
  const selectedMember = members.find((m) => m.fullName === value);
  const sideAvatar =
    side === 'A'
      ? 'bg-primary/12 border-primary/30 text-primary'
      : 'bg-chart-secondary/15 border-chart-secondary/35 text-foreground';

  const sideHoverBorder =
    side === 'A' ? 'hover:border-primary/50' : 'hover:border-chart-secondary/60';

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`w-full h-11 flex items-center justify-between gap-1.5 px-2 rounded-xl border text-left transition-all active:scale-[0.98] cursor-pointer ${
        selectedMember
          ? `bg-card border-border text-foreground shadow-xs ${sideHoverBorder}`
          : `bg-surface/75 border-border/75 text-text-muted ${sideHoverBorder}`
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        {selectedMember ? (
          <>
            <div
              className={`w-7 h-7 rounded-lg border overflow-hidden flex items-center justify-center shrink-0 ${sideAvatar}`}
            >
              {selectedMember.photo ? (
                <img
                  src={UserService.getPhotoUrl(selectedMember.photo)}
                  alt={selectedMember.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[11px] font-black">
                  {selectedMember.fullName?.charAt(0)?.toUpperCase()}
                </span>
              )}
            </div>
            <span className="text-[11px] sm:text-xs font-bold text-foreground truncate">
              {selectedMember.fullName}
            </span>
          </>
        ) : (
          <>
            <div className="w-7 h-7 rounded-lg bg-foreground/5 border border-border/70 flex items-center justify-center text-text-muted shrink-0">
              <User className="w-3.5 h-3.5" />
            </div>
            <span className="text-[11px] sm:text-xs font-medium text-text-muted truncate">
              {placeholder}
            </span>
          </>
        )}
      </div>

      {value ? (
        <span
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.stopPropagation();
            onClear();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              onClear();
            }
          }}
          className="p-1 rounded-md hover:bg-foreground/10 text-text-muted hover:text-foreground transition-colors shrink-0"
          title="Clear player"
        >
          <X className="w-3 h-3" />
        </span>
      ) : (
        <ChevronDown className="w-3.5 h-3.5 text-text-muted/80 shrink-0" />
      )}
    </button>
  );
}

interface MemberPickerModalProps {
  isOpen: boolean;
  title: string;
  side: TeamSide;
  value: string;
  members: OrganizationMemberResponse[];
  disabledNames: string[];
  onSelect: (name: string) => void;
  onClose: () => void;
}

function MemberPickerModal({
  isOpen,
  title,
  side,
  value,
  members,
  disabledNames,
  onSelect,
  onClose,
}: MemberPickerModalProps) {
  const [query, setQuery] = useState('');

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) => m.fullName?.toLowerCase().includes(q));
  }, [members, query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3 sm:p-4">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
        onClick={onClose}
      />
      <div
        className="relative z-10 w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 mb-20 sm:mb-0"
        style={{
          backgroundColor: 'var(--athlon-card)',
          borderColor: 'var(--athlon-border)',
        }}
      >
        <div className="px-4 py-3 border-b border-border/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                side === 'A' ? 'bg-primary' : 'bg-chart-secondary'
              }`}
            />
            <h2 className="text-xs font-black uppercase tracking-wider text-foreground truncate">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-surface border border-border/80 flex items-center justify-center text-text-muted hover:text-foreground cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-2.5 border-b border-border/60 bg-surface/50">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-card border border-border/80 focus-within:border-primary">
            <Search className="w-3.5 h-3.5 text-text-muted shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search club members..."
              className="w-full bg-transparent text-xs font-medium text-foreground placeholder:text-text-muted focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-text-muted hover:text-foreground cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        <div className="max-h-[45dvh] overflow-y-auto p-2 space-y-1">
          {filteredMembers.length === 0 ? (
            <div className="py-8 text-center text-xs text-text-muted font-medium">
              {members.length === 0 ? 'No club members found' : 'No matching members'}
            </div>
          ) : (
            filteredMembers.map((m) => {
              const isDisabled = disabledNames.includes(m.fullName);
              const isSelected = m.fullName === value;
              return (
                <button
                  key={m.organizationMemberUuid}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    onSelect(m.fullName);
                    onClose();
                  }}
                  className={`w-full flex items-center gap-2.5 p-2 rounded-xl text-left transition-all ${
                    isSelected
                      ? 'bg-primary text-primary-foreground font-black shadow-xs'
                      : isDisabled
                        ? 'opacity-40 cursor-not-allowed bg-transparent'
                        : 'hover:bg-foreground/5 text-foreground cursor-pointer'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg border overflow-hidden flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-primary-foreground/15 border-primary-foreground/25'
                        : 'bg-foreground/5 border-border/70'
                    }`}
                  >
                    {m.photo ? (
                      <img
                        src={UserService.getPhotoUrl(m.photo)}
                        alt={m.fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span
                        className={`text-xs font-black ${
                          isSelected ? 'text-primary-foreground' : 'text-primary'
                        }`}
                      >
                        {m.fullName?.charAt(0)?.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-bold truncate flex-1">{m.fullName}</span>
                  {isDisabled && (
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-muted shrink-0">
                      Picked
                    </span>
                  )}
                  {isSelected && <Check className="w-4 h-4 text-primary-foreground shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

function RecordMatchContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const orgIdParam = (params?.orgId as string) || '';
  const { getActiveOrganization } = useWorkspaceStore();
  const org = getActiveOrganization();
  const orgUuid = org?.id || orgIdParam;

  const initialDateParam = searchParams?.get('date');
  const initialDate =
    initialDateParam && /^\d{4}-\d{2}-\d{2}$/.test(initialDateParam)
      ? initialDateParam
      : getLocalDateString();

  const [members, setMembers] = useState<OrganizationMemberResponse[]>([]);
  const [clubSport, setClubSport] = useState<string>('Badminton');
  const [loading, setLoading] = useState(true);

  const [matchType, setMatchType] = useState<'SINGLES' | 'DOUBLES'>('DOUBLES');
  const [matchDate, setMatchDate] = useState<string>(initialDate);

  // Team A
  const [teamAPlayer1, setTeamAPlayer1] = useState('');
  const [teamAPlayer2, setTeamAPlayer2] = useState('');
  const [teamAScore, setTeamAScore] = useState('');

  // Team B
  const [teamBPlayer1, setTeamBPlayer1] = useState('');
  const [teamBPlayer2, setTeamBPlayer2] = useState('');
  const [teamBScore, setTeamBScore] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [activePickerSlot, setActivePickerSlot] = useState<PickerSlotKey | null>(null);

  useEffect(() => {
    if (!orgUuid) return;
    let mounted = true;

    const loadContext = async () => {
      try {
        setLoading(true);
        const [membersRes, profileRes] = await Promise.allSettled([
          OrganizationService.getMembers(orgUuid),
          OrganizationService.getProfileByOrgUuid(orgUuid),
        ]);

        if (!mounted) return;

        if (membersRes.status === 'fulfilled') {
          const membersVal = membersRes.value as
            | OrganizationMemberResponse[]
            | { data?: OrganizationMemberResponse[] };
          const rawList: OrganizationMemberResponse[] = Array.isArray(membersVal)
            ? membersVal
            : membersVal?.data || [];

          const dedupedMap = new Map<string, OrganizationMemberResponse>();
          for (const m of rawList) {
            const key =
              m.userUuid ||
              (m.phone ? `phone:${m.phone}` : null) ||
              (m.fullName ? `name:${m.fullName.trim().toLowerCase()}` : m.organizationMemberUuid);
            if (!dedupedMap.has(key)) {
              dedupedMap.set(key, m);
            }
          }
          setMembers(Array.from(dedupedMap.values()));
        }

        if (profileRes.status === 'fulfilled') {
          const profVal = profileRes.value as {
            data?: { sportsOffered?: string };
            sportsOffered?: string;
          };
          const profData = profVal?.data || profVal;
          if (profData?.sportsOffered) {
            setClubSport(profData.sportsOffered);
          }
        }
      } catch (err) {
        console.error('Failed to load match recording context:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    loadContext();
    return () => {
      mounted = false;
    };
  }, [orgUuid]);

  // Auto-calculate winner based on scores
  const selectedWinner = useMemo<'TEAM_A' | 'TEAM_B' | ''>(() => {
    const sA = parseInt(teamAScore, 10);
    const sB = parseInt(teamBScore, 10);

    if (!isNaN(sA) && !isNaN(sB)) {
      if (sA > sB) return 'TEAM_A';
      if (sB > sA) return 'TEAM_B';
    }
    return '';
  }, [teamAScore, teamBScore]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamAPlayer1.trim() || !teamBPlayer1.trim()) {
      setFormError('Please select Player 1 for both Team A and Team B.');
      return;
    }

    if (matchType === 'DOUBLES' && (!teamAPlayer2.trim() || !teamBPlayer2.trim())) {
      setFormError('Please select Player 2 for both sides in a doubles match.');
      return;
    }

    if (teamAScore === '' || teamBScore === '') {
      setFormError('Please enter the match score for both sides.');
      return;
    }

    const teamAString =
      matchType === 'DOUBLES' && teamAPlayer2.trim()
        ? `${teamAPlayer1.trim()} / ${teamAPlayer2.trim()}`
        : teamAPlayer1.trim();

    const teamBString =
      matchType === 'DOUBLES' && teamBPlayer2.trim()
        ? `${teamBPlayer1.trim()} / ${teamBPlayer2.trim()}`
        : teamBPlayer1.trim();

    const scoreString = `${teamAScore.trim()} - ${teamBScore.trim()}`;
    const winnerString =
      selectedWinner === 'TEAM_A'
        ? teamAString
        : selectedWinner === 'TEAM_B'
          ? teamBString
          : '';

    try {
      setIsSubmitting(true);
      setFormError(null);

      await ClubMatchService.createMatch({
        orgUuid,
        sportType: clubSport,
        matchType,
        matchDate,
        teamAPlayers: teamAString,
        teamBPlayers: teamBString,
        score: scoreString,
        winner: winnerString,
        status: 'COMPLETED',
      });

      router.push(`/org/${orgUuid}/matches?date=${encodeURIComponent(matchDate)}&recorded=1`);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } }; message?: string };
      setFormError(apiErr?.response?.data?.message || apiErr?.message || 'Failed to save club match.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit =
    !isSubmitting &&
    Boolean(teamAPlayer1) &&
    Boolean(teamBPlayer1) &&
    (matchType === 'SINGLES' || (Boolean(teamAPlayer2) && Boolean(teamBPlayer2))) &&
    teamAScore !== '' &&
    teamBScore !== '';

  const pickerConfig = useMemo(() => {
    switch (activePickerSlot) {
      case 'A1':
        return {
          title: 'Team A · Player 1',
          side: 'A' as const,
          value: teamAPlayer1,
          disabledNames: [teamAPlayer2, teamBPlayer1, teamBPlayer2].filter(Boolean),
          onSelect: setTeamAPlayer1,
        };
      case 'A2':
        return {
          title: 'Team A · Partner',
          side: 'A' as const,
          value: teamAPlayer2,
          disabledNames: [teamAPlayer1, teamBPlayer1, teamBPlayer2].filter(Boolean),
          onSelect: setTeamAPlayer2,
        };
      case 'B1':
        return {
          title: 'Team B · Player 1',
          side: 'B' as const,
          value: teamBPlayer1,
          disabledNames: [teamAPlayer1, teamAPlayer2, teamBPlayer2].filter(Boolean),
          onSelect: setTeamBPlayer1,
        };
      case 'B2':
        return {
          title: 'Team B · Partner',
          side: 'B' as const,
          value: teamBPlayer2,
          disabledNames: [teamAPlayer1, teamAPlayer2, teamBPlayer1].filter(Boolean),
          onSelect: setTeamBPlayer2,
        };
      default:
        return null;
    }
  }, [activePickerSlot, teamAPlayer1, teamAPlayer2, teamBPlayer1, teamBPlayer2]);

  const hasBothScores = teamAScore !== '' && teamBScore !== '';
  const winnerLabel = useMemo(() => {
    if (selectedWinner === 'TEAM_A') {
      if (matchType === 'DOUBLES') {
        return [teamAPlayer1, teamAPlayer2].filter(Boolean).join(' & ') || 'Team A';
      }
      return teamAPlayer1 || 'Team A';
    }
    if (selectedWinner === 'TEAM_B') {
      if (matchType === 'DOUBLES') {
        return [teamBPlayer1, teamBPlayer2].filter(Boolean).join(' & ') || 'Team B';
      }
      return teamBPlayer1 || 'Team B';
    }
    return '';
  }, [selectedWinner, matchType, teamAPlayer1, teamAPlayer2, teamBPlayer1, teamBPlayer2]);

  return (
    <div className="min-h-full md:h-full flex flex-col justify-between md:justify-center px-3.5 py-3 sm:px-6 md:py-6 max-w-xl mx-auto gap-2.5 sm:gap-3.5 animate-in fade-in duration-250">
      {/* ── COMPACT TOP HEADER ── */}
      <div className="rounded-2xl bg-card border border-border/80 shadow-xs px-3 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => router.push(`/org/${orgUuid}/matches`)}
            className="w-8 h-8 rounded-xl bg-surface border border-border/80 hover:border-primary/40 text-foreground/75 hover:text-foreground flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
            title="Back to Club Matches"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-black text-foreground tracking-tight leading-none truncate">
                Record Match
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-primary/12 text-primary border border-primary/25 shrink-0">
                <span>{AVAILABLE_SPORTS_ICONS[clubSport] || '🏅'}</span>
                <span>{clubSport}</span>
              </span>
            </div>
            <p className="text-[11px] text-text-muted font-medium truncate mt-0.5">
              {org?.name || 'Your club'} · Friendly match log
            </p>
          </div>
        </div>

        <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
          <Trophy className="w-4 h-4" />
        </div>
      </div>

      {/* ── MAIN FORM ── */}
      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-2.5 rounded-2xl bg-card border border-border/80 py-14">
          <Loader2 className="w-6 h-6 text-primary animate-spin" />
          <p className="text-xs font-semibold text-text-muted">Loading club roster...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex-1 md:flex-none flex flex-col gap-2.5 sm:gap-3">
          {/* Compact Inline Alert(s) */}
          {formError && (
            <div className="px-3 py-2 rounded-xl bg-error/10 border border-error/25 text-error text-[11px] font-semibold flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{formError}</span>
              </div>
              <button
                type="button"
                onClick={() => setFormError(null)}
                className="p-0.5 hover:opacity-75 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {members.length === 0 && (
            <div className="px-3 py-2 rounded-xl bg-warning/10 border border-warning/30 text-warning text-[11px] font-medium flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">No club members yet. Add athletes first.</span>
              </div>
              <Link
                href={`/org/${orgUuid}/members`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-warning text-primary-foreground text-[10px] font-black shrink-0 hover:brightness-110 transition-all"
              >
                <Users className="w-3 h-3" />
                Add
              </Link>
            </div>
          )}

          {/* ── SINGLE-ROW FORMAT + DATE STRIP ── */}
          <div className="grid grid-cols-12 gap-2 shrink-0">
            <div className="col-span-6 grid grid-cols-2 gap-1 bg-card p-1 rounded-xl border border-border/80 shadow-xs h-10">
              <button
                type="button"
                onClick={() => {
                  setMatchType('SINGLES');
                  setTeamAPlayer2('');
                  setTeamBPlayer2('');
                }}
                className={`rounded-lg text-[11px] sm:text-xs font-black transition-all text-center cursor-pointer ${
                  matchType === 'SINGLES'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-text-secondary hover:text-foreground'
                }`}
              >
                Singles
              </button>
              <button
                type="button"
                onClick={() => setMatchType('DOUBLES')}
                className={`rounded-lg text-[11px] sm:text-xs font-black transition-all text-center cursor-pointer ${
                  matchType === 'DOUBLES'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-text-secondary hover:text-foreground'
                }`}
              >
                Doubles
              </button>
            </div>

            <div className="col-span-6 relative bg-card border border-border/80 shadow-xs rounded-xl px-3 h-10 flex items-center justify-between gap-2 focus-within:border-primary transition-colors">
              <span className="text-[11px] sm:text-xs font-mono font-bold text-foreground leading-none tabular-nums truncate">
                {matchDate ? matchDate.split('-').reverse().join('-') : ''}
              </span>
              <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
              <input
                type="date"
                aria-label="Match Date"
                value={matchDate}
                onChange={(e) => setMatchDate(e.target.value)}
                onClick={(e) => {
                  try {
                    e.currentTarget.showPicker?.();
                  } catch {
                    // Fallback to native browser click behavior
                  }
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
          </div>

          {/* ── UNIFIED SCOREBOARD & ROSTER CARD ── */}
          <div className="rounded-[22px] bg-card border border-border/80 shadow-xs overflow-hidden flex flex-col">
            {/* TOP HALF: LIVE SCOREBOARD */}
            <div className="bg-surface/60 border-b border-border/70 px-3.5 py-3">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                {/* Team A Score */}
                <div className="flex flex-col items-center gap-1.5">
                  <div className="flex items-center gap-1.5 h-4">
                    <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                    <span className="text-[10px] font-black uppercase tracking-wider text-primary">
                      Team A
                    </span>
                    {selectedWinner === 'TEAM_A' && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase bg-primary/15 text-primary border border-primary/30 leading-none">
                        <Crown className="w-2.5 h-2.5" /> Win
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    aria-label="Team A Score"
                    value={teamAScore}
                    onChange={(e) => setTeamAScore(e.target.value)}
                    className={`w-full max-w-[110px] h-12 text-center rounded-xl bg-card border text-2xl font-black font-mono text-foreground focus:outline-none transition-all ${
                      selectedWinner === 'TEAM_A'
                        ? 'border-primary ring-2 ring-primary/25 text-primary'
                        : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/20'
                    }`}
                  />
                </div>

                {/* Center VS Medallion (Theme-Driven) */}
                <div className="flex items-center justify-center pt-5">
                  <div
                    className="w-9 h-9 rounded-full border flex items-center justify-center select-none"
                    style={{
                      backgroundColor: 'var(--athlon-primary-soft)',
                      borderColor: 'var(--athlon-primary)',
                      boxShadow: '0 2px 12px var(--athlon-primary-glow)',
                    }}
                  >
                    <span className="text-[11px] font-black italic tracking-wider text-primary pr-0.5">
                      VS
                    </span>
                  </div>
                </div>

                {/* Team B Score */}
                <div className="flex flex-col items-center gap-1.5">
                  <div className="flex items-center gap-1.5 h-4">
                    <span className="w-2 h-2 rounded-full bg-chart-secondary shrink-0" />
                    <span className="text-[10px] font-black uppercase tracking-wider text-text-secondary">
                      Team B
                    </span>
                    {selectedWinner === 'TEAM_B' && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase bg-primary/15 text-primary border border-primary/30 leading-none">
                        <Crown className="w-2.5 h-2.5" /> Win
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    aria-label="Team B Score"
                    value={teamBScore}
                    onChange={(e) => setTeamBScore(e.target.value)}
                    className={`w-full max-w-[110px] h-12 text-center rounded-xl bg-card border text-2xl font-black font-mono text-foreground focus:outline-none transition-all ${
                      selectedWinner === 'TEAM_B'
                        ? 'border-primary ring-2 ring-primary/25 text-primary'
                        : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/20'
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* BOTTOM HALF: SIDE-BY-SIDE 2-COLUMN ROSTER */}
            <div className="p-3 sm:p-3.5 space-y-2">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex items-center gap-1.5 px-1">
                  <span className="w-1.5 h-3 rounded-full bg-primary" />
                  <span className="text-[10px] font-black uppercase tracking-wider text-primary">
                    Team A {matchType === 'DOUBLES' ? 'Pair' : 'Player'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 px-1">
                  <span className="w-1.5 h-3 rounded-full bg-chart-secondary" />
                  <span className="text-[10px] font-black uppercase tracking-wider text-text-secondary">
                    Team B {matchType === 'DOUBLES' ? 'Pair' : 'Player'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {/* Team A Column */}
                <div className="space-y-2">
                  <PlayerSlotButton
                    placeholder="Player 1"
                    value={teamAPlayer1}
                    members={members}
                    side="A"
                    onOpen={() => setActivePickerSlot('A1')}
                    onClear={() => setTeamAPlayer1('')}
                  />
                  {matchType === 'DOUBLES' && (
                    <PlayerSlotButton
                      placeholder="Partner"
                      value={teamAPlayer2}
                      members={members}
                      side="A"
                      onOpen={() => setActivePickerSlot('A2')}
                      onClear={() => setTeamAPlayer2('')}
                    />
                  )}
                </div>

                {/* Team B Column */}
                <div className="space-y-2">
                  <PlayerSlotButton
                    placeholder="Player 1"
                    value={teamBPlayer1}
                    members={members}
                    side="B"
                    onOpen={() => setActivePickerSlot('B1')}
                    onClear={() => setTeamBPlayer1('')}
                  />
                  {matchType === 'DOUBLES' && (
                    <PlayerSlotButton
                      placeholder="Partner"
                      value={teamBPlayer2}
                      members={members}
                      side="B"
                      onOpen={() => setActivePickerSlot('B2')}
                      onClear={() => setTeamBPlayer2('')}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ── SEPARATE WINNER / OUTCOME CARD ── */}
          {hasBothScores && (
            <div
              className="rounded-2xl border px-3 py-2 flex items-center justify-between gap-2.5 shrink-0 animate-in fade-in duration-150"
              style={
                selectedWinner
                  ? {
                      backgroundColor: 'var(--athlon-primary-soft)',
                      borderColor: 'var(--athlon-primary)',
                      boxShadow: '0 4px 16px -4px var(--athlon-primary-glow)',
                    }
                  : {
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }
              }
            >
              {selectedWinner ? (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shrink-0 shadow-xs">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[9px] font-black uppercase tracking-wider text-primary leading-none">
                        Winner · {selectedWinner === 'TEAM_A' ? 'Team A' : 'Team B'}
                      </div>
                      <div className="text-xs font-black text-foreground truncate mt-0.5 leading-tight">
                        {winnerLabel}
                      </div>
                    </div>
                  </div>
                  <div className="px-2.5 py-1 rounded-xl bg-card border border-primary/30 text-xs font-black font-mono text-primary shrink-0 tabular-nums">
                    {teamAScore} – {teamBScore}
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-surface border border-border flex items-center justify-center text-text-muted shrink-0">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[9px] font-black uppercase tracking-wider text-text-muted leading-none">
                        Match Outcome
                      </div>
                      <div className="text-xs font-black text-foreground truncate mt-0.5 leading-tight">
                        Draw / Tie
                      </div>
                    </div>
                  </div>
                  <div className="px-2.5 py-1 rounded-xl bg-surface border border-border text-xs font-black font-mono text-text-secondary shrink-0 tabular-nums">
                    {teamAScore} – {teamBScore}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ── COMPACT ACTION BAR ── */}
          <div className="flex items-center gap-2.5 pt-0.5 shrink-0">
            <button
              type="button"
              onClick={() => router.push(`/org/${orgUuid}/matches`)}
              className="w-1/3 h-11 rounded-xl bg-card border border-border/80 text-xs font-bold text-text-secondary hover:text-foreground hover:bg-surface active:scale-[0.98] transition-all text-center cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="w-2/3 h-11 rounded-xl bg-primary text-primary-foreground text-xs font-black tracking-wide hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              style={{
                boxShadow: canSubmit ? '0 4px 16px var(--athlon-primary-glow)' : undefined,
              }}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" /> Save Match Result
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* ── MODAL PLAYER PICKER (NO PAGE OVERFLOW / CLIPPING) ── */}
      {pickerConfig && (
        <MemberPickerModal
          key={activePickerSlot}
          isOpen={Boolean(activePickerSlot)}
          title={pickerConfig.title}
          side={pickerConfig.side}
          value={pickerConfig.value}
          members={members}
          disabledNames={pickerConfig.disabledNames}
          onSelect={pickerConfig.onSelect}
          onClose={() => setActivePickerSlot(null)}
        />
      )}
    </div>
  );
}

export default function RecordMatchPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 flex items-center justify-center">
          <Loader2 className="w-7 h-7 text-primary animate-spin" />
        </div>
      }
    >
      <RecordMatchContent />
    </Suspense>
  );
}
