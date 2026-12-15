'use client';

import { Suspense, useState, useEffect } from 'react';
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

// Custom Member Selector with Photo and Name
function MemberSelector({
  label,
  value,
  onChange,
  members,
  disabledNames = [],
}: {
  label: string;
  value: string;
  onChange: (name: string) => void;
  members: OrganizationMemberResponse[];
  disabledNames?: string[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedMember = members.find((m) => m.fullName === value);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
          selectedMember
            ? 'bg-card border-border text-foreground shadow-xs'
            : 'bg-surface/80 border-border/80 text-muted-foreground hover:border-primary/40'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {selectedMember ? (
            <>
              <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 overflow-hidden flex items-center justify-center shrink-0">
                {selectedMember.photo ? (
                  <img
                    src={UserService.getPhotoUrl(selectedMember.photo)}
                    alt={selectedMember.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs font-black text-primary">
                    {selectedMember.fullName?.charAt(0)?.toUpperCase()}
                  </span>
                )}
              </div>
              <span className="text-xs font-bold text-foreground truncate">
                {selectedMember.fullName}
              </span>
            </>
          ) : (
            <>
              <div className="w-8 h-8 rounded-lg bg-foreground/5 border border-border/70 flex items-center justify-center text-muted-foreground shrink-0">
                <User className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-medium text-muted-foreground">{label}</span>
            </>
          )}
        </div>

        {value ? (
          <div
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            className="p-1 rounded-md hover:bg-foreground/10 text-muted-foreground hover:text-foreground transition-colors"
            title="Clear selection"
          >
            <X className="w-3.5 h-3.5" />
          </div>
        ) : (
          <ChevronDown
            className={`w-4 h-4 text-muted-foreground shrink-0 ml-1 transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setIsOpen(false)} />
          <div
            className="absolute top-full left-0 right-0 mt-1.5 z-30 max-h-56 overflow-y-auto rounded-2xl border shadow-xl p-1.5 space-y-1 animate-in fade-in zoom-in-95 duration-150"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            {members.length === 0 ? (
              <div className="p-3 text-center text-xs text-muted-foreground font-medium">
                No club members found
              </div>
            ) : (
              members.map((m) => {
                const isDisabled = disabledNames.includes(m.fullName);
                const isSelected = m.fullName === value;
                return (
                  <button
                    key={m.organizationMemberUuid}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => {
                      onChange(m.fullName);
                      setIsOpen(false);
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
                      className={`w-7 h-7 rounded-lg border overflow-hidden flex items-center justify-center shrink-0 ${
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
                    <span className="text-xs font-bold truncate flex-grow">{m.fullName}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-primary-foreground shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </>
      )}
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

  const [matchType, setMatchType] = useState<'SINGLES' | 'DOUBLES'>('SINGLES');
  const [matchDate, setMatchDate] = useState<string>(initialDate);

  // Team A
  const [teamAPlayer1, setTeamAPlayer1] = useState('');
  const [teamAPlayer2, setTeamAPlayer2] = useState('');
  const [teamAScore, setTeamAScore] = useState('');

  // Team B
  const [teamBPlayer1, setTeamBPlayer1] = useState('');
  const [teamBPlayer2, setTeamBPlayer2] = useState('');
  const [teamBScore, setTeamBScore] = useState('');

  const [selectedWinner, setSelectedWinner] = useState<'TEAM_A' | 'TEAM_B' | ''>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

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
          const rawList: OrganizationMemberResponse[] = Array.isArray(membersRes.value)
            ? membersRes.value
            : ((membersRes.value as any)?.data || []);

          // Deduplicate members by userUuid / phone / fullName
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
          const profData = (profileRes.value as any)?.data || profileRes.value;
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
  useEffect(() => {
    const sA = parseInt(teamAScore, 10);
    const sB = parseInt(teamBScore, 10);

    if (!isNaN(sA) && !isNaN(sB)) {
      if (sA > sB) {
        setSelectedWinner('TEAM_A');
      } else if (sB > sA) {
        setSelectedWinner('TEAM_B');
      } else {
        setSelectedWinner('');
      }
    } else {
      setSelectedWinner('');
    }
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
    } catch (err: any) {
      setFormError(err?.response?.data?.message || err?.message || 'Failed to save club match.');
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

  return (
    <div className="p-4 sm:p-6 md:p-8 pb-28 md:pb-12 max-w-2xl mx-auto space-y-5 animate-in fade-in duration-300">
      {/* ── TOP HEADER BAR ── */}
      <div className="rounded-[22px] bg-card border border-border/80 shadow-xs px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => router.push(`/org/${orgUuid}/matches`)}
            className="w-9 h-9 rounded-xl bg-surface border border-border/80 hover:border-primary/40 text-foreground/75 hover:text-foreground flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
            title="Back to Club Matches"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-xl font-black text-foreground tracking-tight leading-tight">
                Record Match
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-primary/12 text-primary border border-primary/25">
                <span>{AVAILABLE_SPORTS_ICONS[clubSport] || '🏅'}</span>
                <span>{clubSport}</span>
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-muted-foreground font-medium truncate mt-0.5">
              Log friendly match scores for {org?.name || 'your club'}
            </p>
          </div>
        </div>

        <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 hidden sm:flex items-center justify-center text-primary shrink-0">
          <Trophy className="w-4 h-4" />
        </div>
      </div>

      {/* ── FORM BODY ── */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-3 rounded-[22px] bg-card border border-border/80">
          <Loader2 className="w-7 h-7 text-primary animate-spin" />
          <p className="text-xs font-semibold text-muted-foreground">Loading club roster...</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {members.length === 0 && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-medium flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                <div>
                  <span className="font-black">No club members yet.</span> Add athletes to your club
                  directory first so you can pick them for matches.
                </div>
              </div>
              <Link
                href={`/org/${orgUuid}/members`}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-white text-[11px] font-black shrink-0 hover:brightness-110 transition-all"
              >
                <Users className="w-3.5 h-3.5" />
                Add Members
              </Link>
            </div>
          )}

          {/* ── FORMAT & DATE CARD ── */}
          <div className="rounded-[22px] bg-card border border-border/80 shadow-xs p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Match Format
              </label>
              <div className="grid grid-cols-2 gap-1 bg-surface p-1 rounded-2xl border border-border/80">
                <button
                  type="button"
                  onClick={() => {
                    setMatchType('SINGLES');
                    setTeamAPlayer2('');
                    setTeamBPlayer2('');
                  }}
                  className={`py-2 rounded-xl text-xs font-black transition-all text-center cursor-pointer ${
                    matchType === 'SINGLES'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-foreground/65 hover:text-foreground'
                  }`}
                >
                  Singles
                </button>
                <button
                  type="button"
                  onClick={() => setMatchType('DOUBLES')}
                  className={`py-2 rounded-xl text-xs font-black transition-all text-center cursor-pointer ${
                    matchType === 'DOUBLES'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-foreground/65 hover:text-foreground'
                  }`}
                >
                  Doubles
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Calendar className="w-3 h-3" /> Match Date
              </label>
              <input
                type="date"
                value={matchDate}
                onChange={(e) => setMatchDate(e.target.value)}
                className="w-full h-[42px] bg-surface border border-border/80 rounded-2xl px-3.5 text-xs font-mono font-bold text-foreground focus:outline-none focus:border-primary transition-all"
              />
            </div>
          </div>

          {/* ── TEAM A & TEAM B MATCHUP CARDS ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* TEAM A */}
            <div
              className={`rounded-[22px] p-4 sm:p-5 border transition-all space-y-3.5 ${
                selectedWinner === 'TEAM_A'
                  ? 'bg-blue-500/8 dark:bg-blue-500/12 border-blue-500/45 ring-1 ring-blue-500/25'
                  : 'bg-card border-border/80 shadow-xs'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" /> Team A
                </span>
                {selectedWinner === 'TEAM_A' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                    <Crown className="w-3 h-3" /> Winner
                  </span>
                )}
              </div>

              <div className="space-y-2.5">
                <MemberSelector
                  label="Select Player 1..."
                  value={teamAPlayer1}
                  onChange={setTeamAPlayer1}
                  members={members}
                  disabledNames={[teamBPlayer1, teamBPlayer2, teamAPlayer2].filter(Boolean)}
                />

                {matchType === 'DOUBLES' && (
                  <MemberSelector
                    label="Select Player 2 (Partner)..."
                    value={teamAPlayer2}
                    onChange={setTeamAPlayer2}
                    members={members}
                    disabledNames={[teamAPlayer1, teamBPlayer1, teamBPlayer2].filter(Boolean)}
                  />
                )}
              </div>

              <div className="flex items-center justify-between bg-surface/90 p-2.5 pl-3.5 rounded-xl border border-border/80">
                <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                  Score
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="21"
                  value={teamAScore}
                  onChange={(e) => setTeamAScore(e.target.value)}
                  className="w-24 text-center py-1.5 px-2.5 rounded-xl bg-card border border-border text-base font-black font-mono text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                />
              </div>
            </div>

            {/* TEAM B */}
            <div
              className={`rounded-[22px] p-4 sm:p-5 border transition-all space-y-3.5 ${
                selectedWinner === 'TEAM_B'
                  ? 'bg-purple-500/8 dark:bg-purple-500/12 border-purple-500/45 ring-1 ring-purple-500/25'
                  : 'bg-card border-border/80 shadow-xs'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" /> Team B
                </span>
                {selectedWinner === 'TEAM_B' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                    <Crown className="w-3 h-3" /> Winner
                  </span>
                )}
              </div>

              <div className="space-y-2.5">
                <MemberSelector
                  label="Select Player 1..."
                  value={teamBPlayer1}
                  onChange={setTeamBPlayer1}
                  members={members}
                  disabledNames={[teamAPlayer1, teamAPlayer2, teamBPlayer2].filter(Boolean)}
                />

                {matchType === 'DOUBLES' && (
                  <MemberSelector
                    label="Select Player 2 (Partner)..."
                    value={teamBPlayer2}
                    onChange={setTeamBPlayer2}
                    members={members}
                    disabledNames={[teamAPlayer1, teamAPlayer2, teamBPlayer1].filter(Boolean)}
                  />
                )}
              </div>

              <div className="flex items-center justify-between bg-surface/90 p-2.5 pl-3.5 rounded-xl border border-border/80">
                <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                  Score
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  placeholder="18"
                  value={teamBScore}
                  onChange={(e) => setTeamBScore(e.target.value)}
                  className="w-24 text-center py-1.5 px-2.5 rounded-xl bg-card border border-border text-base font-black font-mono text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                />
              </div>
            </div>
          </div>

          {/* ── LIVE MATCH SUMMARY ── */}
          {teamAScore !== '' && teamBScore !== '' && (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-2 text-xs animate-in fade-in duration-200">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="font-bold text-foreground">
                  Final Score:{' '}
                  <strong className="font-mono text-primary text-sm">
                    {teamAScore} - {teamBScore}
                  </strong>
                </span>
              </div>
              {selectedWinner ? (
                <span className="font-black text-emerald-700 dark:text-emerald-400 uppercase tracking-wider text-[11px]">
                  Winner:{' '}
                  {selectedWinner === 'TEAM_A'
                    ? teamAPlayer1 || 'Team A'
                    : teamBPlayer1 || 'Team B'}
                </span>
              ) : (
                <span className="font-black text-muted-foreground uppercase tracking-wider text-[11px]">
                  Draw / Tie
                </span>
              )}
            </div>
          )}

          {/* ── ACTION BUTTONS ── */}
          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push(`/org/${orgUuid}/matches`)}
              className="w-1/3 py-3.5 rounded-2xl bg-card border border-border/80 text-xs font-bold text-foreground/75 hover:text-foreground hover:bg-surface transition-colors text-center cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="w-2/3 py-3.5 rounded-2xl bg-primary text-primary-foreground text-xs font-black tracking-wide hover:brightness-110 active:scale-[0.98] transition-all shadow-md shadow-primary/25 flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving Result...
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
