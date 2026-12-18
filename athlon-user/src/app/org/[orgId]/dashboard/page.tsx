'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useWorkspaceStore, Organization, WorkspaceType } from '@/lib/store/useWorkspaceStore';
import {
  Trophy,
  Users,
  CreditCard,
  Activity,
  Calendar,
  Settings,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  Building,
  MapPin,
  ClipboardList,
  GraduationCap,
  TrendingUp,
  Package,
  BarChart2,
  Video,
  Play,
  Radio,
  Sparkles,
  ArrowRight,
  Shield,
  Layers,
  Clock,
  CheckCircle2,
  SlidersHorizontal,
  UserCheck,
  Building2,
  Newspaper,
  AlertTriangle,
  Edit3,
  Trash2,
  IndianRupee,
  X,
  Crown,
  Medal,
  Flame,
  Star,
  Award,
  CalendarDays,
  Boxes,
  Tag,
  Lock,
  Zap,
  Vote,
  List,
  GalleryHorizontal,
} from 'lucide-react';

import HomeRoleHeader from '@/components/home/HomeRoleHeader';
import HomeIntroHero from '@/components/home/HomeIntroHero';
import { AppModeSwitcher } from '@/components/navigation/AppModeSwitcher';
import { useAthlonTheme } from '@/hooks/use-athlon-theme';
import { getThemeVideo } from '@/config/theme';
import { Athlon3DIcon, Athlon3DIconProps } from '@/components/common/Athlon3DIcon';
import { ClubFinanceService, FinanceSummary } from '@/lib/api/clubFinance';
import { OrganizationService, OrganizationMemberResponse } from '@/lib/api/organization';
import { ClubInventoryService, InventorySummary, ClubInventoryItem, AdjustStockPayload } from '@/lib/api/clubInventory';
import { OrganizerInventoryService, OrganizerInventorySummary } from '@/lib/api/organizerInventory';
import { TournamentService, Tournament, RegistrationService, Registration, RegistrationPlayer } from '@/lib/api/tournaments';
import { ClubMatchService, ClubMatch } from '@/lib/api/clubMatch';
import { ClubAttendanceService, AttendanceSummary } from '@/lib/api/clubAttendance';
import { UserService } from '@/lib/api/user';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { OrganizerRegistrationCard } from '@/components/organizer/OrganizerRegistrationCard';
import { useOrgRole } from '@/hooks/use-org-role';
import { usePermissions } from '@/hooks/use-permissions';
import { CoachService, CoachDashboardSummary, CoachSchedule, CoachTrainee } from '@/lib/api/coach';
import { VenueService, FacilityService, BookingService, VenueDto, FacilityDto, BookingDto } from '@/lib/api/venue';
import { CommunityService, CommunityResponse, SessionResponse, CommunityPoll } from '@/lib/api/community';
import { CommunitySessionCard } from '@/components/community/CommunitySessionCard';
import { CommunityPollCard } from '@/components/community/CommunityPollCard';

function getOrg3DIconType(name: string): Athlon3DIconProps['type'] {
  const n = name.toLowerCase();
  if (n.includes('tournament') || n.includes('event') || n.includes('cup') || n.includes('league')) return 'tournaments';
  if (n.includes('stream') || n.includes('broadcast') || n.includes('livestream') || (n.includes('live') && !n.includes('calendar') && !n.includes('score') && !n.includes('grid'))) return 'livestream';
  if (n.includes('post') || n.includes('blog') || n.includes('gallery') || n.includes('feed') || n.includes('media') || n.includes('article')) return 'posts';
  if (n.includes('admission') || n.includes('intake') || n.includes('enroll')) return 'registered';
  if (n.includes('trainee') || n.includes('student') || n.includes('pupil') || n.includes('client') || n.includes('athlete')) return 'students';
  if (n.includes('calendar') || n.includes('session') || n.includes('schedule') || n.includes('slot') || n.includes('timetable')) return 'schedule';
  if (n.includes('booking') || n.includes('reservation')) return 'bookings';
  if (n.includes('batch') || n.includes('group') || n.includes('squad') || n.includes('package') || n.includes('recurring') || n.includes('series')) return 'batches';
  if (n.includes('coach') || n.includes('trainer') || n.includes('instructor')) return 'coaches';
  if (n.includes('team') || n.includes('match') || n.includes('fixture') || n.includes('sparring')) return 'matches';
  if (n.includes('member') || n.includes('staff') || n.includes('user') || n.includes('roster')) return 'members';
  if (n.includes('attendance') || n.includes('check-in') || n.includes('roll')) return 'attendance';
  if (n.includes('expense') || n.includes('kitty') || n.includes('finance') || n.includes('fee') || n.includes('billing') || n.includes('payout') || n.includes('revenue') || n.includes('card') || n.includes('ledger')) return 'finances';
  if (n.includes('performance') || n.includes('telemetry') || n.includes('analytic') || n.includes('report') || n.includes('occupancy') || n.includes('stat') || n.includes('metric')) return 'performance';
  if (n.includes('block') || n.includes('maint') || n.includes('hold')) return 'blocks';
  if (n.includes('setup') || n.includes('console') || n.includes('officiat')) return 'setup';
  if (n.includes('umpire') || n.includes('referee')) return 'umpire';
  if (n.includes('leaderboard') || n.includes('rank') || n.includes('standing') || n.includes('result')) return 'rankings';
  if (n.includes('inventory') || n.includes('equipment') || n.includes('shuttle') || n.includes('gear')) return 'inventory';
  if (n.includes('pricing') || n.includes('rate') || n.includes('tariff') || n.includes('price')) return 'pricing';
  if (n.includes('centre') || n.includes('campus') || n.includes('branch')) return 'facilities';
  if (n.includes('facility') || n.includes('infrastructure') || n.includes('district') || n.includes('court') || n.includes('arena') || n.includes('map')) return 'facilities';
  if (n.includes('profile') || n.includes('venue profile')) return 'profile';
  if (n.includes('setting') || n.includes('config') || n.includes('preference')) return 'settings';
  if (n.includes('registration') || n.includes('register') || n.includes('approv') || n.includes('entry') || n.includes('pass')) return 'registered';
  if (n.includes('academ') || n.includes('club') || n.includes('community')) return 'academies';
  return 'home';
}

import { AcademyService, AcademyDashboardSummary } from '@/lib/api/academy';
import { AcademyStudentService } from '@/lib/api/academyStudent';
import { AcademyStaffService } from '@/lib/api/academyStaff';

const INVENTORY_CATEGORY_DATA: Record<string, { label: string; icon: string; bg: string }> = {
  SHUTTLES: { label: 'Shuttles & Tubes', icon: '🏸', bg: 'bg-blue-500/10 text-blue-500 border-blue-500/20' },
  BALLS: { label: 'Balls', icon: '⚽', bg: 'bg-amber-500/10 text-amber-500 border-amber-500/20' },
  RACQUETS: { label: 'Racquets & Paddles', icon: '🎾', bg: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' },
  APPAREL: { label: 'Bibs & Apparel', icon: '🎽', bg: 'bg-purple-500/10 text-purple-500 border-purple-500/20' },
  MEDICAL: { label: 'First Aid & Medical', icon: '⚕️', bg: 'bg-rose-500/10 text-rose-500 border-rose-500/20' },
  TRAINING_GEAR: { label: 'Training Cones & Ladders', icon: '🔺', bg: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' },
  NETS_POSTS: { label: 'Nets & Court Hardware', icon: '🥅', bg: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20' },
  OTHER: { label: 'Other Supplies', icon: '📦', bg: 'bg-slate-500/10 text-slate-500 border-slate-500/20' },
};

function ClubInventoryAlertCard({
  item,
  orgId,
}: {
  item: any;
  orgId: string;
}) {
  const catObj = INVENTORY_CATEGORY_DATA[item.category] || {
    label: item.category || 'Supplies',
    icon: '🏸',
    bg: 'bg-primary/10 text-primary border-primary/20',
  };

  const isOutOfStock = item.status === 'OUT_OF_STOCK' || item.quantity <= 0;
  const isLowStock = (item.status === 'LOW_STOCK' || item.quantity <= (item.minThreshold || 2)) && !isOutOfStock;
  const safeMax = Math.max((item.minThreshold || 2) * 2.5, 10);
  const fillPct = Math.min(100, Math.max(isOutOfStock ? 0 : 8, (item.quantity / safeMax) * 100));

  return (
    <Link
      href={`/org/${orgId}/inventory`}
      className="group block p-3.5 sm:p-4 rounded-[20px] border shadow-xs hover:shadow-md transition-all duration-200"
      style={{
        backgroundColor: 'var(--athlon-card)',
        borderColor: isOutOfStock
          ? 'rgba(244, 63, 94, 0.35)'
          : 'var(--athlon-border)',
      }}
    >
      <div className="space-y-3">
        {/* Top Row: Icon, Name + Meta, Stock Count */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border ${isOutOfStock
                  ? 'bg-rose-500/10 border-rose-500/25'
                  : 'bg-amber-500/10 border-amber-500/25'
                }`}
            >
              {catObj.icon}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-black text-sm text-foreground group-hover:text-primary transition-colors tracking-tight truncate">
                  {item.itemName}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider shrink-0 border ${isOutOfStock
                      ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25'
                      : 'bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25'
                    }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${isOutOfStock ? 'bg-rose-500 animate-ping' : 'bg-amber-500 animate-pulse'
                      }`}
                  />
                  {isOutOfStock ? 'Out' : isLowStock ? 'Low' : 'OK'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 mt-0.5 text-[11px] font-medium text-muted-foreground truncate">
                <span className="truncate">{catObj.label}</span>
                {item.location && (
                  <>
                    <span className="opacity-40">•</span>
                    <span className="inline-flex items-center gap-0.5 truncate">
                      <MapPin className="w-2.5 h-2.5 shrink-0 text-primary" />
                      <span className="truncate max-w-[90px]">{item.location}</span>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right-aligned Stock Count */}
          <div className="text-right shrink-0">
            <div
              className={`text-xl font-black font-mono leading-none ${isOutOfStock
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-amber-600 dark:text-amber-400'
                }`}
            >
              {item.quantity}
            </div>
            <div className="text-[9.5px] font-bold uppercase tracking-wider text-muted-foreground mt-0.5">
              {item.unit || 'Pieces'}
            </div>
          </div>
        </div>

        {/* Stock Level Progress Strip */}
        <div className="space-y-1.5">
          <div className="h-1.5 w-full rounded-full bg-surface overflow-hidden border border-border/50">
            <div
              className={`h-full rounded-full transition-all duration-500 ${isOutOfStock ? 'bg-rose-500 w-0' : 'bg-amber-500'
                }`}
              style={{ width: `${fillPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[10.5px] font-mono font-semibold text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <AlertTriangle
                className={`w-3 h-3 shrink-0 ${isOutOfStock ? 'text-rose-500' : 'text-amber-500'
                  }`}
              />
              <span>
                Min ≤ {item.minThreshold} {item.unit || 'Pieces'}
              </span>
            </span>
            {item.unitCost != null && (
              <span className="text-foreground/75 font-bold">
                ₹{Number(item.unitCost).toLocaleString('en-IN')} / {item.unit || 'Piece'}
              </span>
            )}
          </div>
        </div>

        {/* Compact Restock Footer */}
        <div className="flex items-center justify-between pt-2.5 border-t border-border/60">
          <span className="text-[11px] font-black uppercase tracking-wider text-primary">
            Restock in Inventory
          </span>
          <span className="w-6 h-6 rounded-full bg-primary/12 group-hover:bg-primary group-hover:text-primary-foreground text-primary flex items-center justify-center transition-all duration-200 group-hover:translate-x-0.5">
            <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

function ClubLeaderboardPodiumCard({
  topThree,
  orgId,
  loading,
}: {
  topThree: {
    memberUuid: string;
    fullName: string;
    photo?: string;
    matchesPlayed: number;
    wins: number;
    losses: number;
    winRate: number;
    points: number;
  }[];
  orgId: string;
  loading?: boolean;
}) {
  return (
    <div
      className="p-4 sm:p-5 rounded-[24px] border shadow-sm space-y-4 relative overflow-hidden transition-all duration-300 hover:shadow-md group"
      style={{
        backgroundColor: 'var(--athlon-card)',
        borderColor: 'var(--athlon-border)',
      }}
    >
      {/* Card Header */}
      <div className="flex items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-primary/12 border border-primary/25 flex items-center justify-center text-primary shrink-0">
            <Trophy className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0 flex flex-col justify-center">
            <h3 className="text-xs sm:text-sm font-black text-foreground uppercase tracking-wider leading-tight truncate">
              All-Time Top 3
            </h3>
            <span className="text-[10px] font-bold uppercase tracking-widest text-primary leading-tight mt-0.5">
              Podium
            </span>
          </div>
        </div>

        <Link
          href={`/org/${orgId}/leaderboard`}
          className="px-3 py-1.5 rounded-full bg-primary/10 hover:bg-primary hover:text-primary-foreground border border-primary/25 text-[10px] font-black uppercase tracking-wider text-primary transition-all flex items-center gap-1 shrink-0 active:scale-95"
        >
          <span>Full Ladder</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Podium Display Arena */}
      {loading ? (
        <div className="h-32 bg-surface/50 rounded-2xl border border-foreground/5 animate-pulse" />
      ) : topThree.length === 0 ? (
        <div className="py-8 text-center space-y-2.5 border border-dashed rounded-2xl" style={{ borderColor: 'var(--athlon-border)' }}>
          <Medal className="w-8 h-8 text-primary/40 mx-auto" />
          <p className="text-xs font-bold text-foreground/70">No recorded club matches yet</p>
          <Link href={`/org/${orgId}/matches`} className="text-[11px] font-bold text-primary hover:underline inline-block">
            Record First Match &rarr;
          </Link>
        </div>
      ) : (
        <div className="relative z-10 pt-5 pb-1">
          {/* Stepped 3-Column Podium Grid */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 items-end">
            {/* 🥈 2nd Place (Silver) */}
            {topThree[1] ? (
              <Link
                href={`/org/${orgId}/leaderboard`}
                className="flex flex-col items-center group/card transition-all duration-300 hover:-translate-y-1"
              >
                {/* Silver Avatar & Silver Crown */}
                <div className="relative mb-2 flex flex-col items-center">
                  <Crown
                    className="w-4 h-4 text-slate-400 fill-slate-300 absolute -top-3.5 left-1/2 -translate-x-1/2 animate-bounce drop-shadow-[0_0_8px_rgba(203,213,225,0.7)]"
                    style={{ animationDelay: '0.15s' }}
                  />
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-surface border-2 border-slate-300 shadow-[0_0_15px_rgba(203,213,225,0.25)] flex items-center justify-center overflow-hidden group-hover/card:scale-105 transition-transform">
                    {topThree[1].photo ? (
                      <img
                        src={UserService.getPhotoUrl(topThree[1].photo)}
                        alt={topThree[1].fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-sm font-black text-slate-400">
                        {topThree[1].fullName.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <span className="absolute -bottom-2 bg-gradient-to-r from-slate-200 to-slate-400 text-slate-900 text-[8.5px] font-black px-2 py-0.5 rounded-full shadow-md border border-white/40 leading-none">
                    2ND
                  </span>
                </div>

                {/* Silver Pedestal Box */}
                <div className="w-full pt-3.5 pb-2.5 px-2 rounded-2xl bg-gradient-to-b from-slate-400/10 via-surface/60 to-surface border border-slate-400/25 flex flex-col items-center text-center space-y-0.5 group-hover/card:border-primary/50 shadow-sm transition-colors">
                  <span className="text-[11px] font-black text-foreground truncate w-full group-hover/card:text-primary transition-colors">
                    {topThree[1].fullName}
                  </span>
                  <div className="font-mono text-xs font-black text-slate-400 group-hover/card:text-primary/90 flex items-baseline gap-0.5 transition-colors">
                    <span>{topThree[1].points}</span>
                    <span className="text-[8px] font-bold uppercase text-foreground/40">pts</span>
                  </div>
                  {topThree[1].matchesPlayed > 0 && (
                    <span className="text-[8.5px] font-bold text-foreground/40 font-mono">
                      {topThree[1].wins}W • {topThree[1].winRate}%
                    </span>
                  )}
                </div>
              </Link>
            ) : (
              <div className="h-28 rounded-2xl border border-dashed border-foreground/10 flex flex-col items-center justify-center text-[10px] text-foreground/30 font-bold p-2 text-center">
                <span>🥈 2nd Place</span>
              </div>
            )}

            {/* 🥇 1st Place (Gold Champion - Center Elevated) */}
            {topThree[0] ? (
              <Link
                href={`/org/${orgId}/leaderboard`}
                className="flex flex-col items-center group/card transition-all duration-300 hover:-translate-y-1.5 -translate-y-1.5"
              >
                {/* Gold Crown & Avatar */}
                <div className="relative mb-2.5 flex flex-col items-center">
                  <Crown className="w-5 h-5 text-amber-400 fill-amber-400 absolute -top-4.5 left-1/2 -translate-x-1/2 animate-bounce drop-shadow-[0_0_10px_rgba(251,191,36,0.8)]" />
                  <div
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-surface border-2 border-amber-400 flex items-center justify-center overflow-hidden group-hover/card:scale-105 transition-transform"
                    style={{
                      boxShadow: '0 0 20px rgba(251,191,36,0.35)',
                    }}
                  >
                    {topThree[0].photo ? (
                      <img
                        src={UserService.getPhotoUrl(topThree[0].photo)}
                        alt={topThree[0].fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-base font-black text-amber-400">
                        {topThree[0].fullName.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <span className="absolute -bottom-2 bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 text-black text-[9px] font-black px-2.5 py-0.5 rounded-full shadow-md border border-amber-200/50 leading-none">
                    1ST
                  </span>
                </div>

                {/* Champion Pedestal Box */}
                <div className="w-full pt-4 pb-3 px-2 rounded-2xl bg-gradient-to-b from-primary/20 via-primary/10 to-surface border border-primary/40 flex flex-col items-center text-center space-y-0.5 group-hover/card:border-primary shadow-md transition-all">
                  <span className="text-xs font-black text-foreground truncate w-full group-hover/card:text-primary transition-colors">
                    {topThree[0].fullName}
                  </span>
                  <div className="font-mono text-sm font-black text-primary flex items-baseline gap-0.5">
                    <span>{topThree[0].points}</span>
                    <span className="text-[9px] font-bold uppercase text-primary/70">pts</span>
                  </div>
                  {topThree[0].matchesPlayed > 0 && (
                    <span className="text-[9px] font-extrabold text-primary font-mono">
                      {topThree[0].wins}W • {topThree[0].winRate}% Win
                    </span>
                  )}
                </div>
              </Link>
            ) : (
              <div className="h-32 rounded-2xl border border-dashed border-foreground/10 flex flex-col items-center justify-center text-[10px] text-foreground/30 font-bold p-2 text-center">
                <span>🥇 Champion</span>
              </div>
            )}

            {/* 🥉 3rd Place (Bronze) */}
            {topThree[2] ? (
              <Link
                href={`/org/${orgId}/leaderboard`}
                className="flex flex-col items-center group/card transition-all duration-300 hover:-translate-y-1"
              >
                {/* Bronze Avatar & Bronze Crown */}
                <div className="relative mb-2 flex flex-col items-center">
                  <Crown
                    className="w-4 h-4 text-amber-700 fill-amber-700 absolute -top-3.5 left-1/2 -translate-x-1/2 animate-bounce drop-shadow-[0_0_8px_rgba(180,83,9,0.7)]"
                    style={{ animationDelay: '0.3s' }}
                  />
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-surface border-2 border-amber-700/80 shadow-[0_0_15px_rgba(180,83,9,0.25)] flex items-center justify-center overflow-hidden group-hover/card:scale-105 transition-transform">
                    {topThree[2].photo ? (
                      <img
                        src={UserService.getPhotoUrl(topThree[2].photo)}
                        alt={topThree[2].fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-sm font-black text-amber-700">
                        {topThree[2].fullName.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <span className="absolute -bottom-2 bg-gradient-to-r from-amber-600 to-amber-800 text-white text-[8.5px] font-black px-2 py-0.5 rounded-full shadow-md border border-amber-500/40 leading-none">
                    3RD
                  </span>
                </div>

                {/* Bronze Pedestal Box */}
                <div className="w-full pt-3.5 pb-2.5 px-2 rounded-2xl bg-gradient-to-b from-amber-700/10 via-surface/60 to-surface border border-amber-700/25 flex flex-col items-center text-center space-y-0.5 group-hover/card:border-primary/50 shadow-sm transition-colors">
                  <span className="text-[11px] font-black text-foreground truncate w-full group-hover/card:text-primary transition-colors">
                    {topThree[2].fullName}
                  </span>
                  <div className="font-mono text-xs font-black text-amber-700 dark:text-amber-500 group-hover/card:text-primary/90 flex items-baseline gap-0.5 transition-colors">
                    <span>{topThree[2].points}</span>
                    <span className="text-[8px] font-bold uppercase text-foreground/40">pts</span>
                  </div>
                  {topThree[2].matchesPlayed > 0 && (
                    <span className="text-[8.5px] font-bold text-foreground/40 font-mono">
                      {topThree[2].wins}W • {topThree[2].winRate}%
                    </span>
                  )}
                </div>
              </Link>
            ) : (
              <div className="h-28 rounded-2xl border border-dashed border-foreground/10 flex flex-col items-center justify-center text-[10px] text-foreground/30 font-bold p-2 text-center">
                <span>🥉 3rd Place</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function CoachScheduleCard({
  session,
  orgId,
  onCheckIn,
}: {
  session: CoachSchedule;
  orgId: string;
  onCheckIn?: (sessionUuid: string) => void;
}) {
  const isDone = session.isCheckedIn || session.status === 'COMPLETED';

  return (
    <div
      className="p-4 sm:p-5 rounded-2xl border transition-all duration-300 hover:shadow-xl hover:-translate-y-1 relative overflow-hidden flex flex-col justify-between group"
      style={{
        backgroundColor: 'var(--athlon-card)',
        borderColor: 'var(--athlon-border)',
      }}
    >
      <div className="h-1 w-full bg-gradient-to-r from-primary/60 via-primary to-primary/30 absolute top-0 left-0 right-0" />
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20">
            <Clock className="w-2.5 h-2.5" />
            <span>{session.timeSlot}</span>
          </span>
          <span
            className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${isDone
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
              : 'bg-primary/15 text-primary border-primary/30'
              }`}
          >
            {isDone ? '✓ Checked In' : session.status}
          </span>
        </div>

        <div>
          <h4 className="font-black text-sm text-foreground group-hover:text-primary transition-colors tracking-tight line-clamp-1">
            {session.focusArea || session.packageName || 'Training Drill & Sparring'}
          </h4>
          <p className="text-[11px] font-semibold text-foreground/60 flex items-center gap-1.5 mt-0.5">
            <UserCheck className="w-3 h-3 text-primary" />
            <span>{session.traineeName}</span>
          </p>
        </div>

        <div
          className="p-2.5 rounded-xl bg-surface border flex items-center justify-between text-[10px] font-bold text-foreground/70"
          style={{ borderColor: 'var(--athlon-border)' }}
        >
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3 text-primary" />
            <span className="truncate max-w-[140px]">{session.venue || session.court || 'Main Court'}</span>
          </span>
          <span className="text-primary font-bold">
            {isDone ? 'In Progress' : 'Scheduled'}
          </span>
        </div>
      </div>

      <div
        className="pt-3 mt-1 border-t flex items-center justify-between text-xs font-black text-primary"
        style={{ borderColor: 'var(--athlon-border)' }}
      >
        {!isDone ? (
          <button
            onClick={() => onCheckIn?.(session.sessionUuid)}
            className="px-2.5 py-1 rounded-lg bg-primary/10 hover:bg-primary hover:text-black transition-all flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider"
          >
            <CheckCircle2 className="w-3 h-3" />
            <span>Check In</span>
          </button>
        ) : (
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Live Session
          </span>
        )}
        <Link href={`/org/${orgId}/batches`} className="text-[10px] text-foreground/40 hover:text-primary transition-colors font-semibold uppercase">
          Details &rarr;
        </Link>
      </div>
    </div>
  );
}

function CoachTraineeCard({
  trainee,
  orgId,
}: {
  trainee: CoachTrainee;
  orgId: string;
}) {
  const isActive = trainee.status === 'ACTIVE';

  return (
    <div
      className="p-4 sm:p-5 rounded-2xl border transition-all duration-300 hover:shadow-xl hover:-translate-y-1 relative overflow-hidden flex flex-col justify-between group"
      style={{
        backgroundColor: 'var(--athlon-card)',
        borderColor: 'var(--athlon-border)',
      }}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/30 flex items-center justify-center font-black text-sm text-primary shadow-sm">
              {trainee.fullName ? trainee.fullName.charAt(0).toUpperCase() : 'T'}
            </div>
            <div>
              <h4 className="font-black text-sm text-foreground group-hover:text-primary transition-colors tracking-tight line-clamp-1">
                {trainee.fullName}
              </h4>
              <span className="text-[10px] font-bold text-foreground/50 uppercase tracking-wider">
                {trainee.skillLevel || 'Beginner'}
              </span>
            </div>
          </div>

          <span
            className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border shrink-0 ${isActive
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
              : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
              }`}
          >
            {isActive ? '● Active' : `● ${trainee.status}`}
          </span>
        </div>

        <div
          className="p-2.5 rounded-xl bg-surface border space-y-1"
          style={{ borderColor: 'var(--athlon-border)' }}
        >
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="text-foreground/50 font-semibold">Plan / Tier:</span>
            <span className="font-bold text-foreground truncate max-w-[150px]">{trainee.packageName || 'Personal Coaching'}</span>
          </div>
          <div className="flex items-center justify-between text-[10.5px]">
            <span className="text-foreground/50 font-semibold">Attendance:</span>
            <span className="font-mono font-bold text-primary">{trainee.attendanceRate ?? 100}%</span>
          </div>
        </div>
      </div>

      <div
        className="pt-3 mt-1 border-t flex items-center justify-between text-xs font-black text-primary"
        style={{ borderColor: 'var(--athlon-border)' }}
      >
        <Link href={`/org/${orgId}/students`} className="hover:underline flex items-center gap-1">
          <span>Student Profile</span>
          <ChevronRight className="w-3 h-3" />
        </Link>
        <span className="text-[10px] text-foreground/40 font-semibold">
          {trainee.enrollmentDate ? `Enrolled ${trainee.enrollmentDate}` : 'Enrolled'}
        </span>
      </div>
    </div>
  );
}

function CoachCredentialsCard({
  coachProfile,
  orgId,
}: {
  coachProfile: {
    experienceYears: number;
    certifications: string[];
    specializations: string[];
    playingAchievements: string;
    sport: string;
  };
  orgId: string;
}) {
  return (
    <div
      className="p-5 sm:p-6 rounded-[28px] border relative overflow-hidden space-y-4 shadow-xl group"
      style={{
        backgroundColor: 'var(--athlon-card)',
        borderColor: 'var(--athlon-border)',
      }}
    >
      <div className="h-1 w-full bg-gradient-to-r from-primary/60 via-primary to-primary/30 absolute top-0 left-0 right-0" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-foreground/5 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-primary/5 border border-primary/30 flex items-center justify-center text-xl text-primary shrink-0 shadow-inner">
            🎓
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-black text-base text-foreground tracking-tight">
                Coach Credentials & Experience
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-primary/15 text-primary border border-primary/25">
                {coachProfile.sport}
              </span>
            </div>
            <p className="text-xs text-foreground/50 font-medium mt-0.5">
              Federated coaching qualifications, technical focus, and sports pedigree
            </p>
          </div>
        </div>

        <Link
          href={`/org/${orgId}/settings?tab=profile`}
          className="text-xs font-bold px-4 py-2 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 transition-all text-center self-start sm:self-auto shrink-0"
        >
          Edit Credentials
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Experience Metric */}
        <div
          className="p-3.5 rounded-2xl bg-surface border space-y-1"
          style={{ borderColor: 'var(--athlon-border)' }}
        >
          <span className="text-[10px] font-black uppercase tracking-wider text-foreground/50">
            Coaching Tenure
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-black text-primary font-mono">{coachProfile.experienceYears}+</span>
            <span className="text-xs font-extrabold uppercase tracking-wider text-foreground/70">Years Active</span>
          </div>
        </div>

        {/* Certifications Metric */}
        <div
          className="p-3.5 rounded-2xl bg-surface border space-y-1.5 md:col-span-2"
          style={{ borderColor: 'var(--athlon-border)' }}
        >
          <span className="text-[10px] font-black uppercase tracking-wider text-foreground/50">
            Certifications & Licenses
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {coachProfile.certifications.map((c) => (
              <span
                key={c}
                className="text-[10px] font-bold px-2.5 py-0.5 rounded-lg bg-primary/15 text-primary border border-primary/30"
              >
                🏅 {c}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Specializations & Highlights */}
      <div className="space-y-2 pt-1">
        <span className="text-[10px] font-black uppercase tracking-wider text-foreground/50">
          Core Specializations & Tactics
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          {coachProfile.specializations.map((s) => (
            <span
              key={s}
              className="text-[10.5px] font-semibold px-2.5 py-1 rounded-xl bg-foreground/5 border border-foreground/10 text-foreground/80"
            >
              🎯 {s}
            </span>
          ))}
        </div>
      </div>

      {coachProfile.playingAchievements && (
        <div className="p-3 rounded-xl bg-primary/5 border border-primary/15 text-xs text-foreground/80 italic">
          &ldquo;{coachProfile.playingAchievements}&rdquo;
        </div>
      )}
    </div>
  );
}



export default function OrganizationDashboard() {
  const params = useParams();
  const router = useRouter();
  const orgId = (params?.orgId as string) || '';
  const { getActiveOrganization, organizations, addOrganization, setActiveWorkspace } = useWorkspaceStore();
  const { themeKey } = useAthlonTheme();
  const backgroundVideo = getThemeVideo(themeKey);

  const orgFromStore = getActiveOrganization() || organizations.find((o) => o.id === orgId);
  const [fetchedOrg, setFetchedOrg] = useState<Organization | null>(null);

  useEffect(() => {
    if (!orgId) return;
    const existing = organizations.find((o) => o.id === orgId);
    if (!existing && !fetchedOrg) {
      OrganizationService.getById(orgId)
        .then((res: any) => {
          const data = res?.data || res;
          if (data && (data.organizationUuid || data.uuid || data.id || data.name)) {
            const orgObj: Organization = {
              id: data.organizationUuid || data.uuid || String(data.id || orgId),
              name: data.name || 'Workspace',
              type: (data.type as any) || 'ORGANIZER',
              logo: data.logo ? OrganizationService.getLogoUrl(data.logo) : undefined,
              role: data.role || 'ADMIN',
            };
            setFetchedOrg(orgObj);
            addOrganization(orgObj);
            setActiveWorkspace(orgObj.id);
          }
        })
        .catch((err) => console.warn('Could not fetch org in dashboard:', err));
    }
  }, [orgId, organizations, fetchedOrg, addOrganization, setActiveWorkspace]);

  const org: Organization = orgFromStore || fetchedOrg || {
    id: orgId,
    name: 'Workspace',
    type: 'ORGANIZER' as WorkspaceType,
    role: 'ADMIN',
  };
  const { role, isAdmin, isCoach, isMember, canManage } = useOrgRole(org.id);
  const { canAccessModule } = usePermissions(org.id);
  const [videoCompleted, setVideoCompleted] = useState(false);

  const [financeSummary, setFinanceSummary] = useState<FinanceSummary | null>(null);
  const [members, setMembers] = useState<OrganizationMemberResponse[]>([]);
  const [studentsCount, setStudentsCount] = useState<number>(0);
  const [coachesCount, setCoachesCount] = useState<number>(0);
  const [academyStaffCount, setAcademyStaffCount] = useState<number>(0);
  const [inventorySummary, setInventorySummary] = useState<InventorySummary | null>(null);
  const [organizerInventorySummary, setOrganizerInventorySummary] = useState<OrganizerInventorySummary | null>(null);
  const [inventoryItems, setInventoryItems] = useState<ClubInventoryItem[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [clubMatches, setClubMatches] = useState<ClubMatch[]>([]);
  const [academyDashboard, setAcademyDashboard] = useState<AcademyDashboardSummary | null>(null);
  const [coachDashboard, setCoachDashboard] = useState<CoachDashboardSummary | null>(null);
  const [coachSchedules, setCoachSchedules] = useState<CoachSchedule[]>([]);
  const [coachTrainees, setCoachTrainees] = useState<CoachTrainee[]>([]);
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [selectedCampusFilter, setSelectedCampusFilter] = useState('ALL');
  const [selectedSportFilter, setSelectedSportFilter] = useState('ALL');

  const { userId: authUserId } = useAuthStore();
  const currentUserId = authUserId || 1;

  const [registrations, setRegistrations] = useState<Array<Registration & { tournamentName?: string; tournamentUuid?: string; sport?: string }>>([]);
  const [playerPhotos, setPlayerPhotos] = useState<Record<string, string>>({});
  const [selectedRegFilter, setSelectedRegFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'PAID' | 'UNPAID' | 'REJECTED'>('ALL');
  const [selectedRegTournament, setSelectedRegTournament] = useState<string>('ALL');
  const [regViewMode, setRegViewMode] = useState<'slide' | 'list'>('slide');
  const [previewPhotoData, setPreviewPhotoData] = useState<{
    url: string;
    playerName: string;
    teamName: string;
    phone?: string;
    regUuid: string;
    status: string;
  } | null>(null);

  const loadRegistrationsForTournaments = async (tournList: Tournament[]) => {
    try {
      const regPromises = tournList.map(async (t) => {
        const tId = t.tournamentId || (t as any).id;
        if (!tId) return [];
        try {
          const list = await RegistrationService.getByTournament(Number(tId));
          const resData = (list as any)?.data || list;
          const validList: Registration[] = Array.isArray(resData) ? resData : [];
          return validList.map((r) => ({
            ...r,
            tournamentName: (t as any).tournamentName || t.name,
            tournamentUuid: t.tournamentUuid,
            sport: t.sport,
          }));
        } catch {
          return [];
        }
      });

      const results = await Promise.all(regPromises);
      const flattened = results.flat();
      setRegistrations(flattened);

      // Background lookup player photos
      const phonesToFetch = new Set<string>();
      flattened.forEach((r) => {
        r.players?.forEach((p: RegistrationPlayer) => {
          if (p.phoneNumber) {
            const clean = p.phoneNumber.replace(/\D/g, '');
            if (clean.length >= 10) phonesToFetch.add(clean.slice(-10));
          }
        });
      });

      const photoMap: Record<string, string> = {};
      const fetchPhotoPromises = Array.from(phonesToFetch).map(async (phone) => {
        try {
          const u = await UserService.getUserByPhone(phone);
          const userData = (u as any)?.data || u;
          if (userData && (userData.photo || userData.avatar || userData.profilePic)) {
            const pic = userData.photo || userData.avatar || userData.profilePic;
            photoMap[phone] = pic.startsWith('http') || pic.startsWith('data:') ? pic : UserService.getPhotoUrl(pic);
          }
        } catch {
          // Ignore
        }
      });
      await Promise.allSettled(fetchPhotoPromises);
      setPlayerPhotos((prev) => ({ ...prev, ...photoMap }));
    } catch (err) {
      console.error('Failed to load tournament registrations', err);
    }
  };

  const handleApproveRegistration = async (regUuid: string) => {
    try {
      await RegistrationService.updateStatus(regUuid, 'APPROVED', Number(currentUserId));
      setRegistrations((prev) =>
        prev.map((r) => (r.registrationUuid === regUuid || r.uuid === regUuid ? { ...r, status: 'APPROVED' } : r))
      );
      setToastMessage('Registration approved successfully!');
      setTimeout(() => setToastMessage(null), 3000);
    } catch (error) {
      console.error('Failed to approve registration', error);
      setToastMessage('Failed to approve registration');
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  const handleRejectRegistration = async (regUuid: string) => {
    try {
      await RegistrationService.updateStatus(regUuid, 'REJECTED', Number(currentUserId));
      setRegistrations((prev) =>
        prev.map((r) => (r.registrationUuid === regUuid || r.uuid === regUuid ? { ...r, status: 'REJECTED' } : r))
      );
      setToastMessage('Registration rejected');
      setTimeout(() => setToastMessage(null), 3000);
    } catch (error) {
      console.error('Failed to reject registration', error);
      setToastMessage('Failed to reject registration');
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  const handlePaymentUpdate = async (regUuid: string, newStatus: 'PAID' | 'PENDING') => {
    try {
      await RegistrationService.updatePaymentStatus(regUuid, newStatus, Number(currentUserId));
      setRegistrations((prev) =>
        prev.map((r) => (r.registrationUuid === regUuid || r.uuid === regUuid ? { ...r, paymentStatus: newStatus } : r))
      );
      setToastMessage(`Payment status updated to ${newStatus}`);
      setTimeout(() => setToastMessage(null), 3000);
    } catch (error) {
      console.error('Failed to update payment status', error);
      setToastMessage('Failed to update payment status');
      setTimeout(() => setToastMessage(null), 3000);
    }
  };

  const registrationTournaments = useMemo(() => {
    const map = new Map<string, { key: string; name: string; count: number }>();
    registrations.forEach((r) => {
      const key = r.tournamentUuid || r.tournamentName || 'unknown';
      const name = r.tournamentName || 'Tournament';
      if (!map.has(key)) {
        map.set(key, { key, name, count: 0 });
      }
      map.get(key)!.count += 1;
    });
    return Array.from(map.values());
  }, [registrations]);

  const tournamentScopedRegistrations = useMemo(() => {
    if (selectedRegTournament === 'ALL') return registrations;
    return registrations.filter((r) => {
      const key = r.tournamentUuid || r.tournamentName || 'unknown';
      return key === selectedRegTournament;
    });
  }, [registrations, selectedRegTournament]);

  const filteredRegistrations = useMemo(() => {
    return tournamentScopedRegistrations.filter((r) => {
      if (selectedRegFilter === 'ALL') return true;
      if (selectedRegFilter === 'PENDING') return r.status === 'PENDING';
      if (selectedRegFilter === 'APPROVED') return r.status === 'APPROVED';
      if (selectedRegFilter === 'PAID') return r.paymentStatus === 'PAID';
      if (selectedRegFilter === 'UNPAID') return r.paymentStatus !== 'PAID';
      if (selectedRegFilter === 'REJECTED') return r.status === 'REJECTED';
      return true;
    });
  }, [tournamentScopedRegistrations, selectedRegFilter]);

  const [coachProfile, setCoachProfile] = useState<{
    experienceYears: number;
    certifications: string[];
    specializations: string[];
    playingAchievements: string;
    sport: string;
  }>({
    experienceYears: 6,
    certifications: ['BWF Level 1 Coach', 'NIS Certified'],
    specializations: ['Singles Tactics', 'Footwork & Agility'],
    playingAchievements: 'State Championship Medalist',
    sport: 'Badminton',
  });

  const [venueData, setVenueData] = useState<VenueDto | null>(null);
  const [venueFacilities, setVenueFacilities] = useState<FacilityDto[]>([]);
  const [venueBookings, setVenueBookings] = useState<BookingDto[]>([]);
  const [venueTotalRevenue, setVenueTotalRevenue] = useState<number>(0);
  const [todayAttendanceSummary, setTodayAttendanceSummary] = useState<AttendanceSummary | null>(null);

  const [communityDetails, setCommunityDetails] = useState<CommunityResponse | null>(null);
  const [communitySessions, setCommunitySessions] = useState<SessionResponse[]>([]);
  const [communityPolls, setCommunityPolls] = useState<CommunityPoll[]>([]);
  const [loadingCommunityData, setLoadingCommunityData] = useState(false);

  const loadCommunityData = async (targetId?: string) => {
    const cId = targetId || org?.id || orgId;
    if (!cId) return;
    try {
      setLoadingCommunityData(true);
      const [sessRes, pollRes] = await Promise.allSettled([
        CommunityService.getSessions(cId),
        CommunityService.getPolls(cId),
      ]);
      if (sessRes.status === 'fulfilled') {
        const data = (sessRes.value as any)?.data || sessRes.value;
        setCommunitySessions(Array.isArray(data) ? data : []);
      }
      if (pollRes.status === 'fulfilled') {
        const data = (pollRes.value as any)?.data || pollRes.value;
        setCommunityPolls(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load community dashboard data:', err);
    } finally {
      setLoadingCommunityData(false);
    }
  };

  const handleCommunitySessionRsvp = async (sessionUuid: string, status: 'GOING' | 'NOT_GOING') => {
    try {
      await CommunityService.rsvpSession(sessionUuid, { status });
      const cId = org?.id || orgId;
      if (cId) {
        const res = await CommunityService.getSessions(cId);
        const data = (res as any)?.data || res;
        setCommunitySessions(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to RSVP session:', err);
    }
  };

  const handleCommunityPollVote = async (pollId: number, optionId: number) => {
    try {
      await CommunityService.votePoll(pollId, [optionId]);
      const cId = org?.id || orgId;
      if (cId) {
        const res = await CommunityService.getPolls(cId);
        const data = (res as any)?.data || res;
        setCommunityPolls(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to vote in community poll:', err);
    }
  };

  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [isUpgradingCommunity, setIsUpgradingCommunity] = useState(false);

  const handleUpgradeToPro = async () => {
    try {
      setIsUpgradingCommunity(true);
      const targetOrgId = org?.id || orgId;
      if (!targetOrgId) return;
      const res = await CommunityService.updatePlan(targetOrgId, 'COMMUNITY_PRO');
      const updated = (res as any)?.data || res;
      setCommunityDetails(updated);
      setIsUpgradeModalOpen(false);
      setToastMessage('🎉 Successfully upgraded to Community PRO Workspace!');
      setTimeout(() => setToastMessage(null), 4000);
    } catch (err: any) {
      console.error('Failed to upgrade community plan:', err);
      setToastMessage(err?.response?.data?.message || 'Failed to upgrade plan. Please try again.');
      setTimeout(() => setToastMessage(null), 4000);
    } finally {
      setIsUpgradingCommunity(false);
    }
  };

  const handleDowngradeToFree = async () => {
    try {
      setIsUpgradingCommunity(true);
      const targetOrgId = org?.id || orgId;
      if (!targetOrgId) return;
      const res = await CommunityService.updatePlan(targetOrgId, 'COMMUNITY_FREE');
      const updated = (res as any)?.data || res;
      setCommunityDetails(updated);
      setIsUpgradeModalOpen(false);
      setToastMessage('Switched to Community Free Tier.');
      setTimeout(() => setToastMessage(null), 4000);
    } catch (err: any) {
      console.error('Failed to update plan:', err);
      setToastMessage(err?.response?.data?.message || 'Failed to update plan. Please try again.');
      setTimeout(() => setToastMessage(null), 4000);
    } finally {
      setIsUpgradingCommunity(false);
    }
  };

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleCheckInSession = async (sessionUuid: string) => {
    try {
      const res = await CoachService.checkInSchedule(sessionUuid);
      const updatedSchedule = (res as any)?.data || res;
      if (updatedSchedule) {
        setCoachSchedules((prev) =>
          prev.map((s) => (s.sessionUuid === sessionUuid ? (updatedSchedule as CoachSchedule) : s))
        );
        setToastMessage('Session checked in successfully!');
        setTimeout(() => setToastMessage(null), 3000);
      }
    } catch (err) {
      console.error('Failed to check in session:', err);
    }
  };
  const [selectedItemForUsage, setSelectedItemForUsage] = useState<ClubInventoryItem | null>(null);
  const [usageAmount, setUsageAmount] = useState('1');
  const [usageMemberUuid, setUsageMemberUuid] = useState('');
  const [usageNotes, setUsageNotes] = useState('');
  const [isUsageSubmitting, setIsUsageSubmitting] = useState(false);

  const toolsTrackRef = useRef<HTMLDivElement>(null);
  const eventsTrackRef = useRef<HTMLDivElement>(null);
  const liveTrackRef = useRef<HTMLDivElement>(null);
  const sessionsTrackRef = useRef<HTMLDivElement>(null);
  const inventoryTrackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (org?.id) {
      setLoadingMetrics(true);

      if (org.type === 'COMMUNITY') {
        CommunityService.getCommunity(org.id)
          .then((cRes: any) => {
            const c = (cRes as any)?.data || cRes;
            if (c) setCommunityDetails(c);
          })
          .catch(() => { });
        loadCommunityData(org.id);
      }

      if (org.type === 'COURT' || (org.type as string) === 'VENUE_MANAGER') {
        VenueService.getVenuesByOrganization(org.id)
          .then(async (vRes: any) => {
            const vList = (vRes as any)?.data || vRes;
            const v = Array.isArray(vList) ? vList[0] : vList;
            if (v && (v.venueId || v.venueUuid)) {
              setVenueData(v);
              const [facRes, bookRes] = await Promise.allSettled([
                FacilityService.getFacilitiesByVenue(v.venueId),
                BookingService.getBookingsByVenue(v.venueId),
              ]);
              if (facRes.status === 'fulfilled') {
                const flist = (facRes.value as any)?.data || facRes.value;
                if (Array.isArray(flist)) setVenueFacilities(flist);
              }
              if (bookRes.status === 'fulfilled') {
                const blist = (bookRes.value as any)?.data || bookRes.value;
                if (Array.isArray(blist)) {
                  setVenueBookings(blist);
                  const rev = blist.reduce((acc: number, b: BookingDto) => {
                    if (b.paymentStatus === 'PAID' || b.paymentStatus === 'PARTIALLY_PAID') {
                      return acc + (Number(b.totalAmount) || 0);
                    }
                    return acc;
                  }, 0);
                  setVenueTotalRevenue(rev);
                }
              }
            }
          })
          .catch(() => { });
      }

      const nowLocal = new Date();
      const todayLocalStr = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(nowLocal.getDate()).padStart(2, '0')}`;

      Promise.allSettled([
        ClubFinanceService.getSummary(org.id),
        OrganizationService.getMembers(org.id),
        ClubInventoryService.getSummary(org.id),
        ClubInventoryService.getItems(org.id).catch(() => []),
        TournamentService.getByOrg(org.id),
        org.type === 'ACADEMY' ? AcademyService.getDashboard(org.id) : Promise.resolve(null),
        org.type === 'ACADEMY' ? AcademyStudentService.getStudents(org.id).catch(() => []) : Promise.resolve([]),
        org.type === 'ACADEMY' ? AcademyStaffService.getCoaches(org.id).catch(() => []) : Promise.resolve([]),
        org.type === 'ACADEMY' ? AcademyStaffService.getOperationalStaff(org.id).catch(() => []) : Promise.resolve([]),
        org.type === 'CLUB' ? ClubMatchService.getMatchesByOrg(org.id).catch(() => []) : Promise.resolve([]),
        org.type === 'COACH' ? CoachService.getDashboardSummary(org.id).catch(() => null) : Promise.resolve(null),
        org.type === 'COACH' ? CoachService.getSchedules(org.id).catch(() => []) : Promise.resolve([]),
        org.type === 'COACH' ? CoachService.getTrainees(org.id).catch(() => []) : Promise.resolve([]),
        OrganizationService.getProfileByOrgUuid(org.id).catch(() => null),
        (org.type === 'ORGANIZER' || org.type === 'ASSOCIATION') ? OrganizerInventoryService.getSummary(org.id).catch(() => null) : Promise.resolve(null),
        org.type === 'COMMUNITY' ? CommunityService.getCommunity(org.id).catch(() => null) : Promise.resolve(null),
        org.type === 'CLUB' ? ClubAttendanceService.getSummary(org.id, todayLocalStr).catch(() => null) : Promise.resolve(null),
      ]).then(([finRes, memRes, invRes, itemsRes, tournRes, acadRes, studRes, coachRes, staffRes, matchesRes, coachDashRes, coachSchedRes, coachTrainRes, profRes, orgInvRes, commRes, clubAttRes]) => {
        if (clubAttRes && clubAttRes.status === 'fulfilled' && clubAttRes.value) {
          const attSum = (clubAttRes.value as any)?.data || clubAttRes.value;
          if (attSum) setTodayAttendanceSummary(attSum as AttendanceSummary);
        }
        if (commRes && commRes.status === 'fulfilled' && commRes.value) {
          const c = (commRes.value as any)?.data || commRes.value;
          if (c) setCommunityDetails(c as CommunityResponse);
        }
        if (finRes.status === 'fulfilled') {
          const sum = (finRes.value as any)?.data || finRes.value;
          setFinanceSummary(sum);
        }
        if (memRes.status === 'fulfilled') {
          const memList = Array.isArray(memRes.value) ? memRes.value : ((memRes.value as any)?.data || []);
          setMembers(memList);
        }
        if (invRes.status === 'fulfilled') {
          const invSum = (invRes.value as any)?.data || invRes.value;
          setInventorySummary(invSum);
        }
        if (itemsRes.status === 'fulfilled') {
          const list = Array.isArray(itemsRes.value) ? itemsRes.value : ((itemsRes.value as any)?.data || []);
          setInventoryItems(list);
        }
        if (tournRes.status === 'fulfilled') {
          const tList = Array.isArray(tournRes.value) ? tournRes.value : ((tournRes.value as any)?.data || []);
          setTournaments(tList);
          if (tList.length > 0) {
            loadRegistrationsForTournaments(tList);
          }
        }
        if (acadRes.status === 'fulfilled' && acadRes.value) {
          setAcademyDashboard(acadRes.value as AcademyDashboardSummary);
        }
        if (studRes.status === 'fulfilled') {
          const sList = Array.isArray(studRes.value) ? studRes.value : ((studRes.value as any)?.data || []);
          setStudentsCount(sList.length);
        }
        if (coachRes.status === 'fulfilled') {
          const cList = Array.isArray(coachRes.value) ? coachRes.value : ((coachRes.value as any)?.data || []);
          setCoachesCount(cList.length);
        }
        if (staffRes.status === 'fulfilled') {
          const stList = Array.isArray(staffRes.value) ? staffRes.value : ((staffRes.value as any)?.data || []);
          setAcademyStaffCount(stList.length);
        }
        if (matchesRes.status === 'fulfilled') {
          const mList = Array.isArray(matchesRes.value) ? matchesRes.value : ((matchesRes.value as any)?.data || []);
          setClubMatches(mList);
        }
        if (coachDashRes && coachDashRes.status === 'fulfilled' && coachDashRes.value) {
          const cDash = (coachDashRes.value as any)?.data || coachDashRes.value;
          setCoachDashboard(cDash as CoachDashboardSummary);
        }
        if (coachSchedRes && coachSchedRes.status === 'fulfilled') {
          const sList = Array.isArray(coachSchedRes.value) ? coachSchedRes.value : ((coachSchedRes.value as any)?.data || []);
          setCoachSchedules(sList);
        }
        if (coachTrainRes && coachTrainRes.status === 'fulfilled') {
          const tList = Array.isArray(coachTrainRes.value) ? coachTrainRes.value : ((coachTrainRes.value as any)?.data || []);
          setCoachTrainees(tList);
        }
        if (profRes && profRes.status === 'fulfilled' && profRes.value) {
          const p = (profRes.value as any)?.data || profRes.value;
          let exp = 6;
          let certs = ['BWF Level 1 Coach', 'NIS Certified'];
          let specs = ['Singles Tactics', 'Footwork & Agility'];
          let achieve = 'State Championship Medalist';
          if (p.amenities) {
            try {
              const parsed = JSON.parse(p.amenities);
              if (parsed && typeof parsed === 'object') {
                if (parsed.experienceYears !== undefined) exp = parsed.experienceYears;
                if (Array.isArray(parsed.certifications)) certs = parsed.certifications;
                if (Array.isArray(parsed.specializations)) specs = parsed.specializations;
                if (parsed.playingAchievements) achieve = parsed.playingAchievements;
              }
            } catch {
              // Ignore
            }
          }
          setCoachProfile({
            experienceYears: exp,
            certifications: certs,
            specializations: specs,
            playingAchievements: achieve,
            sport: p.sportsOffered || 'Badminton',
          });
        }
        if (orgInvRes && orgInvRes.status === 'fulfilled' && orgInvRes.value) {
          const orgInvSum = (orgInvRes.value as any)?.data || orgInvRes.value;
          setOrganizerInventorySummary(orgInvSum as OrganizerInventorySummary);
        }
        setLoadingMetrics(false);
      });
    }
  }, [org?.id, org?.type]);

  // Compute live all-time leaderboard standings
  const allTimeLeaderboard = useMemo(() => {
    if (!members.length) return [];

    return members.map((member: any) => {
      const name = (member.fullName || member.name || member.user?.name || '').trim().toLowerCase();

      const playerMatches = clubMatches.filter((m) => {
        const teamA = (m.teamAPlayers || '').toLowerCase();
        const teamB = (m.teamBPlayers || '').toLowerCase();
        return (name && teamA.includes(name)) || (name && teamB.includes(name));
      });

      let wins = 0;
      let losses = 0;

      playerMatches.forEach((m) => {
        const winner = (m.winner || '').toLowerCase();
        if (name && winner.includes(name)) {
          wins++;
        } else if (m.winner) {
          losses++;
        }
      });

      const mp = wins + losses;
      const winRate = mp > 0 ? Math.round((wins / mp) * 100) : 0;
      const points = wins * 3 + mp * 1; // 3 pts per win, 1 pt per match

      return {
        memberUuid: member.organizationMemberUuid || member.memberUuid || member.userUuid || String(Math.random()),
        fullName: member.fullName || member.name || member.user?.name || 'Athlete',
        photo: member.photo || member.user?.photo,
        matchesPlayed: mp,
        wins,
        losses,
        winRate,
        points,
      };
    }).sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.wins !== a.wins) return b.wins - a.wins;
      return b.winRate - a.winRate;
    });
  }, [members, clubMatches]);

  const allTimeTopThree = useMemo(() => {
    const active = allTimeLeaderboard.filter((p) => p.matchesPlayed > 0);
    return (active.length > 0 ? active : allTimeLeaderboard).slice(0, 3);
  }, [allTimeLeaderboard]);

  const lowStockItems = useMemo(() => {
    return inventoryItems.filter(
      (item) => item.status === 'LOW_STOCK' || item.status === 'OUT_OF_STOCK' || item.quantity <= (item.minThreshold || 2)
    );
  }, [inventoryItems]);

  const handleQuickStockChange = async (item: ClubInventoryItem, delta: number) => {
    try {
      const newQty = Math.max(0, item.quantity + delta);
      const newStatus = newQty === 0 ? 'OUT_OF_STOCK' : newQty <= item.minThreshold ? 'LOW_STOCK' : 'IN_STOCK';

      setInventoryItems((prev) =>
        prev.map((i) => (i.itemUuid === item.itemUuid ? { ...i, quantity: newQty, status: newStatus as any } : i))
      );

      const payload: AdjustStockPayload = {
        itemUuid: item.itemUuid,
        changeType: delta < 0 ? 'CONSUMED' : 'RESTOCK',
        quantityChange: delta,
        notes: `Quick dashboard adjust (${delta > 0 ? '+1' : '-1'})`,
      };

      if (!item.itemUuid.startsWith('demo-')) {
        await ClubInventoryService.adjustStock(payload);
      }

      setToastMessage(`${delta > 0 ? `+${delta}` : delta} ${item.unit || 'Pieces'} updated!`);
      setTimeout(() => setToastMessage(null), 2500);

      if (org?.id && !item.itemUuid.startsWith('demo-')) {
        ClubInventoryService.getSummary(org.id).then((res) => {
          const sum = (res as any)?.data || res;
          setInventorySummary(sum);
        }).catch(() => { });
      }
    } catch (err) {
      console.error('Failed to quick-adjust inventory:', err);
    }
  };

  const handleDeleteInventoryItem = async (itemUuid: string) => {
    if (!confirm('Are you sure you want to remove this item from club inventory?')) return;
    try {
      if (!itemUuid.startsWith('demo-')) {
        await ClubInventoryService.deleteItem(itemUuid);
      }
      setInventoryItems((prev) => prev.filter((i) => i.itemUuid !== itemUuid));
      setToastMessage('Item removed from inventory');
      setTimeout(() => setToastMessage(null), 2500);
      if (org?.id && !itemUuid.startsWith('demo-')) {
        ClubInventoryService.getSummary(org.id).then((res) => {
          const sum = (res as any)?.data || res;
          setInventorySummary(sum);
        }).catch(() => { });
      }
    } catch (err) {
      console.error('Failed to delete item:', err);
    }
  };

  const handleLogUsageSubmit = async () => {
    if (!selectedItemForUsage || !usageAmount || parseInt(usageAmount, 10) <= 0) return;
    try {
      setIsUsageSubmitting(true);
      const qtyNum = parseInt(usageAmount, 10);
      const change = -Math.abs(qtyNum);

      const payload: AdjustStockPayload = {
        itemUuid: selectedItemForUsage.itemUuid,
        changeType: 'CONSUMED',
        quantityChange: change,
        memberUuid: usageMemberUuid && usageMemberUuid.trim() !== '' ? usageMemberUuid.trim() : undefined,
        notes: usageNotes.trim() || 'Logged usage from dashboard',
      };

      if (!selectedItemForUsage.itemUuid.startsWith('demo-')) {
        await ClubInventoryService.adjustStock(payload);
      }

      const newQty = Math.max(0, selectedItemForUsage.quantity + change);
      const newStatus = newQty === 0 ? 'OUT_OF_STOCK' : newQty <= selectedItemForUsage.minThreshold ? 'LOW_STOCK' : 'IN_STOCK';

      setInventoryItems((prev) =>
        prev.map((i) => (i.itemUuid === selectedItemForUsage.itemUuid ? { ...i, quantity: newQty, status: newStatus as any } : i))
      );

      setSelectedItemForUsage(null);
      setUsageAmount('1');
      setUsageMemberUuid('');
      setUsageNotes('');
      setToastMessage(`Logged usage: -${qtyNum} ${selectedItemForUsage.unit || 'Pieces'}`);
      setTimeout(() => setToastMessage(null), 3000);

      if (org?.id && !selectedItemForUsage.itemUuid.startsWith('demo-')) {
        ClubInventoryService.getSummary(org.id).then((res) => {
          const sum = (res as any)?.data || res;
          setInventorySummary(sum);
        }).catch(() => { });
      }
    } catch (err) {
      console.error('Failed to log usage:', err);
    } finally {
      setIsUsageSubmitting(false);
    }
  };

  const newMembersThisWeek = useMemo(() => {
    return members.filter((m) => {
      if (!m.joinedAt) return false;
      const joined = new Date(m.joinedAt);
      const diffDays = (Date.now() - joined.getTime()) / (1000 * 3600 * 24);
      return diffDays <= 7;
    }).length;
  }, [members]);

  const scrollTrack = (ref: React.RefObject<HTMLDivElement | null>, direction: 'left' | 'right') => {
    if (ref.current) {
      const scrollAmount = direction === 'left' ? -380 : 380;
      ref.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  if (!org) return null;

  // Determine quick actions based on organization type and role permissions
  const getQuickActions = () => {
    const actions = [];

    if (org.type === 'ACADEMY') {
      const allAcademyTools = [
        {
          key: 'tournaments',
          id: `/org/${org.id}/tournaments`,
          label: 'Tournaments',
          shortLabel: 'Tournaments',
          icon3d: 'tournaments',
          description: 'Internal leagues & draws',
          icon: Trophy,
          color: 'text-amber-400',
          bg: 'bg-amber-500/10',
        },
        {
          key: 'students',
          id: `/org/${org.id}/students`,
          label: 'Students',
          shortLabel: 'Students',
          icon3d: 'students',
          description: 'Enrollments & active roster',
          icon: GraduationCap,
          color: 'text-blue-400',
          bg: 'bg-blue-500/10',
        },
        {
          key: 'batches',
          id: `/org/${org.id}/batches`,
          label: 'Batches',
          shortLabel: 'Batches',
          icon3d: 'batches',
          description: 'Coaching groups & schedules',
          icon: Layers,
          color: 'text-indigo-400',
          bg: 'bg-indigo-500/10',
        },
        {
          key: 'schedule',
          id: `/org/${org.id}/schedule`,
          label: 'Schedule',
          shortLabel: 'Schedule',
          icon3d: 'schedule',
          description: 'Training calendars & slots',
          icon: Calendar,
          color: 'text-orange-400',
          bg: 'bg-orange-500/10',
        },
        {
          key: 'attendance',
          id: `/org/${org.id}/attendance`,
          label: 'Attendance',
          shortLabel: 'Attendance',
          icon3d: 'attendance',
          description: 'Daily check-ins & roll call',
          icon: ClipboardList,
          color: 'text-emerald-400',
          bg: 'bg-emerald-500/10',
        },
        {
          key: 'centres',
          id: `/org/${org.id}/centres`,
          label: 'Centres',
          shortLabel: 'Centres',
          icon3d: 'centres',
          description: 'Campus branches & locations',
          icon: Building2,
          color: 'text-violet-400',
          bg: 'bg-violet-500/10',
        },
        {
          key: 'facilities',
          id: `/org/${org.id}/facilities`,
          label: 'Facilities',
          shortLabel: 'Facilities',
          icon3d: 'facilities',
          description: 'Courts, turfs & arenas',
          icon: MapPin,
          color: 'text-cyan-400',
          bg: 'bg-cyan-500/10',
        },
        {
          key: 'coaches',
          id: `/org/${org.id}/coaches`,
          label: 'Coaches',
          shortLabel: 'Coaches',
          icon3d: 'coaches',
          description: 'Coaching staff & roster',
          icon: UserCheck,
          color: 'text-purple-400',
          bg: 'bg-purple-500/10',
        },
        {
          key: 'staff',
          id: `/org/${org.id}/staff`,
          label: 'Staff',
          shortLabel: 'Staff',
          icon3d: 'members',
          description: 'Administration & roles',
          icon: ShieldCheck,
          color: 'text-slate-400',
          bg: 'bg-white/5',
        },
        {
          key: 'performance',
          id: `/org/${org.id}/performance`,
          label: 'Performance',
          shortLabel: 'Progress',
          icon3d: 'performance',
          description: 'Telemetry & analytics',
          icon: TrendingUp,
          color: 'text-blue-400',
          bg: 'bg-blue-500/10',
        },
        {
          key: 'matches',
          id: `/org/${org.id}/matches`,
          label: 'Matches',
          shortLabel: 'Matches',
          icon3d: 'matches',
          description: 'Internal academy sparring',
          icon: Activity,
          color: 'text-red-400',
          bg: 'bg-red-500/10',
        },
        {
          key: 'inventory',
          id: `/org/${org.id}/inventory`,
          label: 'Inventory',
          shortLabel: 'Inventory',
          icon3d: 'inventory',
          description: 'Shuttles & equipment stock',
          icon: Package,
          color: 'text-orange-400',
          bg: 'bg-orange-500/10',
        },
        {
          key: 'posts',
          id: `/org/${org.id}/posts`,
          label: 'Feed & Gallery',
          shortLabel: 'Feed',
          icon3d: 'posts',
          description: 'Blogs, YouTube drills & photos',
          icon: Newspaper,
          color: 'text-pink-400',
          bg: 'bg-pink-500/10',
        },
        {
          key: 'finances',
          id: `/org/${org.id}/finances`,
          label: 'Finances',
          shortLabel: 'Finances',
          icon3d: 'finances',
          description: 'Fee collection & ledgers',
          icon: CreditCard,
          color: 'text-emerald-400',
          bg: 'bg-emerald-500/10',
        },
        {
          key: 'settings',
          id: `/org/${org.id}/settings`,
          label: 'Settings',
          shortLabel: 'Settings',
          icon3d: 'settings',
          description: 'Academy configuration & preferences',
          icon: Settings,
          color: 'text-neutral-400',
          bg: 'bg-neutral-500/10',
        },
      ];

      // Filter tools based on dynamic role permissions
      const permitted = allAcademyTools.filter((tool) => canAccessModule(tool.key));
      return permitted;
    } else if (org.type === 'CLUB') {
      actions.push({
        id: `/org/${org.id}/tournaments`,
        label: 'Tournaments',
        shortLabel: 'Tournaments',
        icon3d: 'tournaments',
        description: 'Club tournaments & draws',
        icon: Trophy,
        color: 'text-amber-400',
        bg: 'bg-amber-500/10',
      });
      actions.push({
        id: `/org/${org.id}/members`,
        label: 'Members',
        shortLabel: 'Members',
        icon3d: 'members',
        description: 'Registered club members',
        icon: Users,
        color: 'text-[#3B82F6]',
        bg: 'bg-blue-500/10',
      });
      actions.push({
        id: `/org/${org.id}/matches`,
        label: 'Matches',
        shortLabel: 'Matches',
        icon3d: 'matches',
        description: 'Club league fixtures',
        icon: Activity,
        color: 'text-red-400',
        bg: 'bg-red-500/10',
      });
      actions.push({
        id: `/org/${org.id}/attendance`,
        label: 'Attendance',
        shortLabel: 'Attendance',
        icon3d: 'attendance',
        description: 'Court bookings & check-ins',
        icon: ClipboardList,
        color: 'text-emerald-400',
        bg: 'bg-emerald-500/10',
      });
      actions.push({
        id: `/org/${org.id}/leaderboard`,
        label: 'Leaderboard',
        shortLabel: 'Rankings',
        icon3d: 'rankings',
        description: 'Club ELO rankings',
        icon: BarChart2,
        color: 'text-purple-400',
        bg: 'bg-purple-500/10',
      });
      actions.push({
        id: `/org/${org.id}/inventory`,
        label: 'Inventory',
        shortLabel: 'Inventory',
        icon3d: 'inventory',
        description: 'Shuttles & equipment',
        icon: Package,
        color: 'text-orange-400',
        bg: 'bg-orange-500/10',
      });
      actions.push({
        id: `/org/${org.id}/analytics`,
        label: 'Analytics',
        shortLabel: 'Analytics',
        icon3d: 'performance',
        description: 'Matches, attendance, stock & ledger',
        icon: TrendingUp,
        color: 'text-cyan-400',
        bg: 'bg-cyan-500/10',
      });
    }

    if (org.type === 'COMMUNITY') {
      const isCommunityFree = !communityDetails?.planType || communityDetails?.planType === 'COMMUNITY_FREE';
      return [
        {
          id: `/org/${org.id}/sessions`,
          label: "Let's Play Sessions",
          shortLabel: 'Sessions',
          icon3d: 'schedule',
          description: 'Weekly games, RSVP roster & attendance',
          icon: CalendarDays,
          color: 'text-primary',
          bg: 'bg-primary/10',
        },
        {
          id: `/org/${org.id}/community-members`,
          label: 'Members',
          shortLabel: 'Members',
          icon3d: 'members',
          description: 'Community roster, captains & roles',
          icon: Users,
          color: 'text-blue-400',
          bg: 'bg-blue-500/10',
        },
        {
          id: `/org/${org.id}/feed`,
          label: 'Community Feed',
          shortLabel: 'Feed',
          icon3d: 'posts',
          description: 'Photos, videos, match stories & polls',
          icon: Newspaper,
          color: 'text-pink-400',
          bg: 'bg-pink-500/10',
        },
        {
          id: `/org/${org.id}/teams`,
          label: 'Matches',
          shortLabel: 'Matches',
          icon3d: 'matches',
          description: 'Friendly squads & match scorecard',
          icon: Activity,
          color: 'text-amber-400',
          bg: 'bg-amber-500/10',
        },
        {
          id: `/org/${org.id}/tournaments`,
          label: 'Tournaments',
          shortLabel: 'Tournaments',
          icon3d: 'tournaments',
          description: isCommunityFree
            ? 'PRO Feature: Community cups, draws & brackets'
            : 'Community cups, draws & brackets',
          icon: Trophy,
          color: 'text-yellow-400',
          bg: 'bg-yellow-500/10',
          isLocked: isCommunityFree,
          badge: isCommunityFree ? 'PRO' : undefined,
        },
        {
          id: `/org/${org.id}/expenses`,
          label: 'Kitty & Expenses',
          shortLabel: 'Expenses',
          icon3d: 'finances',
          description: 'Shuttle purchases, court fees & shared kitty',
          icon: CreditCard,
          color: 'text-emerald-400',
          bg: 'bg-emerald-500/10',
        },
        {
          id: `/org/${org.id}/settings`,
          label: 'Community Settings',
          shortLabel: 'Settings',
          icon3d: 'settings',
          description: 'Privacy, join requests & sport profile',
          icon: Settings,
          color: 'text-neutral-400',
          bg: 'bg-neutral-500/10',
        },
      ];
    }

    if (org.type === 'COACH') {
      actions.push({
        id: `/org/${org.id}/students`,
        label: 'Trainees',
        shortLabel: 'Trainees',
        icon3d: 'students',
        description: 'Student Enrolment & Roster',
        icon: Users,
        color: 'text-primary',
        bg: 'bg-primary/10',
      });
      actions.push({
        id: `/org/${org.id}/batches`,
        label: 'Sessions',
        shortLabel: 'Sessions',
        icon3d: 'batches',
        description: 'Training Slots & Calendar',
        icon: CalendarDays,
        color: 'text-amber-400',
        bg: 'bg-amber-500/10',
      });
      actions.push({
        id: `/org/${org.id}/attendance`,
        label: 'Attendance',
        shortLabel: 'Attendance',
        icon3d: 'attendance',
        description: 'Daily Check-in & Logs',
        icon: ClipboardList,
        color: 'text-purple-400',
        bg: 'bg-purple-500/10',
      });
      actions.push({
        id: `/org/${org.id}/fees`,
        label: 'Coaching Fees',
        shortLabel: 'Fees',
        icon3d: 'finances',
        description: 'Fee Tiers & Collections',
        icon: CreditCard,
        color: 'text-emerald-400',
        bg: 'bg-emerald-500/10',
      });
    }

    if (org.type === 'ORGANIZER' || org.type === 'ASSOCIATION') {
      actions.push({
        id: `/org/${org.id}/tournaments`,
        label: 'Tournaments',
        shortLabel: 'Tournaments',
        icon3d: 'tournaments',
        description: 'Championships, Draws & Schedules',
        icon: Trophy,
        color: 'text-yellow-400',
        bg: 'bg-yellow-500/10',
      });
      actions.push({
        id: `/org/${org.id}/inventory`,
        label: 'Inventory',
        shortLabel: 'Inventory',
        icon3d: 'inventory',
        description: 'Match gear, trophies & kits',
        icon: Boxes,
        color: 'text-blue-400',
        bg: 'bg-blue-500/10',
      });
    }

    if (org.type === 'COURT' || (org.type as string) === 'VENUE_MANAGER') {
      return [
        // 1. Daily Operations & Reservations
        {
          id: `/org/${org.id}/venue/calendar`,
          label: 'Live Calendar',
          shortLabel: 'Calendar',
          icon3d: 'schedule',
          description: 'Visual interactive slot grid & real-time holds',
          icon: CalendarDays,
          color: 'text-emerald-400',
          bg: 'bg-emerald-500/10',
        },
        {
          id: `/org/${org.id}/venue/bookings`,
          label: 'Bookings',
          shortLabel: 'Bookings',
          icon3d: 'bookings',
          description: 'Slot bookings, walk-ins & check-in',
          icon: ClipboardList,
          color: 'text-blue-400',
          bg: 'bg-blue-500/10',
        },
        {
          id: `/org/${org.id}/venue/recurring`,
          label: 'Recurring Series',
          shortLabel: 'Recurring',
          icon3d: 'batches',
          description: 'Academy & club block series with conflict check',
          icon: Layers,
          color: 'text-amber-400',
          bg: 'bg-amber-500/10',
        },
        // 2. Facility & Arena Setup
        {
          id: `/org/${org.id}/venue/facilities`,
          label: 'Facilities',
          shortLabel: 'Facilities',
          icon3d: 'facilities',
          description: 'Turfs, courts, pitches & multi-sport arenas',
          icon: Building,
          color: 'text-purple-400',
          bg: 'bg-purple-500/10',
        },
        {
          id: `/org/${org.id}/venue/pricing`,
          label: 'Pricing Rules',
          shortLabel: 'Pricing',
          icon3d: 'pricing',
          description: 'Dynamic peak, weekend & off-peak rate tiers',
          icon: Tag,
          color: 'text-rose-400',
          bg: 'bg-rose-500/10',
        },
        {
          id: `/org/${org.id}/venue/blocks`,
          label: 'Blocks & Maint.',
          shortLabel: 'Blocks',
          icon3d: 'blocks',
          description: 'Maintenance slots & admin closures',
          icon: Shield,
          color: 'text-red-400',
          bg: 'bg-red-500/10',
        },
        // 3. Insights & Revenue
        {
          id: `/org/${org.id}/venue/reports`,
          label: 'Reports & Revenue',
          shortLabel: 'Reports',
          icon3d: 'reports',
          description: 'Occupancy matrix & financial earnings',
          icon: TrendingUp,
          color: 'text-cyan-400',
          bg: 'bg-cyan-500/10',
        },
        {
          id: `/org/${org.id}/venue/finances`,
          label: 'Finances',
          shortLabel: 'Finances',
          icon3d: 'finances',
          description: 'Settlements & payouts',
          icon: CreditCard,
          color: 'text-primary',
          bg: 'bg-primary/10',
        },
        // 4. Workspace Settings & Profile
        {
          id: `/org/${org.id}/settings`,
          label: 'Settings',
          shortLabel: 'Settings',
          icon3d: 'settings',
          description: 'Workspace configuration, venue profile & hours',
          icon: Settings,
          color: 'text-foreground/60',
          bg: 'bg-white/5',
        },
      ];
    }

    // Common actions for non-academy org types
    actions.push({
      id: `/org/${org.id}/finances`,
      label: 'Finances',
      shortLabel: 'Finances',
      icon3d: 'finances',
      description: 'Billing, payouts & revenue',
      icon: CreditCard,
      color: 'text-primary',
      bg: 'bg-primary/10',
    });
    actions.push({
      id: `/org/${org.id}/settings`,
      label: 'Settings',
      shortLabel: 'Settings',
      icon3d: 'settings',
      description: 'Workspace configuration',
      icon: Settings,
      color: 'text-foreground/60',
      bg: 'bg-white/5',
    });

    return actions;
  };

  const getOrgIcon = () => {
    switch (org.type) {
      case 'ACADEMY':
        return Users;
      case 'CLUB':
        return Building;
      case 'COACH':
        return Award;
      case 'ORGANIZER':
        return Trophy;
      case 'ASSOCIATION':
        return ShieldCheck;
      case 'COURT':
        return MapPin;
      default:
        return Building;
    }
  };

  const quickActions = getQuickActions();
  const OrgIcon = getOrgIcon();

  const displayedTournaments = useMemo(() => {
    return tournaments.map((t, idx) => ({
      id: String(t.tournamentId || (t as any).id || t.tournamentUuid || `tourn-${idx}`),
      title: (t as any).tournamentName || t.name || 'Athlon Tournament',
      type: t.tournamentType || (t as any).category || 'Open Championship',
      sport: t.sport || 'Badminton',
      status: ((t as any).status || 'SCHEDULED').toUpperCase(),
      teams: (t as any).maxTeams || (t as any).registeredTeamsCount || (t as any).teamsCount || 0,
      matches: (t as any).matchCount || (t as any).fixturesCount || 0,
      venue: (t as any).venueName || (t as any).venue || 'Main Stadium Arena',
      badge: (t as any).status === 'LIVE' || (t as any).status === 'IN_PROGRESS' ? 'Live' : 'Upcoming',
    }));
  }, [tournaments]);

  const liveMatches = useMemo(() => {
    return clubMatches.filter(
      (m) => (m as any).status === 'LIVE' || (m as any).status === 'IN_PROGRESS' || (m as any).isLive
    );
  }, [clubMatches]);

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary selection:text-black">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md) - COMPACT & REFINED DASHBOARD
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden pb-24 overflow-y-auto safe-header">
        {/* HERO BANNER AREA (One-time video -> dynamic workspace hero card) */}
        <div className="px-4 relative z-10 mt-2 mb-3.5 max-w-7xl mx-auto">
          {org && (
            <HomeIntroHero
              backgroundVideo={backgroundVideo}
              activeRole={org.id}
              activeOrg={org}
              organizerStats={{
                activeTournaments: tournaments.length,
                registeredPlayers: registrations.length,
                upcomingMatches: clubMatches.length,
              }}
              otherOrgStats={{
                members: members.length,
                students: studentsCount,
                coaches: coachesCount,
              }}
              videoCompleted={videoCompleted}
              onVideoComplete={() => setVideoCompleted(true)}
            />
          )}
        </div>

        {/* ROLE SWITCHER HEADER */}
        <div className="px-4 mb-3.5 max-w-7xl mx-auto">
          <HomeRoleHeader activeRole={org.id} organizations={organizations} showSearch={false} />
        </div>

        {/* UNIFIED ORG STATS & METRICS CARD */}
        <div className="px-4 relative z-10 mb-3.5 max-w-7xl mx-auto">
          <div
            className="rounded-2xl shadow-sm overflow-hidden border relative"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none" />

            {/* Org Info Header */}
            <div
              className="flex items-center justify-between p-3 border-b relative z-10"
              style={{ borderColor: 'var(--athlon-border)' }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="relative">
                  <div
                    className="w-8 h-8 rounded-xl border overflow-hidden shrink-0 shadow-inner flex items-center justify-center"
                    style={{
                      backgroundColor: 'var(--athlon-surface)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    {org.logo ? (
                      <img src={org.logo} alt={org.name} className="w-full h-full object-cover" />
                    ) : (
                      <OrgIcon className="w-3.5 h-3.5" style={{ color: 'var(--athlon-text-muted)' }} />
                    )}
                  </div>
                  <div
                    className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border-2"
                    style={{ borderColor: 'var(--athlon-card)' }}
                  />
                </div>

                <div className="flex flex-col min-w-0">
                  <span
                    className="font-bold text-xs tracking-wide uppercase truncate"
                    style={{ color: 'var(--athlon-text)' }}
                  >
                    {org.name}
                  </span>
                </div>
              </div>

              {/* Role Capsule Badge */}
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-1 bg-primary/10 border border-primary/20 rounded-lg px-2 py-0.5 shrink-0">
                  <span className="text-primary font-black text-[9.5px] leading-none">{org.type}</span>
                  <OrgIcon className="w-2.5 h-2.5 text-primary shrink-0 opacity-90" />
                </div>
                <span className={`px-2 py-0.5 rounded-lg text-[9.5px] font-black uppercase tracking-wider ${isAdmin
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/25'
                  : isCoach
                    ? 'bg-purple-500/15 text-purple-700 dark:text-purple-400 border border-purple-500/25'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25'
                  }`}>
                  {isAdmin ? '👑 Admin' : isCoach ? '🧢 Coach' : '👤 Member'}
                </span>
              </div>
            </div>

            {/* Metrics Grid */}
            <div
              className="grid grid-cols-3 divide-x relative z-10"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              {org.type === 'COACH' ? (
                <>
                  {/* 1. Trainees */}
                  <Link
                    href={`/org/${org.id}/students`}
                    className="flex flex-col items-center justify-center py-2 px-1 gap-0.5 hover:opacity-80 transition-opacity text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[8px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <Users className="w-2.5 h-2.5 text-primary shrink-0" />
                      <span className="truncate">TRAINEES</span>
                    </div>
                    {loadingMetrics ? (
                      <div className="h-4 w-8 bg-foreground/10 rounded animate-pulse my-0.5" />
                    ) : (
                      <div
                        className="font-black text-xs leading-tight flex items-baseline gap-1"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        <span>{coachDashboard?.activeTraineesCount ?? coachTrainees.length}</span>
                        <span className="text-[7.5px] text-primary font-semibold">Active</span>
                      </div>
                    )}
                  </Link>

                  {/* 2. Today's Sessions */}
                  <Link
                    href={`/org/${org.id}/batches`}
                    className="flex flex-col items-center justify-center py-2 px-1 gap-0.5 hover:opacity-80 transition-opacity text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[8px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <CalendarDays className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                      <span className="truncate">SESSIONS</span>
                    </div>
                    {loadingMetrics ? (
                      <div className="h-4 w-8 bg-foreground/10 rounded animate-pulse my-0.5" />
                    ) : (
                      <div
                        className="font-black text-xs leading-tight flex items-baseline gap-1"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        <span>{coachDashboard?.totalSessionsToday ?? coachSchedules.length} Slots</span>
                        <span className="text-[7.5px] text-amber-500 font-semibold">Today</span>
                      </div>
                    )}
                  </Link>

                  {/* 3. Fee Earnings / Cash */}
                  <Link
                    href={`/org/${org.id}/fees`}
                    className="flex flex-col items-center justify-center py-2 px-1 gap-0.5 hover:opacity-80 transition-opacity text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[8px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <CreditCard className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                      <span className="truncate">FEES</span>
                    </div>
                    {loadingMetrics ? (
                      <div className="h-4 w-8 bg-foreground/10 rounded animate-pulse my-0.5" />
                    ) : (
                      <div
                        className="font-black text-xs leading-tight flex items-baseline gap-1"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        <span>
                          ₹
                          {coachDashboard?.monthlyRevenuePaid != null
                            ? Number(coachDashboard.monthlyRevenuePaid).toLocaleString('en-IN')
                            : Number(financeSummary?.netBalance || 0).toLocaleString('en-IN')}
                        </span>
                        <span className="text-[7.5px] text-emerald-600 dark:text-emerald-400 font-semibold">Month</span>
                      </div>
                    )}
                  </Link>
                </>
              ) : org.type === 'ACADEMY' ? (
                <>
                  {/* 1. Students */}
                  <Link
                    href={`/org/${org.id}/students`}
                    className="flex flex-col items-center justify-center py-2 px-1 gap-0.5 hover:opacity-80 transition-opacity text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[8px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <GraduationCap className="w-2.5 h-2.5 text-blue-400 shrink-0" />
                      <span className="truncate">STUDENTS</span>
                    </div>
                    {loadingMetrics ? (
                      <div className="h-4 w-8 bg-foreground/10 rounded animate-pulse my-0.5" />
                    ) : (
                      <div
                        className="font-black text-xs leading-tight flex items-baseline gap-1"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        <span>{studentsCount}</span>
                        <span className="text-[7.5px] text-blue-600 dark:text-blue-400 font-semibold">Enrolled</span>
                      </div>
                    )}
                  </Link>

                  {/* 2. Coaches */}
                  <Link
                    href={`/org/${org.id}/coaches`}
                    className="flex flex-col items-center justify-center py-2 px-1 gap-0.5 hover:opacity-80 transition-opacity text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[8px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <UserCheck className="w-2.5 h-2.5 text-purple-400 shrink-0" />
                      <span className="truncate">COACHES</span>
                    </div>
                    {loadingMetrics ? (
                      <div className="h-4 w-8 bg-foreground/10 rounded animate-pulse my-0.5" />
                    ) : (
                      <div
                        className="font-black text-xs leading-tight flex items-baseline gap-1"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        <span>{coachesCount}</span>
                        <span className="text-[7.5px] text-purple-600 dark:text-purple-400 font-semibold">Coaches</span>
                      </div>
                    )}
                  </Link>

                  {/* 3. Staff */}
                  <Link
                    href={`/org/${org.id}/staff`}
                    className="flex flex-col items-center justify-center py-2 px-1 gap-0.5 hover:opacity-80 transition-opacity text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[8px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <Users className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                      <span className="truncate">STAFF</span>
                    </div>
                    {loadingMetrics ? (
                      <div className="h-4 w-8 bg-foreground/10 rounded animate-pulse my-0.5" />
                    ) : (
                      <div
                        className="font-black text-xs leading-tight flex items-baseline gap-1"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        <span>{academyStaffCount}</span>
                        <span className="text-[7.5px] text-emerald-600 dark:text-emerald-400 font-semibold">Staff</span>
                      </div>
                    )}
                  </Link>
                </>
              ) : org.type === 'ORGANIZER' || org.type === 'ASSOCIATION' ? (
                <>
                  {/* 1. Tournaments */}
                  <Link
                    href={`/org/${org.id}/tournaments`}
                    className="flex flex-col items-center justify-center py-2 px-1 gap-0.5 hover:opacity-80 transition-opacity text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[8px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <Trophy className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                      <span className="truncate">TOURNAMENTS</span>
                    </div>
                    {loadingMetrics ? (
                      <div className="h-4 w-8 bg-foreground/10 rounded animate-pulse my-0.5" />
                    ) : (
                      <div
                        className="font-black text-xs leading-tight flex items-baseline gap-1"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        <span>{tournaments.length}</span>
                        <span className="text-[7.5px] text-amber-500 font-semibold">Hosted</span>
                      </div>
                    )}
                  </Link>

                  {/* 2. Active Tournaments */}
                  <Link
                    href={`/org/${org.id}/tournaments`}
                    className="flex flex-col items-center justify-center py-2 px-1 gap-0.5 hover:opacity-80 transition-opacity text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[8px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <Activity className="w-2.5 h-2.5 text-blue-400 shrink-0" />
                      <span className="truncate">ACTIVE</span>
                    </div>
                    {loadingMetrics ? (
                      <div className="h-4 w-8 bg-foreground/10 rounded animate-pulse my-0.5" />
                    ) : (
                      <div
                        className="font-black text-xs leading-tight flex items-baseline gap-1 truncate max-w-[90px]"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        <span>
                          {
                            tournaments.filter(
                              (t) => (t.status || '').toUpperCase() !== 'COMPLETED'
                            ).length
                          }
                        </span>
                        <span className="text-[7.5px] text-blue-500 font-semibold">Ongoing</span>
                      </div>
                    )}
                  </Link>

                  {/* 3. Inventory Assets */}
                  <Link
                    href={`/org/${org.id}/inventory`}
                    className="flex flex-col items-center justify-center py-2 px-1 gap-0.5 hover:opacity-80 transition-opacity text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[8px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <Package className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                      <span className="truncate">INVENTORY</span>
                    </div>
                    {loadingMetrics ? (
                      <div className="h-4 w-8 bg-foreground/10 rounded animate-pulse my-0.5" />
                    ) : (
                      <div
                        className="font-black text-xs leading-tight flex items-baseline gap-1"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        <span>
                          {organizerInventorySummary?.totalQuantity ??
                            inventorySummary?.totalQuantity ??
                            inventoryItems.length}
                        </span>
                        <span className="text-[7.5px] text-emerald-600 dark:text-emerald-400 font-semibold">
                          Assets
                        </span>
                      </div>
                    )}
                  </Link>
                </>
              ) : org.type === 'COURT' || (org.type as string) === 'VENUE_MANAGER' ? (
                <>
                  {/* 1. Facilities / Courts */}
                  <Link
                    href={`/org/${org.id}/venue/facilities`}
                    className="flex flex-col items-center justify-center py-2 px-1 gap-0.5 hover:opacity-80 transition-opacity text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[8px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <Building className="w-2.5 h-2.5 text-purple-400 shrink-0" />
                      <span className="truncate">FACILITIES</span>
                    </div>
                    {loadingMetrics ? (
                      <div className="h-4 w-8 bg-foreground/10 rounded animate-pulse my-0.5" />
                    ) : (
                      <div
                        className="font-black text-xs leading-tight flex items-baseline gap-1"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        <span>{venueFacilities.length || 1}</span>
                        <span className="text-[7.5px] text-purple-600 dark:text-purple-400 font-semibold">Active</span>
                      </div>
                    )}
                  </Link>

                  {/* 2. Bookings */}
                  <Link
                    href={`/org/${org.id}/venue/bookings`}
                    className="flex flex-col items-center justify-center py-2 px-1 gap-0.5 hover:opacity-80 transition-opacity text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[8px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <CalendarDays className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                      <span className="truncate">BOOKINGS</span>
                    </div>
                    {loadingMetrics ? (
                      <div className="h-4 w-8 bg-foreground/10 rounded animate-pulse my-0.5" />
                    ) : (
                      <div
                        className="font-black text-xs leading-tight flex items-baseline gap-1"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        <span>{venueBookings.length}</span>
                        <span className="text-[7.5px] text-emerald-600 dark:text-emerald-400 font-semibold">Slots</span>
                      </div>
                    )}
                  </Link>

                  {/* 3. Venue Revenue */}
                  <Link
                    href={`/org/${org.id}/venue/reports`}
                    className="flex flex-col items-center justify-center py-2 px-1 gap-0.5 hover:opacity-80 transition-opacity text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[8px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <TrendingUp className="w-2.5 h-2.5 text-rose-400 shrink-0" />
                      <span className="truncate">REVENUE</span>
                    </div>
                    {loadingMetrics ? (
                      <div className="h-4 w-8 bg-foreground/10 rounded animate-pulse my-0.5" />
                    ) : (
                      <div
                        className="font-black text-xs leading-tight flex items-baseline gap-1"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        <span>₹{Number(venueTotalRevenue || 0).toLocaleString('en-IN')}</span>
                        <span className="text-[7.5px] text-rose-600 dark:text-rose-400 font-semibold">Earned</span>
                      </div>
                    )}
                  </Link>
                </>
              ) : (
                <>
                  {/* 1. Members */}
                  <Link
                    href={org.type === 'COMMUNITY' ? `/org/${org.id}/community-members` : `/org/${org.id}/members`}
                    className="flex flex-col items-center justify-center py-2 px-1 gap-0.5 hover:opacity-80 transition-opacity text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[8px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <Users className="w-2.5 h-2.5 text-blue-400 shrink-0" />
                      <span className="truncate">MEMBERS</span>
                    </div>
                    {loadingMetrics ? (
                      <div className="h-4 w-8 bg-foreground/10 rounded animate-pulse my-0.5" />
                    ) : (
                      <div
                        className="font-black text-xs leading-tight flex items-baseline gap-1"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        <span>{members.length}</span>
                        <span className="text-[7.5px] text-blue-600 dark:text-blue-400 font-semibold">Roster</span>
                      </div>
                    )}
                  </Link>

                  {/* 2. Today's Attendance */}
                  <Link
                    href={`/org/${org.id}/attendance`}
                    className="flex flex-col items-center justify-center py-2 px-1 gap-0.5 hover:opacity-80 transition-opacity text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[8px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <UserCheck className="w-2.5 h-2.5 text-primary shrink-0" />
                      <span className="truncate">ATTENDANCE</span>
                    </div>
                    {loadingMetrics ? (
                      <div className="h-4 w-8 bg-foreground/10 rounded animate-pulse my-0.5" />
                    ) : (
                      <div
                        className="font-black text-xs leading-tight flex items-baseline gap-1"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        <span>{todayAttendanceSummary?.presentCount ?? 0}</span>
                        <span className="text-[7.5px] text-primary font-semibold shrink-0">
                          Today
                        </span>
                      </div>
                    )}
                  </Link>

                  {/* 3. Available Cash */}
                  <Link
                    href={`/org/${org.id}/finances`}
                    className="flex flex-col items-center justify-center py-2 px-1 gap-0.5 hover:opacity-80 transition-opacity text-center"
                    style={{ borderColor: 'var(--athlon-border)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[8px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--athlon-text-muted)' }}
                    >
                      <CreditCard className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                      <span className="truncate">CASH</span>
                    </div>
                    {loadingMetrics ? (
                      <div className="h-4 w-8 bg-foreground/10 rounded animate-pulse my-0.5" />
                    ) : (
                      <div
                        className="font-black text-xs leading-tight flex items-baseline gap-1"
                        style={{ color: 'var(--athlon-text)' }}
                      >
                        <span>₹{Number(financeSummary?.netBalance || 0).toLocaleString('en-IN')}</span>
                        <span className="text-[7.5px] text-emerald-600 dark:text-emerald-400 font-semibold">Balance</span>
                      </div>
                    )}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Management Tools & Modules (Mobile) */}
        <div className="px-4 max-w-7xl mx-auto mt-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <h2 className="text-[11px] font-black uppercase tracking-wider text-foreground">
                Management Tools &amp; Modules
              </h2>
            </div>
            <span className="text-[9.5px] font-bold text-foreground/50">
              {quickActions.length} Tools
            </span>
          </div>

          <div className="flex items-start gap-3 overflow-x-auto pb-2 pt-1 hide-scrollbar snap-x snap-mandatory">
            {quickActions.map((action) => {
              const isLocked = (action as any).isLocked;
              return (
                <div
                  key={action.id}
                  onClick={() => {
                    if (isLocked) {
                      setIsUpgradeModalOpen(true);
                    } else {
                      router.push(action.id);
                    }
                  }}
                  className="flex flex-col items-center gap-1.5 shrink-0 snap-start w-[calc((100%-36px)/4)] group cursor-pointer"
                >
                  <div className="relative w-[68px] h-[68px] sm:w-[74px] sm:h-[74px] max-w-full rounded-[22px] sm:rounded-[24px] p-[3.5px] bg-white border border-black/[0.08] shadow-[0_6px_16px_-4px_rgba(0,0,0,0.14),0_2px_6px_-2px_rgba(0,0,0,0.08)] dark:p-0 dark:bg-transparent dark:border-0 dark:shadow-none transition-all duration-300 hover:scale-105 active:scale-95">
                    <div
                      className="w-full h-full rounded-[18.5px] sm:rounded-[20.5px] dark:rounded-[18px] flex flex-col items-center justify-center border dark:shadow-md"
                      style={{
                        backgroundColor: 'var(--athlon-surface)',
                        borderColor: isLocked ? 'rgba(234, 179, 8, 0.45)' : 'var(--athlon-border)',
                      }}
                    >
                      <Athlon3DIcon type={(action as any).icon3d || getOrg3DIconType(action.label)} size={36} active={!isLocked} />
                    </div>
                    {isLocked && (
                      <div className="absolute -top-1.5 -right-1 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-500 text-black text-[7.5px] font-black uppercase tracking-wider shadow-md flex items-center gap-0.5 border border-amber-300">
                        <Lock className="w-2 h-2" strokeWidth={3} />
                        <span>PRO</span>
                      </div>
                    )}
                  </div>
                  <span
                    className="text-[11px] font-bold text-center transition-colors group-hover:text-primary w-full truncate leading-tight"
                    style={{ color: isLocked ? 'var(--athlon-text-muted)' : 'var(--athlon-text-secondary)' }}
                  >
                    {(action as any).shortLabel || action.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ORGANIZER / TOURNAMENT REGISTRATION DESK (Mobile) */}
        {(org.type === 'ORGANIZER' || org.type === 'ASSOCIATION' || tournaments.length > 0 || registrations.length > 0) && (
          <div className="px-4 max-w-7xl mx-auto mt-4 space-y-3">
            {/* Header + Slide/List Segmented Pill Switcher */}
            <div className="flex items-center justify-between gap-2 pl-1 pr-1">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-5 h-5 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                  <Trophy className="w-3.5 h-3.5" />
                </div>
                <h2 className="text-[11px] font-black text-foreground uppercase tracking-wider truncate">
                  Registered Teams
                </h2>
                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-primary/15 text-primary border border-primary/25 shrink-0">
                  {filteredRegistrations.length} Entries
                </span>
              </div>

              {/* Sleek Slide / List View Toggle Pill */}
              <div
                className="inline-flex items-center p-1 rounded-full border shadow-xs shrink-0"
                style={{
                  backgroundColor: 'var(--athlon-card)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setRegViewMode('list')}
                  title="List View"
                  className={`w-8 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${regViewMode === 'list'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-foreground/60 hover:text-foreground'
                    }`}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setRegViewMode('slide')}
                  title="Slide View"
                  className={`w-8 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${regViewMode === 'slide'
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-foreground/60 hover:text-foreground'
                    }`}
                >
                  <GalleryHorizontal className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Tournament-Wise Filter Pills */}
            {registrationTournaments.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedRegTournament('ALL')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10.5px] font-bold shrink-0 transition-all border cursor-pointer ${selectedRegTournament === 'ALL'
                      ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                      : 'text-foreground/75 hover:text-foreground'
                    }`}
                  style={
                    selectedRegTournament !== 'ALL'
                      ? { backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }
                      : undefined
                  }
                >
                  <Trophy className="w-3 h-3 shrink-0" />
                  <span>All Tournaments</span>
                  <span className="opacity-75 font-mono">({registrations.length})</span>
                </button>

                {registrationTournaments.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setSelectedRegTournament(t.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10.5px] font-bold shrink-0 transition-all border max-w-[210px] cursor-pointer ${selectedRegTournament === t.key
                        ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                        : 'text-foreground/75 hover:text-foreground'
                      }`}
                    style={
                      selectedRegTournament !== t.key
                        ? { backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }
                        : undefined
                    }
                  >
                    <span className="truncate">{t.name}</span>
                    <span className="opacity-75 font-mono shrink-0">({t.count})</span>
                  </button>
                ))}
              </div>
            )}

            {/* Status Filter Pills (Scoped to Selected Tournament) */}
            <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar pb-1">
              {(['ALL', 'PENDING', 'APPROVED', 'UNPAID', 'PAID', 'REJECTED'] as const).map((filter) => {
                const count =
                  filter === 'ALL'
                    ? tournamentScopedRegistrations.length
                    : filter === 'PENDING'
                      ? tournamentScopedRegistrations.filter((r) => r.status === 'PENDING').length
                      : filter === 'APPROVED'
                        ? tournamentScopedRegistrations.filter((r) => r.status === 'APPROVED').length
                        : filter === 'PAID'
                          ? tournamentScopedRegistrations.filter((r) => r.paymentStatus === 'PAID').length
                          : filter === 'UNPAID'
                            ? tournamentScopedRegistrations.filter((r) => r.paymentStatus !== 'PAID').length
                            : tournamentScopedRegistrations.filter((r) => r.status === 'REJECTED').length;

                return (
                  <button
                    key={filter}
                    onClick={() => setSelectedRegFilter(filter)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 transition-all border cursor-pointer ${selectedRegFilter === filter
                        ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                        : 'bg-surface border-border text-foreground/60 hover:text-foreground'
                      }`}
                  >
                    {filter} {count > 0 && <span className="opacity-75">({count})</span>}
                  </button>
                );
              })}
            </div>

            {filteredRegistrations.length > 0 ? (
              regViewMode === 'slide' ? (
                <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 -mx-4 px-4 hide-scrollbar">
                  {filteredRegistrations.slice(0, 20).map((reg, idx) => (
                    <div
                      key={reg.registrationUuid || reg.uuid || `reg-mob-slide-${idx}`}
                      className="w-[86vw] max-w-[360px] shrink-0 snap-center"
                    >
                      <OrganizerRegistrationCard
                        registration={reg}
                        orgId={org.id}
                        playerPhotos={playerPhotos}
                        onApprove={handleApproveRegistration}
                        onReject={handleRejectRegistration}
                        onPaymentUpdate={handlePaymentUpdate}
                        onPreviewPhoto={setPreviewPhotoData}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredRegistrations.slice(0, 20).map((reg, idx) => (
                    <OrganizerRegistrationCard
                      key={reg.registrationUuid || reg.uuid || `reg-mob-${idx}`}
                      registration={reg}
                      orgId={org.id}
                      playerPhotos={playerPhotos}
                      onApprove={handleApproveRegistration}
                      onReject={handleRejectRegistration}
                      onPaymentUpdate={handlePaymentUpdate}
                      onPreviewPhoto={setPreviewPhotoData}
                    />
                  ))}
                </div>
              )
            ) : (
              <div
                className="p-5 rounded-2xl border text-center space-y-2"
                style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
              >
                <Trophy className="w-7 h-7 text-foreground/30 mx-auto" />
                <p className="text-xs font-bold text-foreground/70">
                  {registrations.length === 0 ? 'No tournament registrations received yet' : `No ${selectedRegFilter.toLowerCase()} entries found`}
                </p>
                <Link
                  href={`/org/${org.id}/tournaments/create`}
                  className="text-[11px] font-bold text-primary hover:underline inline-block"
                >
                  + Host New Tournament
                </Link>
              </div>
            )}
          </div>
        )}

        {/* COACH SPECIFIC MOBILE SECTIONS */}
        {org.type === 'COACH' && (
          <div className="px-4 max-w-7xl mx-auto mt-4 space-y-4">
            {/* 1. Today's Coaching Schedule & Slots */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between pl-1 pr-1">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                    <CalendarDays className="w-3.5 h-3.5" />
                  </div>
                  <h2 className="text-[11px] font-black text-foreground uppercase tracking-wider">
                    Today's Coaching Schedule
                  </h2>
                  <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-primary/15 text-primary border border-primary/25">
                    {coachSchedules.length} Slots
                  </span>
                </div>
                <Link
                  href={`/org/${org.id}/batches`}
                  className="text-[10px] font-black text-primary hover:underline uppercase tracking-wider flex items-center gap-0.5"
                >
                  <span>Calendar</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {coachSchedules.length > 0 ? (
                <div className="space-y-2.5">
                  {coachSchedules.map((session, sIdx) => (
                    <CoachScheduleCard
                      key={`mob-${session.sessionUuid || (session as any).id || sIdx}`}
                      session={session}
                      orgId={org.id}
                      onCheckIn={handleCheckInSession}
                    />
                  ))}
                </div>
              ) : (
                <div
                  className="p-4 rounded-2xl border text-center space-y-1.5"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <CalendarDays className="w-6 h-6 text-foreground/30 mx-auto" />
                  <p className="text-xs font-bold text-foreground/70">No coaching slots scheduled for today</p>
                  <Link
                    href={`/org/${org.id}/batches`}
                    className="text-[11px] font-bold text-primary hover:underline inline-block"
                  >
                    + Schedule Slot
                  </Link>
                </div>
              )}
            </div>

            {/* 2. Enrolled Trainees & Active Clients */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between pl-1 pr-1">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                  <h2 className="text-[11px] font-black text-foreground uppercase tracking-wider">
                    Enrolled Trainees
                  </h2>
                  <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-primary/15 text-primary border border-primary/25">
                    {coachTrainees.length} Active
                  </span>
                </div>
                <Link
                  href={`/org/${org.id}/students`}
                  className="text-[10px] font-black text-primary hover:underline uppercase tracking-wider flex items-center gap-0.5"
                >
                  <span>Roster</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {coachTrainees.length > 0 ? (
                <div className="space-y-2.5">
                  {coachTrainees.map((trainee, tIdx) => (
                    <CoachTraineeCard
                      key={`mob-trainee-${trainee.traineeUuid || (trainee as any).id || tIdx}`}
                      trainee={trainee}
                      orgId={org.id}
                    />
                  ))}
                </div>
              ) : (
                <div
                  className="p-4 rounded-2xl border text-center space-y-1.5"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <Users className="w-6 h-6 text-foreground/30 mx-auto" />
                  <p className="text-xs font-bold text-foreground/70">No trainees enrolled yet</p>
                  <Link
                    href={`/org/${org.id}/students`}
                    className="text-[11px] font-bold text-primary hover:underline inline-block"
                  >
                    + Enroll Trainee
                  </Link>
                </div>
              )}
            </div>

            {/* 3. Coach Credentials & Experience Showcase */}
            <CoachCredentialsCard coachProfile={coachProfile} orgId={org.id} />
          </div>
        )}

        {/* CLUB SPECIFIC MOBILE SECTIONS */}
        {org.type === 'CLUB' && (
          <div className="px-4 max-w-7xl mx-auto mt-4 space-y-4">
            {/* 1. All-Time Top 3 Leaderboard (Mobile) */}
            <ClubLeaderboardPodiumCard
              topThree={allTimeTopThree}
              orgId={org.id}
              loading={loadingMetrics}
            />

            {/* 2. Low Stock Inventory Alerts (Mobile) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between pl-1 pr-1">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                    <AlertTriangle className="w-3.5 h-3.5" />
                  </div>
                  <h2 className="text-[11px] font-black text-foreground uppercase tracking-wider">
                    Low Stock Alerts
                  </h2>
                  <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-primary/15 text-primary border border-primary/25">
                    {lowStockItems.length}
                  </span>
                </div>
                <Link
                  href={`/org/${org.id}/inventory`}
                  className="text-[10px] font-black text-primary hover:underline uppercase tracking-wider flex items-center gap-0.5"
                >
                  <span>Inventory</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {loadingMetrics ? (
                <div className="p-3.5 rounded-2xl bg-surface border border-foreground/5 animate-pulse space-y-2.5">
                  <div className="h-9 bg-foreground/10 rounded-xl" />
                  <div className="h-16 bg-foreground/5 rounded-xl" />
                </div>
              ) : lowStockItems.length > 0 ? (
                <div className="space-y-2.5">
                  {lowStockItems.map((item) => (
                    <ClubInventoryAlertCard
                      key={`mob-${item.itemUuid}`}
                      item={item}
                      orgId={org.id}
                    />
                  ))}
                </div>
              ) : (
                <div
                  className="rounded-[18px] border p-4 text-center space-y-1.5"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <Package className="w-7 h-7 text-emerald-500 mx-auto" />
                  <p className="text-xs font-bold text-foreground/80">
                    {inventoryItems.length === 0
                      ? 'No inventory items added yet'
                      : 'All club supplies & gear in good stock'}
                  </p>
                  <Link href={`/org/${org.id}/inventory`} className="text-[11px] font-bold text-primary hover:underline inline-block">
                    {inventoryItems.length === 0 ? 'Add Supplies →' : 'View Supplies Catalog →'}
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        {/* COMMUNITY SPECIFIC MOBILE SECTIONS */}
        {org.type === 'COMMUNITY' && (
          <div className="px-4 max-w-7xl mx-auto mt-4 space-y-6">
            {/* 1. Upcoming Community Sessions */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between pl-1 pr-1">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                    <Calendar className="w-3.5 h-3.5" />
                  </div>
                  <h2 className="text-[11px] font-black text-foreground uppercase tracking-wider">
                    Community Sessions
                  </h2>
                  <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-primary/15 text-primary border border-primary/25">
                    {communitySessions.length}
                  </span>
                </div>
                <Link
                  href={`/org/${org.id}/sessions`}
                  className="text-[10px] font-black text-primary hover:underline uppercase tracking-wider flex items-center gap-0.5"
                >
                  <span>+ Host Session</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {loadingCommunityData ? (
                <div className="flex items-stretch gap-3 overflow-x-auto pb-3 pt-1 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4">
                  {[1, 2].map((i) => (
                    <div key={i} className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[320px] h-[260px] rounded-3xl border bg-surface/50 animate-pulse" style={{ borderColor: 'var(--athlon-border)' }} />
                  ))}
                </div>
              ) : communitySessions.length > 0 ? (
                <div className="flex items-stretch gap-3 overflow-x-auto pb-3 pt-1 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4">
                  {communitySessions.map((session) => (
                    <div
                      key={session.sessionUuid}
                      className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[320px] max-w-[350px] flex"
                    >
                      <CommunitySessionCard
                        session={session}
                        communityName={org.name}
                        canManage={true}
                        onRsvp={handleCommunitySessionRsvp}
                        className="w-full h-full shadow-md"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 rounded-3xl border text-center space-y-2" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                  <p className="text-xs text-foreground/50">No upcoming sessions scheduled yet.</p>
                  <Link
                    href={`/org/${org.id}/sessions`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-black font-black text-xs hover:bg-primary/90 transition-all"
                  >
                    <span>Schedule First Session</span>
                  </Link>
                </div>
              )}
            </div>

            {/* 2. Active Member Polls & Votes */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between pl-1 pr-1">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                    <Vote className="w-3.5 h-3.5" />
                  </div>
                  <h2 className="text-[11px] font-black text-foreground uppercase tracking-wider">
                    Active Member Polls
                  </h2>
                  <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-primary/15 text-primary border border-primary/25">
                    {communityPolls.length}
                  </span>
                </div>
                <Link
                  href={`/org/${org.id}/feed`}
                  className="text-[10px] font-black text-primary hover:underline uppercase tracking-wider flex items-center gap-0.5"
                >
                  <span>+ Launch Poll</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {loadingCommunityData ? (
                <div className="flex items-stretch gap-3 overflow-x-auto pb-3 pt-1 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4">
                  {[1, 2].map((i) => (
                    <div key={i} className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[320px] h-[220px] rounded-3xl border bg-surface/50 animate-pulse" style={{ borderColor: 'var(--athlon-border)' }} />
                  ))}
                </div>
              ) : communityPolls.length > 0 ? (
                <div className="flex items-stretch gap-3 overflow-x-auto pb-3 pt-1 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4">
                  {communityPolls.map((poll) => (
                    <div
                      key={poll.pollId}
                      className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[320px] max-w-[350px] flex"
                    >
                      <CommunityPollCard
                        poll={poll}
                        communityName={org.name}
                        onVote={handleCommunityPollVote}
                        className="w-full h-full shadow-md"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 rounded-3xl border text-center space-y-2" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                  <p className="text-xs text-foreground/50">No active polls running right now.</p>
                  <Link
                    href={`/org/${org.id}/feed`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-black font-black text-xs hover:bg-primary/90 transition-all"
                  >
                    <span>Launch a Poll</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ACADEMY SPECIFIC MOBILE SECTIONS */}
        {org.type === 'ACADEMY' && (
          <>
            {/* 1. Today's Scheduled Coaching Sessions (Mobile) */}
            <div className="px-4 max-w-7xl mx-auto mt-4">
              <div className="flex items-center justify-between mb-2.5 pl-1 pr-1">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  <h2 className="text-[11px] font-black text-foreground uppercase tracking-wider">
                    Today's Coaching Sessions
                  </h2>
                </div>
                <span className="text-[10px] font-bold text-primary tracking-wider">
                  {loadingMetrics ? 'Loading...' : `${academyDashboard?.upcomingBatches?.length ?? 0} ${(academyDashboard?.upcomingBatches?.length ?? 0) === 1 ? 'Batch' : 'Batches'}`}
                </span>
              </div>

              {loadingMetrics ? (
                <div className="flex items-stretch gap-3 overflow-x-auto pb-3 pt-1 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4">
                  {[1, 2].map((i) => (
                    <div key={i} className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[300px] h-[160px] rounded-[18px] border bg-surface/50 animate-pulse" style={{ borderColor: 'var(--athlon-border)' }} />
                  ))}
                </div>
              ) : (academyDashboard?.upcomingBatches && academyDashboard.upcomingBatches.length > 0) ? (
                <div className="flex items-stretch gap-3 overflow-x-auto pb-3 pt-1 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4">
                  {academyDashboard.upcomingBatches.map((batch) => {
                    const enrolled = Number(batch.enrolledCount || 0);
                    const max = Number(batch.maxCapacity || 1);
                    const capacityPercent = Math.min(100, Math.round((enrolled / max) * 100));

                    return (
                      <div
                        key={batch.batchUuid}
                        className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[300px] md:w-[320px] max-w-[340px]"
                      >
                        <div
                          className="relative rounded-[18px] overflow-hidden shadow-lg border h-full flex flex-col justify-between transition-all duration-300 group hover:border-primary/50"
                          style={{
                            backgroundColor: 'var(--athlon-card)',
                            borderColor: 'var(--athlon-border)',
                          }}
                        >
                          {/* Top Theme Primary Accent Line */}
                          <div className="h-[2.5px] w-full bg-primary" />

                          <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                            {/* Header Row: Level Badge, Sport & Capacity Tag */}
                            <div className="flex items-center justify-between gap-2 border-b border-foreground/5 pb-2">
                              <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 shrink-0">
                                  <Sparkles className="w-2.5 h-2.5 text-primary" />
                                  {batch.level || 'COACHING'}
                                </span>

                                <span className="px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider bg-surface border border-foreground/10 text-foreground/70 shrink-0">
                                  {batch.sportType || 'Badminton'}
                                </span>
                              </div>

                              {/* Slot Tag */}
                              <span className="px-1.5 py-0.5 rounded-md text-[9.5px] font-mono font-black tracking-tight text-primary bg-primary/10 border border-primary/25 shrink-0">
                                {enrolled}/{max}
                              </span>
                            </div>

                            {/* Batch Name & Time */}
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-primary/20 transition-all">
                                <Calendar className="w-3.5 h-3.5 text-primary" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <h3
                                  className="text-xs sm:text-[13px] font-black text-foreground group-hover:text-primary transition-colors tracking-tight line-clamp-1 leading-snug"
                                  title={batch.batchName}
                                >
                                  {batch.batchName}
                                </h3>
                                <div className="flex items-center gap-1 text-[9.5px] font-bold text-foreground/50 truncate mt-0.5">
                                  <Clock className="w-3 h-3 text-primary shrink-0" />
                                  <span className="truncate">
                                    {batch.startTime?.substring(0, 5)} - {batch.endTime?.substring(0, 5)} {batch.daysOfWeek ? `(${batch.daysOfWeek})` : ''}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Bento Detail Bar: Coach, Court & Fill Progress */}
                            <div
                              className="rounded-xl p-2 border space-y-2 text-[10.5px]"
                              style={{
                                backgroundColor: 'var(--athlon-surface)',
                                borderColor: 'var(--athlon-border)',
                              }}
                            >
                              <div className="grid grid-cols-2 gap-2">
                                {/* Coach Info */}
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <div className="w-5 h-5 rounded-md bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-black text-[8.5px] shrink-0">
                                    {(batch.coachName || 'C').charAt(0)}
                                  </div>
                                  <div className="min-w-0">
                                    <span className="text-[8px] uppercase font-bold text-foreground/40 block leading-none">Coach</span>
                                    <span className="text-[10px] font-black text-primary truncate block mt-0.5">
                                      {batch.coachName || 'Unassigned'}
                                    </span>
                                  </div>
                                </div>

                                {/* Court Location */}
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                                  <div className="min-w-0">
                                    <span className="text-[8px] uppercase font-bold text-foreground/40 block leading-none">Court</span>
                                    <span className="text-[10px] font-bold text-foreground/80 truncate block mt-0.5">
                                      {batch.courtName?.split('(')[0]?.trim() || 'Court 1'}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Batch Capacity Bar */}
                              <div className="space-y-1 pt-1 border-t border-foreground/5">
                                <div className="flex items-center justify-between text-[8.5px] font-bold text-foreground/50">
                                  <span>Batch Capacity</span>
                                  <span className="font-mono text-primary">{capacityPercent}% full</span>
                                </div>
                                <div className="h-1 w-full rounded-full bg-foreground/10 overflow-hidden">
                                  <div
                                    className="h-full bg-primary rounded-full transition-all duration-500"
                                    style={{ width: `${capacityPercent}%` }}
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Footer Action Buttons */}
                            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-foreground/5">
                              <Link
                                href={`/org/${org.id}/attendance`}
                                className="py-2 rounded-xl bg-primary text-black font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1 shadow-sm shadow-primary/20 active:scale-95 transition-all text-center"
                              >
                                <ClipboardList className="w-3 h-3" />
                                <span>Roll Call</span>
                              </Link>

                              <Link
                                href={`/org/${org.id}/batches`}
                                className="py-2 rounded-xl bg-surface border text-foreground/80 font-bold text-[11px] uppercase tracking-wider flex items-center justify-center gap-1 hover:bg-white/5 active:scale-95 transition-all text-center"
                                style={{ borderColor: 'var(--athlon-border)' }}
                              >
                                <span>Batch Info</span>
                                <ChevronRight className="w-3 h-3" />
                              </Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div
                  className="rounded-[18px] border p-4 text-center space-y-1.5"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <Calendar className="w-6 h-6 text-foreground/30 mx-auto" />
                  <p className="text-xs font-bold text-foreground/70">No coaching batches scheduled today</p>
                  <Link href={`/org/${org.id}/batches`} className="text-[11px] font-bold text-primary hover:underline inline-block">
                    Create / Manage Batches &rarr;
                  </Link>
                </div>
              )}
            </div>

            {/* 2. Academy Campuses & Training Arenas (Mobile) */}
            <div className="px-4 max-w-7xl mx-auto mt-4">
              <div className="flex items-center justify-between mb-2.5 pl-1 pr-1">
                <div className="flex items-center gap-2">
                  <Building className="w-4 h-4 text-primary" />
                  <h2 className="text-[11px] font-black text-foreground uppercase tracking-wider">
                    Academy Campuses
                  </h2>
                </div>
                <Link
                  href={`/org/${org.id}/centres`}
                  className="text-[10px] font-bold text-primary hover:underline uppercase tracking-wider flex items-center gap-0.5"
                >
                  <span>Explore</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {loadingMetrics ? (
                <div className="flex items-stretch gap-3 overflow-x-auto pb-3 pt-1 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4">
                  {[1, 2].map((i) => (
                    <div key={i} className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[300px] h-[160px] rounded-[18px] border bg-surface/50 animate-pulse" style={{ borderColor: 'var(--athlon-border)' }} />
                  ))}
                </div>
              ) : (academyDashboard?.centres && academyDashboard.centres.length > 0) ? (
                <div className="flex items-stretch gap-3 overflow-x-auto pb-3 pt-1 snap-x scroll-px-4 hide-scrollbar -mx-4 px-4">
                  {academyDashboard.centres.map((centre) => (
                    <div
                      key={centre.centreUuid}
                      className="snap-start shrink-0 w-[calc(100vw-2.5rem)] sm:w-[300px] md:w-[320px] max-w-[340px]"
                    >
                      <div
                        className="relative rounded-[18px] overflow-hidden shadow-lg border h-full flex flex-col justify-between transition-all duration-300 group hover:border-primary/50"
                        style={{
                          backgroundColor: 'var(--athlon-card)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        {/* Top Theme Primary Accent Line */}
                        <div className="h-[2.5px] w-full bg-primary" />

                        <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                          {/* Header Row */}
                          <div className="flex items-center justify-between gap-2 border-b border-foreground/5 pb-2">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 shrink-0">
                              <Building className="w-2.5 h-2.5 text-primary" />
                              Campus Arena
                            </span>

                            <span className="px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                              {centre.status || 'Active'}
                            </span>
                          </div>

                          {/* Centre Name & Location */}
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-primary/20 transition-all">
                              <Building className="w-3.5 h-3.5 text-primary" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h3 className="text-xs sm:text-[13px] font-black text-foreground group-hover:text-primary transition-colors tracking-tight line-clamp-1 leading-snug">
                                {centre.name}
                              </h3>
                              <div className="flex items-center gap-1 text-[9.5px] font-bold text-foreground/45 truncate mt-0.5">
                                <MapPin className="w-3 h-3 text-primary shrink-0" />
                                <span className="truncate">{centre.city || 'Campus'}{centre.operatingHours ? ` • ${centre.operatingHours}` : ''}</span>
                              </div>
                            </div>
                          </div>

                          {/* Bento Metric Strip */}
                          <div
                            className="grid grid-cols-3 gap-2 p-2 rounded-xl border text-center"
                            style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                          >
                            <div>
                              <span className="text-[8px] uppercase font-bold text-foreground/40 block">Courts</span>
                              <span className="text-xs font-black text-foreground font-mono">{centre.facilitiesCount ?? 0}</span>
                            </div>
                            <div>
                              <span className="text-[8px] uppercase font-bold text-foreground/40 block">Batches</span>
                              <span className="text-xs font-black text-foreground font-mono">{centre.activeBatchesCount ?? 0}</span>
                            </div>
                            <div>
                              <span className="text-[8px] uppercase font-bold text-foreground/40 block">Students</span>
                              <span className="text-xs font-black text-primary font-mono">{centre.activeStudentsCount ?? 0}</span>
                            </div>
                          </div>

                          {/* Footer */}
                          <div className="flex items-center justify-between pt-1 border-t border-foreground/5">
                            <span className="text-[9px] text-foreground/50 truncate max-w-[65%]">
                              Sports: <span className="text-foreground font-bold">{centre.sportsAvailable || 'Badminton'}</span>
                            </span>

                            <Link
                              href={`/org/${org.id}/facilities?centreUuid=${centre.centreUuid}`}
                              className="text-[9.5px] font-black uppercase tracking-wider text-primary flex items-center gap-0.5 hover:underline shrink-0"
                            >
                              <span>Courts</span>
                              <ChevronRight className="w-3 h-3" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  className="rounded-[18px] border p-4 text-center space-y-1.5"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <Building className="w-6 h-6 text-foreground/30 mx-auto" />
                  <p className="text-xs font-bold text-foreground/70">No campus locations registered</p>
                  <Link href={`/org/${org.id}/centres`} className="text-[11px] font-bold text-primary hover:underline inline-block">
                    Add Campus Centre &rarr;
                  </Link>
                </div>
              )}
            </div>
          </>
        )}

        {/* VENUE / COURT SPECIFIC MOBILE SECTIONS */}
        {(org.type === 'COURT' || (org.type as string) === 'VENUE_MANAGER') && (
          <div className="px-4 max-w-7xl mx-auto mt-4 space-y-4">
            {/* 1. Live Slot Matrix Fast Access */}
            <div
              className="p-4 rounded-[18px] border relative overflow-hidden bg-gradient-to-br from-card via-surface to-card shadow-md group"
              style={{ borderColor: 'var(--athlon-border)' }}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <span className="text-[9.5px] font-black uppercase tracking-wider text-emerald-500">Live Booking Grid</span>
                </div>
                <span className="text-[9.5px] font-bold text-foreground/50">{venueFacilities.length} Active</span>
              </div>
              <h3 className="text-sm font-black text-foreground mb-0.5">Visual Slot Calendar</h3>
              <p className="text-[11px] text-foreground/60 mb-3">View real-time slot occupancy, book counter walk-ins, and manage holds.</p>
              <Link
                href={`/org/${org.id}/venue/calendar`}
                className="w-full py-2 rounded-xl bg-primary text-black text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm shadow-primary/20 active:scale-95 transition-all"
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Open Live Calendar Matrix</span>
              </Link>
            </div>

            {/* 2. Recent Bookings / Walk-ins */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between pl-1 pr-1">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                    <ClipboardList className="w-3.5 h-3.5" />
                  </div>
                  <h2 className="text-[11px] font-black text-foreground uppercase tracking-wider">
                    Recent Bookings
                  </h2>
                  <span className="px-1.5 py-0.2 rounded-full text-[9px] font-black bg-primary/15 text-primary border border-primary/25">
                    {venueBookings.length}
                  </span>
                </div>
                <Link
                  href={`/org/${org.id}/venue/bookings`}
                  className="text-[10px] font-black text-primary hover:underline uppercase tracking-wider flex items-center gap-0.5"
                >
                  <span>All</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {venueBookings.length > 0 ? (
                <div
                  className="rounded-[20px] border shadow-xs overflow-hidden divide-y divide-border/60"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  {venueBookings.slice(0, 5).map((b, idx) => {
                    const guest = b.guestName || 'Walk-in Player';
                    const initials = guest
                      .split(/\s+/)
                      .map((w: string) => w[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase();

                    const formatShortTime = (t?: string) => {
                      if (!t) return '';
                      const [hStr, mStr] = t.split(':');
                      let h = parseInt(hStr, 10);
                      if (isNaN(h)) return t.substring(0, 5);
                      const ampm = h >= 12 ? 'PM' : 'AM';
                      h = h % 12 || 12;
                      return `${h}:${(mStr || '00').slice(0, 2)} ${ampm}`;
                    };

                    const formatShortDate = (d?: string) => {
                      if (!d) return '';
                      const parsed = new Date(`${d}T00:00:00`);
                      if (isNaN(parsed.getTime())) return d;
                      return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
                    };

                    const payStatus = String(b.paymentStatus || 'UNPAID').toUpperCase();
                    const payBadgeClass =
                      payStatus === 'PAID'
                        ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                        : payStatus === 'PARTIAL'
                          ? 'bg-sky-500/12 text-sky-600 dark:text-sky-400 border-sky-500/25'
                          : payStatus === 'REFUNDED' || payStatus === 'FAILED'
                            ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25'
                            : 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25';

                    return (
                      <Link
                        key={b.bookingUuid || idx}
                        href={`/org/${org.id}/venue/bookings`}
                        className="p-3.5 flex items-center justify-between gap-2.5 hover:bg-surface/70 active:bg-surface transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className="w-9 h-9 rounded-xl bg-primary/12 border border-primary/20 text-primary flex items-center justify-center text-[11px] font-black shrink-0">
                            {initials || 'WP'}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-black text-foreground truncate">{guest}</span>
                              <span
                                className={`px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider border shrink-0 ${
                                  b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'COMPLETED'
                                    ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                                    : b.bookingStatus === 'HELD'
                                      ? 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25'
                                      : 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25'
                                }`}
                              >
                                {b.bookingStatus}
                              </span>
                            </div>
                            <p className="text-[10.5px] text-muted-foreground font-semibold mt-0.5 truncate">
                              {b.facilityName || 'Court'} · {formatShortDate(b.bookingDate)} · {formatShortTime(b.startTime)} – {formatShortTime(b.endTime)}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0 flex flex-col items-end gap-1">
                          <span className="text-xs font-black text-foreground font-mono leading-none">
                            ₹{Number(b.totalAmount || 0).toLocaleString('en-IN')}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider border leading-none ${payBadgeClass}`}>
                            {payStatus}
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div
                  className="p-5 rounded-[20px] border text-center space-y-2 shadow-xs"
                  style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center mx-auto">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-foreground/80">No bookings recorded yet</p>
                  <Link
                    href={`/org/${org.id}/venue/calendar`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary/12 text-primary text-[11px] font-black border border-primary/25"
                  >
                    + Book Counter Walk-in
                  </Link>
                </div>
              )}
            </div>

            {/* 3. Facilities & Turfs Quick List */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between pl-1 pr-1">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                    <Building className="w-3.5 h-3.5" />
                  </div>
                  <h2 className="text-[11px] font-black text-foreground uppercase tracking-wider">
                    Facilities &amp; Turfs
                  </h2>
                </div>
                <Link
                  href={`/org/${org.id}/venue/facilities`}
                  className="text-[10px] font-black text-primary hover:underline uppercase tracking-wider flex items-center gap-0.5"
                >
                  <span>Manage</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className={venueFacilities.length === 1 ? 'grid grid-cols-1 gap-2.5' : 'grid grid-cols-2 gap-2.5'}>
                {venueFacilities.map((fac) => {
                  const sportName = fac.sports?.[0]?.sportName || fac.facilityType || 'Sport';
                  const normalizedSport = String(sportName).toLowerCase();
                  const sport3DImage = normalizedSport.includes('badminton')
                    ? '/images/practice-sports/badminton.jpg?v=4'
                    : normalizedSport.includes('cricket')
                      ? '/images/practice-sports/cricket.jpg?v=2'
                      : normalizedSport.includes('football') || normalizedSport.includes('soccer')
                        ? '/images/practice-sports/football.jpg?v=2'
                        : normalizedSport.includes('volleyball')
                          ? '/images/practice-sports/volleyball.jpg?v=2'
                          : null;
                  const surfaceLabel = (fac.surfaceType || 'Synthetic')
                    .toLowerCase()
                    .replace(/_/g, ' ')
                    .replace(/\b\w/g, (c: string) => c.toUpperCase());
                  const typeLabel = (fac.facilityType || 'Court')
                    .toLowerCase()
                    .replace(/_/g, ' ')
                    .replace(/\b\w/g, (c: string) => c.toUpperCase());
                  const basePrice = fac.pricingRules?.[0]?.price ?? 500;
                  const isSingle = venueFacilities.length === 1;

                  return (
                    <Link
                      key={fac.facilityUuid}
                      href={`/org/${org.id}/venue/facilities`}
                      className="group relative rounded-[20px] border overflow-hidden shadow-xs hover:shadow-md hover:border-primary/45 transition-all active:scale-[0.985] block"
                      style={{
                        backgroundColor: 'var(--athlon-card)',
                        borderColor: 'var(--athlon-border)',
                      }}
                    >
                      {/* Subtle Theme Corner Glow */}
                      <div
                        className="absolute -top-8 -right-8 w-20 h-20 rounded-full opacity-12 blur-2xl pointer-events-none group-hover:opacity-25 transition-opacity"
                        style={{ backgroundColor: 'var(--athlon-primary)' }}
                      />

                      {isSingle ? (
                        /* Single Facility: Sleek Full-Width Horizontal Card */
                        <div className="relative z-10 p-3.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-12 h-12 rounded-2xl p-[3px] bg-white dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.12] shadow-sm shrink-0">
                              <div className="w-full h-full rounded-[13px] overflow-hidden bg-primary/10 flex items-center justify-center">
                                {sport3DImage ? (
                                  <img
                                    src={sport3DImage}
                                    alt={sportName}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Building className="w-5 h-5 text-primary" />
                                )}
                              </div>
                            </div>

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-primary/12 text-primary border border-primary/20">
                                  {sportName}
                                </span>
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8.5px] font-bold bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                  Active
                                </span>
                              </div>
                              <h4 className="text-sm font-black text-foreground tracking-tight truncate mt-1">
                                {fac.name}
                              </h4>
                              <p className="text-[11px] font-semibold text-muted-foreground truncate">
                                {surfaceLabel} · {typeLabel}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0 pl-2 border-l border-border/60">
                            <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                              Base Rate
                            </div>
                            <div className="flex items-baseline justify-end gap-0.5 mt-0.5">
                              <span className="text-base font-mono font-black text-primary leading-none">
                                ₹{basePrice}
                              </span>
                              <span className="text-[10px] font-semibold text-muted-foreground">/hr</span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* Multi-Facility: Compact 2-Column Card */
                        <div className="relative z-10 flex flex-col justify-between h-full">
                          <div className="p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="w-9 h-9 rounded-xl p-[2.5px] bg-white dark:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.12] shadow-xs shrink-0">
                                <div className="w-full h-full rounded-[9px] overflow-hidden bg-primary/10 flex items-center justify-center">
                                  {sport3DImage ? (
                                    <img
                                      src={sport3DImage}
                                      alt={sportName}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <Building className="w-4 h-4 text-primary" />
                                  )}
                                </div>
                              </div>
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8.5px] font-bold bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Active
                              </span>
                            </div>

                            <div className="min-w-0">
                              <span className="text-[9px] font-black uppercase tracking-wider text-primary block truncate">
                                {sportName}
                              </span>
                              <h4 className="text-xs font-black text-foreground truncate leading-tight mt-0.5">
                                {fac.name}
                              </h4>
                              <p className="text-[10px] font-semibold text-muted-foreground truncate mt-0.5">
                                {surfaceLabel} · {typeLabel}
                              </p>
                            </div>
                          </div>

                          <div className="px-3 py-2 border-t border-border/60 bg-surface/55 flex items-center justify-between">
                            <span className="text-[9.5px] font-bold text-muted-foreground">Base</span>
                            <span className="text-xs font-mono font-black text-primary">
                              ₹{basePrice}<span className="text-[9.5px] font-semibold text-muted-foreground">/hr</span>
                            </span>
                          </div>
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (hidden on mobile, visible on md and above)
             - ATHLON COMMAND CONSOLE • REDESIGNED PREMIUM RESPONSIVE GRID
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block min-h-screen pb-24 bg-background">
        {/* Desktop Hero Command Banner */}
        <section
          className="border-b px-8 lg:px-12 py-10 bg-gradient-to-b from-card/90 via-card/50 to-background relative overflow-hidden"
          style={{ borderColor: 'var(--athlon-border)' }}
        >
          {/* Ambient Radar Glow */}
          <div className="absolute top-0 right-1/4 w-[550px] h-[260px] bg-primary/10 rounded-full blur-[110px] pointer-events-none" />
          <div className="absolute bottom-0 left-1/4 w-[450px] h-[220px] bg-yellow-500/5 rounded-full blur-[90px] pointer-events-none" />

          <div className="max-w-7xl mx-auto space-y-8 relative z-10">
            {/* Top Workspace Operations Beacon */}
            <div className="flex items-center gap-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-[11px] font-black uppercase tracking-widest shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>ATHLON WORKSPACE COMMAND • REAL-TIME OPERATIONS</span>
              </div>
            </div>

            {/* Header Strip */}
            <div className="flex items-center justify-between gap-6 flex-wrap">
              <div className="flex items-center gap-5">
                <div
                  className="w-20 h-20 rounded-[26px] border-2 p-1.5 shadow-2xl flex items-center justify-center relative overflow-hidden shrink-0 group"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  {org.logo ? (
                    <img src={org.logo} alt={org.name} className="w-full h-full object-cover rounded-[20px]" />
                  ) : (
                    <div className="w-full h-full rounded-[20px] bg-primary/10 flex items-center justify-center">
                      <OrgIcon className="w-10 h-10 text-primary" />
                    </div>
                  )}
                  <div className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-background shadow-md" />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h1 className="text-3xl lg:text-4xl font-black text-foreground tracking-tight">{org.name}</h1>
                    <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest bg-primary/15 text-primary border border-primary/30 shadow-sm">
                      {org.type === 'COURT' || (org.type as string) === 'VENUE_MANAGER'
                        ? '🏟️ VENUE MANAGER'
                        : org.type === 'ORGANIZER'
                          ? '🏆 TOURNAMENT ORGANIZER'
                          : org.type === 'ACADEMY'
                            ? '🎓 SPORTS ACADEMY'
                            : org.type === 'COMMUNITY'
                              ? '🌐 SPORTS COMMUNITY'
                              : org.type === 'COACH'
                                ? '🧢 PRO COACH'
                                : `${org.type} WORKSPACE`}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${isAdmin
                        ? 'bg-amber-500/15 text-amber-500 dark:text-amber-400 border border-amber-500/30'
                        : isCoach
                          ? 'bg-purple-500/15 text-purple-500 dark:text-purple-400 border border-purple-500/30'
                          : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                      }`}>
                      {isAdmin ? '👑 Owner / Admin' : isCoach ? '🧢 Head Coach' : '👤 Workspace Member'}
                    </span>
                  </div>
                  <p className="text-xs lg:text-sm text-foreground/60 max-w-2xl font-medium leading-relaxed">
                    {isAdmin
                      ? (org.type === 'COURT' || (org.type as string) === 'VENUE_MANAGER'
                        ? 'Central sports facility operations console, visual slot matrix, dynamic pricing & bookings.'
                        : org.type === 'ORGANIZER' || org.type === 'ASSOCIATION'
                          ? 'Tournament operations command, player registrations, bracket draws & live umpire console.'
                          : org.type === 'ACADEMY'
                            ? 'Student academy training batches, coach allocations, QR attendance & fee records.'
                            : org.type === 'COMMUNITY'
                              ? 'Sports circle community desk, pickup games, member polls & tournament draws.'
                              : org.type === 'COACH'
                                ? 'Coaching schedule desk, 1-on-1 sparring slots, client roster & certification showcase.'
                                : 'Central management operations console, event coordination, and financial ledger.')
                      : 'Sports portal • View schedule, booking history, and venue facilities.'}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 shrink-0">
                {isAdmin && (
                  org.type === 'COURT' || (org.type as string) === 'VENUE_MANAGER' ? (
                    <Link
                      href={`/org/${org.id}/venue/calendar`}
                      className="flex items-center gap-2 bg-primary text-black text-xs font-black px-5 py-3 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-lg"
                      style={{ boxShadow: '0 4px 20px var(--athlon-primary-glow)' }}
                    >
                      <CalendarDays className="w-4 h-4" />
                      <span>Live Booking Grid</span>
                    </Link>
                  ) : org.type === 'ACADEMY' ? (
                    <Link
                      href={`/org/${org.id}/students`}
                      className="flex items-center gap-2 bg-primary text-black text-xs font-black px-5 py-3 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-lg"
                      style={{ boxShadow: '0 4px 20px var(--athlon-primary-glow)' }}
                    >
                      <Users className="w-4 h-4" />
                      <span>+ Add Trainee</span>
                    </Link>
                  ) : org.type === 'COMMUNITY' ? (
                    <Link
                      href={`/org/${org.id}/sessions`}
                      className="flex items-center gap-2 bg-primary text-black text-xs font-black px-5 py-3 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-lg"
                      style={{ boxShadow: '0 4px 20px var(--athlon-primary-glow)' }}
                    >
                      <Calendar className="w-4 h-4" />
                      <span>+ Host Session</span>
                    </Link>
                  ) : org.type === 'COACH' ? (
                    <Link
                      href={`/org/${org.id}/batches`}
                      className="flex items-center gap-2 bg-primary text-black text-xs font-black px-5 py-3 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-lg"
                      style={{ boxShadow: '0 4px 20px var(--athlon-primary-glow)' }}
                    >
                      <Clock className="w-4 h-4" />
                      <span>+ Create Slot</span>
                    </Link>
                  ) : (
                    <Link
                      href={`/org/${org.id}/tournaments/create`}
                      className="flex items-center gap-2 bg-primary text-black text-xs font-black px-5 py-3 rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-lg"
                      style={{ boxShadow: '0 4px 20px var(--athlon-primary-glow)' }}
                    >
                      <Trophy className="w-4 h-4" />
                      <span>+ Create Tournament</span>
                    </Link>
                  )
                )}

                <Link
                  href={`/org/${org.id}/settings`}
                  className="flex items-center gap-2 px-5 py-3 rounded-2xl border text-xs font-black uppercase tracking-wider text-foreground/80 hover:text-foreground hover:bg-white/5 transition-all"
                  style={{ borderColor: 'var(--athlon-border)' }}
                >
                  <Settings className="w-4 h-4 text-primary" />
                  <span>{isAdmin ? 'Workspace Settings' : 'Workspace Info'}</span>
                </Link>
              </div>
            </div>

            {/* 4 Workspace Telemetry Highlight Cards */}
            {org.type === 'COURT' || (org.type as string) === 'VENUE_MANAGER' ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Link
                  href={`/org/${org.id}/venue/calendar`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-emerald-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Live Slot Matrix</span>
                    <CalendarDays className="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl lg:text-3xl font-black text-foreground font-mono">Live Grid</span>
                    <span className="text-xs font-bold text-emerald-500 font-mono">Active</span>
                  </div>
                  <span className="text-[11px] text-foreground/50 block">15/30/60m Multi-Court Matrix</span>
                </Link>

                <Link
                  href={`/org/${org.id}/venue/facilities`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-purple-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Active Facilities</span>
                    <Building className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform" />
                  </div>
                  {loadingMetrics ? (
                    <div className="h-8 w-24 bg-foreground/10 rounded animate-pulse my-1" />
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl lg:text-3xl font-black text-foreground font-mono">
                        {venueFacilities.length || 1}
                      </span>
                      <span className="text-xs font-bold text-purple-400 font-mono">Turfs &amp; Courts</span>
                    </div>
                  )}
                  <span className="text-[11px] text-foreground/50 block">Configured Sports Facilities</span>
                </Link>

                <Link
                  href={`/org/${org.id}/venue/bookings`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-blue-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Total Bookings</span>
                    <ClipboardList className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
                  </div>
                  {loadingMetrics ? (
                    <div className="h-8 w-24 bg-foreground/10 rounded animate-pulse my-1" />
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl lg:text-3xl font-black text-foreground font-mono">
                        {venueBookings.length}
                      </span>
                      <span className="text-xs font-bold text-blue-400 font-mono">Slots Reserved</span>
                    </div>
                  )}
                  <span className="text-[11px] text-foreground/50 block">Online app &amp; walk-in bookings</span>
                </Link>

                <Link
                  href={`/org/${org.id}/venue/reports`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-rose-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Venue Revenue</span>
                    <TrendingUp className="w-4 h-4 text-rose-400 group-hover:scale-110 transition-transform" />
                  </div>
                  {loadingMetrics ? (
                    <div className="h-8 w-28 bg-foreground/10 rounded animate-pulse my-1" />
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl lg:text-3xl font-black text-foreground font-mono">
                        ₹{Number(venueTotalRevenue || 0).toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-bold text-emerald-500 font-mono">Settled</span>
                    </div>
                  )}
                  <span className="text-[11px] text-foreground/50 block">Collected slot booking revenue</span>
                </Link>
              </div>
            ) : org.type === 'ACADEMY' ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Link
                  href={`/org/${org.id}/students`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-blue-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Active Students</span>
                    <GraduationCap className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
                  </div>
                  {loadingMetrics ? (
                    <div className="h-8 w-24 bg-foreground/10 rounded animate-pulse my-1" />
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl lg:text-3xl font-black text-foreground font-mono">
                        {academyDashboard?.activeStudents ?? studentsCount ?? 0}
                      </span>
                      <span className="text-xs font-bold text-blue-400 font-mono">
                        {academyDashboard?.activeBatches ?? 0} Batches
                      </span>
                    </div>
                  )}
                  <span className="text-[11px] text-foreground/50 block">Grassroots to Elite Training Roster</span>
                </Link>

                <Link
                  href={`/org/${org.id}/attendance`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-emerald-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Today's Attendance</span>
                    <ClipboardList className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                  </div>
                  {loadingMetrics ? (
                    <div className="h-8 w-24 bg-foreground/10 rounded animate-pulse my-1" />
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl lg:text-3xl font-black text-emerald-500 font-mono">
                        {academyDashboard?.todaysAttendancePercentage != null ? `${academyDashboard.todaysAttendancePercentage}%` : '0%'}
                      </span>
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                        {academyDashboard?.todaysSessionsCount ?? 0} Slots
                      </span>
                    </div>
                  )}
                  <span className="text-[11px] text-foreground/50 block">Live QR &amp; Coach Digital Roll Call</span>
                </Link>

                <Link
                  href={`/org/${org.id}/finances`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-primary/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Coaching Fees</span>
                    <CreditCard className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />
                  </div>
                  {loadingMetrics ? (
                    <div className="h-8 w-28 bg-foreground/10 rounded animate-pulse my-1" />
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl lg:text-3xl font-black text-foreground font-mono">
                        ₹{Number(academyDashboard?.feesCollected || financeSummary?.totalIncome || 0).toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs font-bold text-rose-400 font-mono">
                        ₹{Number(academyDashboard?.pendingFees || 0).toLocaleString('en-IN')} Due
                      </span>
                    </div>
                  )}
                  <span className="text-[11px] text-foreground/50 block">Monthly coaching billing cycle</span>
                </Link>

                <Link
                  href={`/org/${org.id}/centres`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-purple-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Campuses &amp; Courts</span>
                    <Building className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform" />
                  </div>
                  {loadingMetrics ? (
                    <div className="h-8 w-24 bg-foreground/10 rounded animate-pulse my-1" />
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl lg:text-3xl font-black text-foreground font-mono">
                        {academyDashboard?.totalCentres ?? 0} Campuses
                      </span>
                      <span className="text-xs font-bold text-purple-400 font-mono">
                        {academyDashboard?.totalFacilities ?? 0} Courts
                      </span>
                    </div>
                  )}
                  <span className="text-[11px] text-foreground/50 block">
                    {academyDashboard?.facilityUtilizationPercentage != null ? `${academyDashboard.facilityUtilizationPercentage}%` : '0%'} Arena Utilization
                  </span>
                </Link>
              </div>
            ) : org.type === 'ORGANIZER' || org.type === 'ASSOCIATION' ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Link
                  href={`/org/${org.id}/tournaments`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-yellow-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Tournaments Hosted</span>
                    <Trophy className="w-4 h-4 text-yellow-500 group-hover:scale-110 transition-transform" />
                  </div>
                  {loadingMetrics ? (
                    <div className="h-8 w-20 bg-foreground/10 rounded animate-pulse my-1" />
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl lg:text-3xl font-black text-yellow-500 font-mono">{tournaments.length}</span>
                      <span className="text-xs font-bold text-yellow-600 dark:text-yellow-400 font-mono">
                        {tournaments.filter(t => (t as any).status === 'LIVE' || (t as any).status === 'IN_PROGRESS' || (t as any).status === 'ONGOING').length > 0
                          ? `${tournaments.filter(t => (t as any).status === 'LIVE' || (t as any).status === 'IN_PROGRESS' || (t as any).status === 'ONGOING').length} Live`
                          : 'Championships'}
                      </span>
                    </div>
                  )}
                  <span className="text-[11px] text-foreground/50 block">Championships, Draws &amp; Schedules</span>
                </Link>

                <Link
                  href={`/org/${org.id}/inventory`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-emerald-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Tournament Inventory</span>
                    <Package className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />
                  </div>
                  {loadingMetrics ? (
                    <div className="h-8 w-20 bg-foreground/10 rounded animate-pulse my-1" />
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl lg:text-3xl font-black text-primary font-mono">
                        {organizerInventorySummary?.totalQuantity ?? inventorySummary?.totalQuantity ?? inventoryItems.length}
                      </span>
                      <span className="text-xs font-bold text-emerald-500 font-mono">
                        {organizerInventorySummary?.inStockCount ?? inventorySummary?.inStockCount ?? 0} In Stock
                      </span>
                    </div>
                  )}
                  <span className="text-[11px] text-foreground/50 block">
                    {organizerInventorySummary?.lowStockCount ? `${organizerInventorySummary.lowStockCount} low stock alerts` : 'Match gear, shuttles & awards'}
                  </span>
                </Link>

                <Link
                  href={`/org/${org.id}/members`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-blue-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Staff &amp; Umpires</span>
                    <Users className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
                  </div>
                  {loadingMetrics ? (
                    <div className="h-8 w-16 bg-foreground/10 rounded animate-pulse my-1" />
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl lg:text-3xl font-black text-foreground font-mono">{members.length}</span>
                      <span className="text-xs font-bold text-blue-400 font-mono">
                        Crew &amp; Staff
                      </span>
                    </div>
                  )}
                  <span className="text-[11px] text-foreground/50 block">Assigned organizers &amp; court officials</span>
                </Link>

                <Link
                  href={`/org/${org.id}/finances`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-primary/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Tournament Finances</span>
                    <CreditCard className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />
                  </div>
                  {loadingMetrics ? (
                    <div className="h-8 w-24 bg-foreground/10 rounded animate-pulse my-1" />
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl lg:text-3xl font-black text-foreground font-mono">
                        ₹{Number(financeSummary?.totalIncome || 0).toLocaleString('en-IN')}
                      </span>
                      {financeSummary && (
                        <span className={`text-xs font-bold font-mono ${Number(financeSummary.netBalance || 0) >= 0 ? 'text-emerald-500' : 'text-rose-400'}`}>
                          {Number(financeSummary.netBalance || 0) >= 0
                            ? `+₹${Number(financeSummary.netBalance || 0).toLocaleString('en-IN')}`
                            : `-₹${Math.abs(Number(financeSummary.netBalance || 0)).toLocaleString('en-IN')}`}
                        </span>
                      )}
                    </div>
                  )}
                  <span className="text-[11px] text-foreground/50 block">
                    {financeSummary ? `${financeSummary.transactionCount} transactions recorded` : 'Entry fees & tournament expenses'}
                  </span>
                </Link>
              </div>
            ) : org.type === 'COACH' ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Link
                  href={`/org/${org.id}/students`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-blue-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Active Trainees</span>
                    <Users className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl lg:text-3xl font-black text-foreground font-mono">{coachTrainees.length}</span>
                    <span className="text-xs font-bold text-blue-400 font-mono">Athletes</span>
                  </div>
                  <span className="text-[11px] text-foreground/50 block">Enrolled personal training roster</span>
                </Link>

                <Link
                  href={`/org/${org.id}/batches`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-primary/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Today's Slots</span>
                    <Clock className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl lg:text-3xl font-black text-primary font-mono">{coachSchedules.length}</span>
                    <span className="text-xs font-bold text-emerald-500 font-mono">Slots Active</span>
                  </div>
                  <span className="text-[11px] text-foreground/50 block">Scheduled personal drills &amp; sparring</span>
                </Link>

                <Link
                  href={`/org/${org.id}/settings?tab=profile`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-purple-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Coaching Tenure</span>
                    <Award className="w-4 h-4 text-purple-400 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl lg:text-3xl font-black text-foreground font-mono">{coachProfile.experienceYears}+</span>
                    <span className="text-xs font-bold text-purple-400 font-mono">Years Pro</span>
                  </div>
                  <span className="text-[11px] text-foreground/50 block">Certified badminton master coach</span>
                </Link>

                <Link
                  href={`/org/${org.id}/finances`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-emerald-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Coaching Revenue</span>
                    <CreditCard className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl lg:text-3xl font-black text-foreground font-mono">
                      ₹{Number(financeSummary?.totalIncome || 0).toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs font-bold text-emerald-500 font-mono">Collected</span>
                  </div>
                  <span className="text-[11px] text-foreground/50 block">Package fees &amp; 1-on-1 sparring payments</span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Link
                  href={`/org/${org.id}/finances`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-primary/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Monthly Revenue</span>
                    <CreditCard className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />
                  </div>
                  {loadingMetrics ? (
                    <div className="h-8 w-24 bg-foreground/10 rounded animate-pulse my-1" />
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl lg:text-3xl font-black text-foreground font-mono">
                        ₹{Number(financeSummary?.totalIncome || 0).toLocaleString('en-IN')}
                      </span>
                      {financeSummary && (
                        <span className={`text-xs font-bold font-mono ${Number(financeSummary.netBalance || 0) >= 0 ? 'text-emerald-500' : 'text-rose-400'}`}>
                          {Number(financeSummary.netBalance || 0) >= 0
                            ? `+₹${Number(financeSummary.netBalance || 0).toLocaleString('en-IN')}`
                            : `-₹${Math.abs(Number(financeSummary.netBalance || 0)).toLocaleString('en-IN')}`}
                        </span>
                      )}
                    </div>
                  )}
                  <span className="text-[11px] text-foreground/50 block">
                    {financeSummary ? `${financeSummary.transactionCount} transactions recorded` : 'Verified payouts & fee collections'}
                  </span>
                </Link>

                <Link
                  href={org.type === 'COMMUNITY' ? `/org/${org.id}/community-members` : `/org/${org.id}/members`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-blue-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Active Members</span>
                    <Users className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
                  </div>
                  {loadingMetrics ? (
                    <div className="h-8 w-16 bg-foreground/10 rounded animate-pulse my-1" />
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl lg:text-3xl font-black text-foreground font-mono">{members.length}</span>
                      <span className="text-xs font-bold text-blue-400 font-mono">
                        {newMembersThisWeek > 0 ? `+${newMembersThisWeek} this week` : 'Active Roster'}
                      </span>
                    </div>
                  )}
                  <span className="text-[11px] text-foreground/50 block">Registered athlete roster</span>
                </Link>

                <Link
                  href={`/org/${org.id}/tournaments`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-yellow-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Tournaments Active</span>
                    <Trophy className="w-4 h-4 text-yellow-500 group-hover:scale-110 transition-transform" />
                  </div>
                  {loadingMetrics ? (
                    <div className="h-8 w-20 bg-foreground/10 rounded animate-pulse my-1" />
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl lg:text-3xl font-black text-yellow-500 font-mono">{tournaments.length}</span>
                      <span className="text-xs font-bold text-yellow-600 dark:text-yellow-400 font-mono">
                        {tournaments.filter(t => (t as any).status === 'LIVE' || (t as any).status === 'IN_PROGRESS').length > 0
                          ? `${tournaments.filter(t => (t as any).status === 'LIVE' || (t as any).status === 'IN_PROGRESS').length} Live`
                          : 'Scheduled'}
                      </span>
                    </div>
                  )}
                  <span className="text-[11px] text-foreground/50 block">Championships &amp; Opens</span>
                </Link>

                <Link
                  href={`/org/${org.id}/inventory`}
                  className="p-5 rounded-[26px] border space-y-2 relative overflow-hidden shadow-sm hover:shadow-xl hover:border-emerald-500/50 transition-all group block"
                  style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                >
                  <div className="flex items-center justify-between text-foreground/60">
                    <span className="text-[10px] font-black uppercase tracking-wider">Club Supplies &amp; Gear</span>
                    <Package className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />
                  </div>
                  {loadingMetrics ? (
                    <div className="h-8 w-20 bg-foreground/10 rounded animate-pulse my-1" />
                  ) : (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl lg:text-3xl font-black text-primary font-mono">
                        {inventorySummary?.totalQuantity || 0} Units
                      </span>
                      <span className="text-xs font-bold text-emerald-500 font-mono">
                        {inventorySummary?.inStockCount || 0} In Stock
                      </span>
                    </div>
                  )}
                  <span className="text-[11px] text-foreground/50 block">
                    {inventorySummary?.lowStockCount ? `${inventorySummary.lowStockCount} low stock alerts` : 'Shuttles & equipment ready'}
                  </span>
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Desktop Main Content Modules */}
        <main className="max-w-7xl mx-auto px-8 lg:px-12 py-10 space-y-12">
          {/* ORGANIZER SPECIFIC SECTION: LIVE REGISTRATION DESK */}
          {(org.type === 'ORGANIZER' || org.type === 'ASSOCIATION' || tournaments.length > 0 || registrations.length > 0) && (
            <section className="space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shadow-sm">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-foreground tracking-tight">Live Tournament Registrations &amp; Entries</h2>
                    <p className="text-xs text-foreground/50">
                      {registrations.length} total entries received • Approve, collect payment &amp; verify player identity
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 flex-wrap">
                  {/* Slide / List View Switcher */}
                  <div
                    className="inline-flex items-center p-1 rounded-full border shadow-xs"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setRegViewMode('list')}
                      title="List View"
                      className={`w-9 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${regViewMode === 'list'
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-foreground/60 hover:text-foreground'
                        }`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegViewMode('slide')}
                      title="Slide View"
                      className={`w-9 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${regViewMode === 'slide'
                          ? 'bg-primary text-primary-foreground shadow-xs'
                          : 'text-foreground/60 hover:text-foreground'
                        }`}
                    >
                      <GalleryHorizontal className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Filter Tabs */}
                  <div className="flex items-center gap-1 p-1 rounded-2xl border bg-surface/50" style={{ borderColor: 'var(--athlon-border)' }}>
                    {(['ALL', 'PENDING', 'APPROVED', 'UNPAID', 'PAID'] as const).map((tab) => (
                      <button
                        key={tab}
                        onClick={() => setSelectedRegFilter(tab)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${selectedRegFilter === tab
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'text-foreground/60 hover:text-foreground'
                          }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>

                  <Link
                    href={`/org/${org.id}/organizer`}
                    className="px-4 py-2 bg-primary text-primary-foreground font-black text-xs uppercase tracking-wider rounded-xl inline-flex items-center gap-1.5 hover:scale-105 active:scale-95 transition-all shadow-md"
                  >
                    <span>Full Registration Console</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Desktop Tournament-Wise Filter Pills */}
              {registrationTournaments.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
                  <button
                    type="button"
                    onClick={() => setSelectedRegTournament('ALL')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all border cursor-pointer ${selectedRegTournament === 'ALL'
                        ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                        : 'text-foreground/75 hover:text-foreground'
                      }`}
                    style={
                      selectedRegTournament !== 'ALL'
                        ? { backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }
                        : undefined
                    }
                  >
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    <span>All Tournaments</span>
                    <span className="opacity-75 font-mono">({registrations.length})</span>
                  </button>

                  {registrationTournaments.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setSelectedRegTournament(t.key)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all border cursor-pointer ${selectedRegTournament === t.key
                          ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                          : 'text-foreground/75 hover:text-foreground'
                        }`}
                      style={
                        selectedRegTournament !== t.key
                          ? { backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }
                          : undefined
                      }
                    >
                      <span>{t.name}</span>
                      <span className="opacity-75 font-mono">({t.count})</span>
                    </button>
                  ))}
                </div>
              )}

              {filteredRegistrations.length > 0 ? (
                regViewMode === 'slide' ? (
                  <div className="flex gap-5 overflow-x-auto snap-x snap-mandatory pb-3 hide-scrollbar">
                    {filteredRegistrations.map((reg, idx) => (
                      <div
                        key={reg.registrationUuid || reg.uuid || `desk-slide-${idx}`}
                        className="w-[360px] shrink-0 snap-start"
                      >
                        <OrganizerRegistrationCard
                          registration={reg}
                          orgId={org.id}
                          playerPhotos={playerPhotos}
                          onApprove={handleApproveRegistration}
                          onReject={handleRejectRegistration}
                          onPaymentUpdate={handlePaymentUpdate}
                          onPreviewPhoto={setPreviewPhotoData}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredRegistrations.map((reg, idx) => (
                      <OrganizerRegistrationCard
                        key={reg.registrationUuid || reg.uuid || `desk-${idx}`}
                        registration={reg}
                        orgId={org.id}
                        playerPhotos={playerPhotos}
                        onApprove={handleApproveRegistration}
                        onReject={handleRejectRegistration}
                        onPaymentUpdate={handlePaymentUpdate}
                        onPreviewPhoto={setPreviewPhotoData}
                      />
                    ))}
                  </div>
                )
              ) : (
                <div className="p-10 rounded-[28px] border text-center space-y-4" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 mx-auto shadow-inner">
                    <Trophy className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-black text-foreground">No tournament registrations matching selected filter</p>
                    <p className="text-xs text-foreground/50">Change your filter or publish your tournament to start accepting player entries.</p>
                  </div>
                  <Link
                    href={`/org/${org.id}/tournaments`}
                    className="px-5 py-2.5 bg-primary text-black font-black text-xs uppercase tracking-wider rounded-xl inline-flex items-center gap-1.5 shadow-md hover:scale-105 active:scale-95 transition-all"
                  >
                    <span>View Tournaments</span>
                  </Link>
                </div>
              )}
            </section>
          )}

          {/* 2. VENUE / COURT SPECIFIC SECTIONS */}
          {(org.type === 'COURT' || (org.type as string) === 'VENUE_MANAGER') ? (
            <>
              {/* Today's Bookings Section */}
              <section className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shadow-sm">
                      <CalendarDays className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-foreground tracking-tight">Recent Slot Reservations &amp; Walk-ins</h2>
                      <p className="text-xs text-foreground/50">
                        {loadingMetrics ? 'Loading bookings...' : `${venueBookings.length} total bookings recorded • Real-time slot status`}
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/org/${org.id}/venue/bookings`}
                    className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                  >
                    <span>View All Bookings</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>

                {venueBookings.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {venueBookings.map((b, idx) => (
                      <div
                        key={b.bookingUuid || idx}
                        className="p-6 rounded-[28px] border bg-card relative overflow-hidden flex flex-col justify-between shadow-md hover:shadow-xl hover:border-emerald-500/50 transition-all group"
                        style={{
                          backgroundColor: 'var(--athlon-card)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        <div className="h-1 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 absolute top-0 left-0 right-0" />

                        <div className="space-y-3.5">
                          <div className="flex items-center justify-between">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${b.bookingStatus === 'CONFIRMED' || b.bookingStatus === 'COMPLETED'
                                ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                                : b.bookingStatus === 'HELD'
                                  ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                                  : 'bg-rose-500/15 text-rose-500 border-rose-500/30'
                              }`}>
                              {b.bookingStatus}
                            </span>
                            <span className="text-sm font-mono font-black text-foreground">₹{Number(b.totalAmount || 0).toLocaleString()}</span>
                          </div>

                          <div>
                            <h3 className="text-base font-black text-foreground truncate group-hover:text-primary transition-colors">
                              {b.guestName || 'Walk-in Player'}
                            </h3>
                            <p className="text-xs text-foreground/50 flex items-center gap-1.5 mt-1 font-medium">
                              <Clock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              <span>{b.bookingDate} ({b.startTime?.substring(0, 5)} - {b.endTime?.substring(0, 5)})</span>
                            </p>
                          </div>

                          <div
                            className="p-3.5 rounded-2xl border flex items-center justify-between text-xs"
                            style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                          >
                            <span className="font-bold text-foreground truncate">{b.facilityName || 'Main Facility'}</span>
                            <span className="font-mono text-emerald-500 font-bold uppercase">{b.paymentStatus}</span>
                          </div>
                        </div>

                        <div className="pt-3 border-t mt-4 flex items-center justify-between text-xs font-black text-primary" style={{ borderColor: 'var(--athlon-border)' }}>
                          <Link href={`/org/${org.id}/venue/bookings`} className="hover:underline flex items-center gap-1">
                            <span>Booking Details</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                          <span className="text-[10px] text-foreground/40 uppercase font-mono">{b.bookingSource || 'APP'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-10 rounded-[28px] border text-center space-y-4" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 mx-auto shadow-inner">
                      <CalendarDays className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-black text-foreground">No bookings recorded yet</h3>
                      <p className="text-xs text-foreground/50">Open your live court matrix to log walk-in slots or accept online bookings.</p>
                    </div>
                    <Link
                      href={`/org/${org.id}/venue/calendar`}
                      className="px-5 py-2.5 bg-primary text-black font-black text-xs uppercase tracking-wider rounded-xl inline-flex items-center gap-1.5 shadow-md hover:scale-105 active:scale-95 transition-all"
                    >
                      <CalendarDays className="w-4 h-4" />
                      <span>Launch Slot Calendar</span>
                    </Link>
                  </div>
                )}
              </section>

              {/* Facilities Section */}
              <section className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shadow-sm">
                      <Building className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-foreground tracking-tight">Configured Facilities &amp; Turfs</h2>
                      <p className="text-xs text-foreground/50">
                        {venueFacilities.length} multi-sport facilities configured for online &amp; counter booking
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/org/${org.id}/venue/facilities`}
                    className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                  >
                    <span>Manage Facilities</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {venueFacilities.map((fac) => (
                    <div
                      key={fac.facilityUuid}
                      className="p-6 rounded-[28px] border bg-card relative overflow-hidden flex flex-col justify-between shadow-md hover:shadow-xl hover:border-purple-500/50 transition-all group"
                      style={{
                        backgroundColor: 'var(--athlon-card)',
                        borderColor: 'var(--athlon-border)',
                      }}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-500/15 text-purple-400 border border-purple-500/30">
                            {fac.sports?.[0]?.sportName || fac.facilityType}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-500 uppercase">● {fac.status || 'Active'}</span>
                        </div>

                        <div>
                          <h3 className="text-base font-black text-foreground group-hover:text-primary transition-colors">
                            {fac.name}
                          </h3>
                          <p className="text-xs text-foreground/50 mt-1 font-medium">
                            {fac.surfaceType || 'Synthetic'} surface • {fac.facilityType}
                          </p>
                        </div>

                        <div className="p-3.5 rounded-2xl border flex items-center justify-between text-xs" style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}>
                          <span className="text-foreground/60 font-semibold">Base Slot Rate</span>
                          <span className="font-mono font-black text-primary text-sm">₹{fac.pricingRules?.[0]?.price ?? 500}/hr</span>
                        </div>
                      </div>

                      <div className="pt-3 border-t mt-4 flex items-center justify-between text-xs" style={{ borderColor: 'var(--athlon-border)' }}>
                        <Link href={`/org/${org.id}/venue/pricing`} className="text-[11px] font-bold text-foreground/60 hover:text-primary transition-colors">
                          Pricing Rules &rarr;
                        </Link>
                        <Link href={`/org/${org.id}/venue/calendar`} className="text-[11px] font-black text-primary hover:underline">
                          View Calendar
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          ) : org.type === 'COMMUNITY' ? (
            <>
              {/* Upcoming Community Sessions Section */}
              <section className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-sm">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-foreground tracking-tight">Upcoming Community Sessions</h2>
                      <p className="text-xs text-foreground/50">
                        Casual matches, open rosters &amp; weekly club runs for {org.name}
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/org/${org.id}/sessions`}
                    className="px-4 py-2 rounded-xl bg-primary text-black text-xs font-black hover:scale-105 active:scale-95 transition-all flex items-center gap-1 shadow-md"
                  >
                    <span>+ Host Session</span>
                  </Link>
                </div>

                {loadingCommunityData ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-64 rounded-[28px] bg-surface/50 border animate-pulse" style={{ borderColor: 'var(--athlon-border)' }} />
                    ))}
                  </div>
                ) : communitySessions.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {communitySessions.map((session) => (
                      <CommunitySessionCard
                        key={session.sessionUuid}
                        session={session}
                        communityName={org.name}
                        canManage={true}
                        onRsvp={handleCommunitySessionRsvp}
                        className="w-full h-full shadow-lg"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="p-10 rounded-[28px] border text-center space-y-4" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mx-auto shadow-inner">
                      <Calendar className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-black text-foreground">No upcoming community sessions scheduled</h3>
                      <p className="text-xs text-foreground/50">Host regular meetups, training sessions, or casual weekend matches for members.</p>
                    </div>
                    <Link
                      href={`/org/${org.id}/sessions`}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-black font-black text-xs hover:scale-105 active:scale-95 transition-all shadow-md"
                    >
                      Schedule First Session
                    </Link>
                  </div>
                )}
              </section>

              {/* Active Member Polls Section */}
              <section className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-sm">
                      <Vote className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-foreground tracking-tight">Active Member Polls &amp; Votes</h2>
                      <p className="text-xs text-foreground/50">
                        Live voting, member opinions and club decisions for {org.name}
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/org/${org.id}/feed`}
                    className="px-4 py-2 rounded-xl bg-primary text-black text-xs font-black hover:scale-105 active:scale-95 transition-all flex items-center gap-1 shadow-md"
                  >
                    <span>+ Launch Poll</span>
                  </Link>
                </div>

                {loadingCommunityData ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-56 rounded-[28px] bg-surface/50 border animate-pulse" style={{ borderColor: 'var(--athlon-border)' }} />
                    ))}
                  </div>
                ) : communityPolls.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {communityPolls.map((poll) => (
                      <CommunityPollCard
                        key={poll.pollId}
                        poll={poll}
                        communityName={org.name}
                        onVote={handleCommunityPollVote}
                        className="w-full h-full shadow-lg"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="p-10 rounded-[28px] border text-center space-y-4" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mx-auto shadow-inner">
                      <Vote className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-black text-foreground">No active polls running in this community</h3>
                      <p className="text-xs text-foreground/50">Poll your sports circle for preferred game days, venue choices, or jersey designs.</p>
                    </div>
                    <Link
                      href={`/org/${org.id}/feed`}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-black font-black text-xs hover:scale-105 active:scale-95 transition-all shadow-md"
                    >
                      Launch a Poll
                    </Link>
                  </div>
                )}
              </section>
            </>
          ) : org.type === 'ACADEMY' ? (
            <>
              {/* Today's Training Sessions Section */}
              <section className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-sm">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-foreground tracking-tight">Today's Scheduled Coaching Sessions</h2>
                      <p className="text-xs text-foreground/50">
                        {loadingMetrics ? 'Loading sessions...' : `${academyDashboard?.upcomingBatches?.length ?? 0} ${(academyDashboard?.upcomingBatches?.length ?? 0) === 1 ? 'Batch' : 'Batches'} active today • Real-time student check-in`}
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/org/${org.id}/batches`}
                    className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                  >
                    <span>Manage All Batches</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>

                {loadingMetrics ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-64 rounded-[28px] border bg-card/50 animate-pulse" style={{ borderColor: 'var(--athlon-border)' }} />
                    ))}
                  </div>
                ) : (academyDashboard?.upcomingBatches && academyDashboard.upcomingBatches.length > 0) ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {academyDashboard.upcomingBatches.map((batch) => (
                      <div
                        key={batch.batchUuid}
                        className="p-6 rounded-[28px] border bg-card relative overflow-hidden flex flex-col justify-between shadow-md hover:shadow-xl hover:border-primary/50 transition-all group"
                        style={{
                          backgroundColor: 'var(--athlon-card)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        <div className="h-1 w-full bg-gradient-to-r from-primary via-emerald-400 to-blue-500 absolute top-0 left-0 right-0" />

                        <div className="space-y-3.5">
                          <div className="flex items-center justify-between">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-primary/15 text-primary border border-primary/30">
                              {batch.level || 'COACHING'}
                            </span>
                            <span className="text-xs text-foreground/50 font-bold">{batch.sportType || 'Badminton'}</span>
                          </div>

                          <div>
                            <h3 className="text-base font-black text-foreground truncate group-hover:text-primary transition-colors">
                              {batch.batchName}
                            </h3>
                            <p className="text-xs text-foreground/50 flex items-center gap-1.5 mt-1 font-medium">
                              <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                              <span>{batch.startTime?.substring(0, 5)} - {batch.endTime?.substring(0, 5)} {batch.daysOfWeek ? `(${batch.daysOfWeek})` : ''}</span>
                            </p>
                          </div>

                          <div
                            className="grid grid-cols-2 gap-2 p-3.5 rounded-2xl border text-center"
                            style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                          >
                            <div>
                              <span className="text-[9px] uppercase font-bold text-foreground/40 block">Enrolled</span>
                              <span className="text-sm font-black text-foreground font-mono">
                                {batch.enrolledCount ?? 0} / {batch.maxCapacity ?? 0}
                              </span>
                            </div>
                            <div>
                              <span className="text-[9px] uppercase font-bold text-foreground/40 block">Coach</span>
                              <span className="text-sm font-black text-primary truncate block">
                                {batch.coachName || 'Unassigned'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 text-xs text-foreground/50">
                            <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span className="truncate">{batch.courtName || 'Main Court'}</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-3 border-t mt-4" style={{ borderColor: 'var(--athlon-border)' }}>
                          <Link
                            href={`/org/${org.id}/attendance`}
                            className="py-2.5 rounded-xl bg-primary text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-primary/20 hover:scale-105 active:scale-95 transition-all text-center"
                          >
                            <ClipboardList className="w-3.5 h-3.5" />
                            <span>Roll Call</span>
                          </Link>

                          <Link
                            href={`/org/${org.id}/batches`}
                            className="py-2.5 rounded-xl bg-surface border text-foreground/80 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1 hover:bg-white/5 transition-all text-center"
                            style={{ borderColor: 'var(--athlon-border)' }}
                          >
                            <span>Batch Info</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className="p-10 rounded-[28px] border text-center space-y-4"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mx-auto shadow-inner">
                      <Calendar className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-black text-foreground">No coaching sessions scheduled today</h3>
                      <p className="text-xs text-foreground/50">Configure your batch roster, training timings, and court allocations.</p>
                    </div>
                    <Link
                      href={`/org/${org.id}/batches`}
                      className="px-5 py-2.5 bg-primary text-black font-black text-xs uppercase tracking-wider rounded-xl inline-flex items-center gap-1.5 shadow-md hover:scale-105 active:scale-95 transition-all"
                    >
                      <span>Manage Batches</span>
                    </Link>
                  </div>
                )}
              </section>

              {/* Campus Centres Section */}
              <section className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shadow-sm">
                      <Building className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-foreground tracking-tight">Academy Campuses &amp; Training Arenas</h2>
                      <p className="text-xs text-foreground/50">
                        {loadingMetrics ? 'Loading campuses...' : `${academyDashboard?.centres?.length ?? 0} Campus ${(academyDashboard?.centres?.length ?? 0) === 1 ? 'location' : 'locations'} • Multi-court sports infrastructure`}
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/org/${org.id}/centres`}
                    className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                  >
                    <span>Manage Campuses</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {loadingMetrics ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {[1, 2].map((i) => (
                      <div key={i} className="p-6 rounded-[28px] border bg-card/50 h-[220px] animate-pulse" style={{ borderColor: 'var(--athlon-border)' }} />
                    ))}
                  </div>
                ) : (academyDashboard?.centres && academyDashboard.centres.length > 0) ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {academyDashboard.centres.map((centre) => (
                      <div
                        key={centre.centreUuid}
                        className="p-6 rounded-[28px] border bg-card space-y-4 shadow-md hover:shadow-xl hover:border-purple-500/50 transition-all group"
                        style={{
                          backgroundColor: 'var(--athlon-card)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <div className="w-12 h-12 rounded-2xl bg-surface border border-white/10 flex items-center justify-center text-primary shrink-0 shadow-md">
                              <Building className="w-6 h-6" />
                            </div>
                            <div>
                              <h3 className="text-base font-extrabold text-foreground group-hover:text-purple-400 transition-colors">
                                {centre.name}
                              </h3>
                              <p className="text-xs text-foreground/50 flex items-center gap-1 mt-1 font-medium">
                                <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                <span>{centre.city || 'Campus'}{centre.operatingHours ? ` • ${centre.operatingHours}` : ''}</span>
                              </p>
                            </div>
                          </div>

                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/15 text-purple-400 border border-purple-500/30">
                            {centre.status || 'ACTIVE'}
                          </span>
                        </div>

                        <div
                          className="grid grid-cols-3 gap-2 p-3.5 rounded-2xl border text-center"
                          style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                        >
                          <div>
                            <span className="text-[9px] uppercase font-bold text-foreground/40 block">Courts / Units</span>
                            <span className="text-sm font-black text-foreground font-mono">{centre.facilitiesCount ?? 0}</span>
                          </div>
                          <div>
                            <span className="text-[9px] uppercase font-bold text-foreground/40 block">Active Batches</span>
                            <span className="text-sm font-black text-foreground font-mono">{centre.activeBatchesCount ?? 0}</span>
                          </div>
                          <div>
                            <span className="text-[9px] uppercase font-bold text-foreground/40 block">Students</span>
                            <span className="text-sm font-black text-primary font-mono">{centre.activeStudentsCount ?? 0}</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-3 border-t" style={{ borderColor: 'var(--athlon-border)' }}>
                          <span className="text-xs text-foreground/50 truncate">
                            Sports: <span className="text-foreground font-semibold">{centre.sportsAvailable || 'Badminton'}</span>
                          </span>

                          <Link
                            href={`/org/${org.id}/facilities?centreUuid=${centre.centreUuid}`}
                            className="text-xs font-bold text-primary hover:underline shrink-0 flex items-center gap-1"
                          >
                            <span>View Courts</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className="p-10 rounded-[28px] border text-center space-y-4"
                    style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                  >
                    <div className="w-14 h-14 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mx-auto shadow-inner">
                      <Building className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-black text-foreground">No campus locations registered</h3>
                      <p className="text-xs text-foreground/50">Add sports campuses, training arenas, and courts.</p>
                    </div>
                    <Link
                      href={`/org/${org.id}/centres`}
                      className="px-5 py-2.5 bg-primary text-black font-black text-xs uppercase tracking-wider rounded-xl inline-flex items-center gap-1.5 shadow-md hover:scale-105 active:scale-95 transition-all"
                    >
                      <span>Add Campus Centre</span>
                    </Link>
                  </div>
                )}
              </section>
            </>
          ) : (
            <>
              {/* COACH SPECIFIC DESKTOP SECTIONS */}
              {org.type === 'COACH' && (
                <>
                  {/* Today's Coaching Schedule Section */}
                  <section className="space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-sm">
                          <CalendarDays className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="text-xl font-black text-foreground tracking-tight">Today's Coaching Schedule &amp; Training Slots</h2>
                          <p className="text-xs text-foreground/50">
                            Personal 1-on-1, small squads, and tactical sparring sessions scheduled for today
                          </p>
                        </div>
                      </div>

                      <Link
                        href={`/org/${org.id}/batches`}
                        className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                      >
                        <span>Full Schedule &amp; Calendar</span>
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>

                    {coachSchedules.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {coachSchedules.map((session, sIdx) => (
                          <CoachScheduleCard
                            key={`desk-${session.sessionUuid || (session as any).id || sIdx}`}
                            session={session}
                            orgId={org.id}
                            onCheckIn={handleCheckInSession}
                          />
                        ))}
                      </div>
                    ) : (
                      <div
                        className="p-10 rounded-[28px] border text-center space-y-4"
                        style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                      >
                        <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mx-auto shadow-inner">
                          <CalendarDays className="w-7 h-7" />
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-base font-black text-foreground">No coaching slots scheduled for today</h3>
                          <p className="text-xs text-foreground/50">Add time slots, client focus areas, and court venues.</p>
                        </div>
                        <Link
                          href={`/org/${org.id}/batches`}
                          className="px-5 py-2.5 bg-primary text-black font-black text-xs uppercase tracking-wider rounded-xl inline-flex items-center gap-1.5 shadow-md hover:scale-105 active:scale-95 transition-all"
                        >
                          <span>+ Create Coaching Slot</span>
                        </Link>
                      </div>
                    )}
                  </section>

                  {/* Enrolled Trainees Section */}
                  <section className="space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-sm">
                          <Users className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="text-xl font-black text-foreground tracking-tight">Enrolled Trainees &amp; Client Roster</h2>
                          <p className="text-xs text-foreground/50">
                            Active personal training clients, package assignments, and fee renewal status
                          </p>
                        </div>
                      </div>

                      <Link
                        href={`/org/${org.id}/students`}
                        className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                      >
                        <span>Manage Trainees Roster</span>
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>

                    {coachTrainees.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {coachTrainees.map((trainee, tIdx) => (
                          <CoachTraineeCard
                            key={`desk-trainee-${trainee.traineeUuid || (trainee as any).id || tIdx}`}
                            trainee={trainee}
                            orgId={org.id}
                          />
                        ))}
                      </div>
                    ) : (
                      <div
                        className="p-10 rounded-[28px] border text-center space-y-4"
                        style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                      >
                        <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500 mx-auto shadow-inner">
                          <Users className="w-7 h-7" />
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-base font-black text-foreground">No trainees enrolled yet</h3>
                          <p className="text-xs text-foreground/50">Enroll personal training students, allocate packages, and track skill progression.</p>
                        </div>
                        <Link
                          href={`/org/${org.id}/students`}
                          className="px-5 py-2.5 bg-primary text-black font-black text-xs uppercase tracking-wider rounded-xl inline-flex items-center gap-1.5 shadow-md hover:scale-105 active:scale-95 transition-all"
                        >
                          <span>+ Enroll New Trainee</span>
                        </Link>
                      </div>
                    )}
                  </section>

                  {/* Coach Credentials Showcase */}
                  <section className="space-y-5">
                    <CoachCredentialsCard coachProfile={coachProfile} orgId={org.id} />
                  </section>
                </>
              )}

              {/* CLUB SPECIFIC SECTIONS */}
              {org.type === 'CLUB' && (
                <>
                  {/* All-Time Leaderboard Track / Podium Section */}
                  <section className="space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-500 shadow-sm">
                          <Trophy className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="text-xl font-black text-foreground tracking-tight">Club Leaderboard • All-Time Top 3</h2>
                          <p className="text-xs text-foreground/50">
                            {loadingMetrics
                              ? 'Calculating standings...'
                              : `${allTimeLeaderboard.length} athletes ranked • Computed from official club match records`}
                          </p>
                        </div>
                      </div>

                      <Link
                        href={`/org/${org.id}/leaderboard`}
                        className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                      >
                        <span>Full Club Ladder</span>
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>

                    <ClubLeaderboardPodiumCard
                      topThree={allTimeTopThree}
                      orgId={org.id}
                      loading={loadingMetrics}
                    />
                  </section>

                  {/* Low Stock Inventory Section */}
                  <section className="space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shadow-sm">
                          <AlertTriangle className="w-5 h-5" />
                        </div>
                        <div>
                          <h2 className="text-xl font-black text-foreground tracking-tight">Low Stock Inventory &amp; Supplies Radar</h2>
                          <p className="text-xs text-foreground/50">
                            {loadingMetrics
                              ? 'Loading supplies...'
                              : `${lowStockItems.length} ${lowStockItems.length === 1 ? 'item requires' : 'items require'} restock attention`}
                          </p>
                        </div>
                      </div>

                      <Link
                        href={`/org/${org.id}/inventory`}
                        className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                      >
                        <span>Manage All Inventory</span>
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>

                    {loadingMetrics ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {[1, 2, 3, 4].map((i) => (
                          <div key={i} className="h-44 rounded-2xl border bg-card/50 animate-pulse" style={{ borderColor: 'var(--athlon-border)' }} />
                        ))}
                      </div>
                    ) : lowStockItems.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {lowStockItems.map((item) => (
                          <div key={`desk-${item.itemUuid}`}>
                            <ClubInventoryAlertCard
                              item={item}
                              orgId={org.id}
                            />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div
                        className="p-10 rounded-[28px] border text-center space-y-4"
                        style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}
                      >
                        <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 mx-auto shadow-inner">
                          <Package className="w-7 h-7" />
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-base font-black text-foreground">All supplies adequately stocked</h3>
                          <p className="text-xs text-foreground/50">Shuttles, tubes, balls, and equipment are ready for club play.</p>
                        </div>
                        <Link href={`/org/${org.id}/inventory`} className="text-xs font-bold text-primary hover:underline inline-block pt-1">
                          Manage Supplies Catalog &rarr;
                        </Link>
                      </div>
                    )}
                  </section>
                </>
              )}

              {/* Active Tournaments & Championships Section */}
              <section className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-500 shadow-sm">
                      <Trophy className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-foreground tracking-tight">
                        {org.type === 'CLUB' ? 'Club Tournaments & Draws' : 'Active Tournaments & Championships'}
                      </h2>
                      <p className="text-xs text-foreground/50">
                        {org.type === 'CLUB'
                          ? 'Internal member tournaments, friendly knockouts, and scorecards'
                          : 'Manage draws, schedules, umpire allocations, and results'}
                      </p>
                    </div>
                  </div>

                  {isAdmin && (
                    <Link
                      href={`/org/${org.id}/tournaments/create`}
                      className="px-4 py-2 bg-primary text-black font-black text-xs uppercase tracking-wider rounded-xl inline-flex items-center gap-1.5 hover:scale-105 active:scale-95 transition-all shadow-md"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      <span>+ Create Tournament</span>
                    </Link>
                  )}
                </div>

                {displayedTournaments.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {displayedTournaments.map((tournament) => (
                      <div
                        key={tournament.id}
                        className="p-6 rounded-[28px] border bg-card relative overflow-hidden flex flex-col justify-between shadow-md hover:shadow-xl hover:border-yellow-500/50 transition-all group"
                        style={{
                          backgroundColor: 'var(--athlon-card)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        <div className="h-1.5 w-full bg-gradient-to-r from-yellow-500 via-amber-400 to-primary absolute top-0 left-0 right-0" />

                        <div className="space-y-3.5">
                          <div className="flex items-center justify-between">
                            <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-yellow-500/15 text-yellow-500 border border-yellow-500/30">
                              {tournament.type}
                            </span>
                            <span className="text-xs text-foreground/50 font-bold">{tournament.sport}</span>
                          </div>

                          <h3 className="text-base font-black text-foreground truncate group-hover:text-yellow-500 transition-colors">
                            {tournament.title}
                          </h3>

                          <div
                            className="grid grid-cols-2 gap-2 p-3.5 rounded-2xl border text-center"
                            style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                          >
                            <div>
                              <span className="text-[9px] uppercase font-bold text-foreground/40 block">Teams / Entrants</span>
                              <span className="text-sm font-black text-foreground font-mono">{tournament.teams}</span>
                            </div>
                            <div>
                              <span className="text-[9px] uppercase font-bold text-foreground/40 block">Total Fixtures</span>
                              <span className="text-sm font-black text-primary font-mono">{tournament.matches}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 text-xs text-foreground/50">
                            <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span className="truncate">{tournament.venue}</span>
                          </div>
                        </div>

                        <div className="pt-4 mt-2 border-t flex items-center gap-2" style={{ borderColor: 'var(--athlon-border)' }}>
                          <Link
                            href={`/org/${org.id}/tournaments`}
                            className="flex-1 py-2.5 rounded-xl bg-surface border border-yellow-500/30 text-yellow-500 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-yellow-500/10 transition-all text-center"
                          >
                            <span>Manage Event</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>

                          <Link
                            href={`/org/${org.id}/match-setup`}
                            className="px-3.5 py-2.5 rounded-xl bg-primary text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
                            title="Court Desk & Umpires"
                          >
                            <Play className="w-3.5 h-3.5 fill-black" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-10 rounded-[28px] border text-center space-y-4" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <div className="w-14 h-14 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-500 mx-auto shadow-inner">
                      <Trophy className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-black text-foreground">No tournaments hosted yet</h3>
                      <p className="text-xs text-foreground/50">Create your first tournament championship with knockout brackets, pool draws, and umpire live scoring.</p>
                    </div>
                    <Link
                      href={`/org/${org.id}/tournaments/create`}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-black font-black text-xs uppercase tracking-wider shadow-md hover:scale-105 active:scale-95 transition-all"
                    >
                      <Trophy className="w-4 h-4" />
                      <span>+ Create First Tournament</span>
                    </Link>
                  </div>
                )}
              </section>

              {/* Courtside Live Scoring & Streams Section */}
              <section className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 shadow-sm">
                      <Radio className="w-5 h-5 animate-pulse" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-foreground tracking-tight">Courtside Live Stream &amp; Scoring Console</h2>
                      <p className="text-xs text-foreground/50">Real-time point-by-point umpire radar and stream broadcast links</p>
                    </div>
                  </div>

                  <Link
                    href={`/org/${org.id}/livestream`}
                    className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                  >
                    <span>Broadcast Hub</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>

                {liveMatches.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {liveMatches.map((court, idx) => (
                      <div
                        key={court.matchId || `match-${idx}`}
                        className="p-6 rounded-[28px] border bg-card relative overflow-hidden flex flex-col justify-between shadow-md hover:shadow-xl hover:border-red-500/50 transition-all group"
                        style={{
                          backgroundColor: 'var(--athlon-card)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        <div className="h-1.5 w-full bg-red-500 animate-pulse absolute top-0 left-0 right-0" />

                        <div className="space-y-3.5">
                          <div className="flex items-center justify-between">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-500/15 text-red-500 border border-red-500/30 flex items-center gap-1.5 font-bold">
                              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                              <span>{(court as any).courtName || `Court ${idx + 1}`}</span>
                            </span>
                            <span className="text-xs text-foreground/50 font-bold">{court.status}</span>
                          </div>

                          <div>
                            <span className="text-[10px] uppercase font-bold text-foreground/40 block truncate">
                              {court.sportType || 'Badminton Match'}
                            </span>
                            <h3 className="text-sm font-black text-foreground truncate mt-1">
                              {court.teamAPlayers || 'Team A'} vs {court.teamBPlayers || 'Team B'}
                            </h3>
                          </div>

                          <div
                            className="p-3.5 rounded-2xl border flex items-center justify-between text-center"
                            style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
                          >
                            <span className="text-[10px] font-extrabold uppercase text-foreground/50">Current Score</span>
                            <span className="text-base font-black text-red-500 font-mono">{court.score || '0 - 0'}</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-3 border-t mt-4" style={{ borderColor: 'var(--athlon-border)' }}>
                          <Link
                            href={`/org/${org.id}/match-setup`}
                            className="py-2.5 rounded-xl bg-surface border border-red-500/30 text-red-500 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-red-500/10 transition-all text-center"
                          >
                            <Play className="w-3.5 h-3.5" /> <span>Umpire</span>
                          </Link>

                          <Link
                            href={`/org/${org.id}/livestream`}
                            className="py-2.5 rounded-xl bg-red-500 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-red-500/25 hover:bg-red-600 transition-all text-center"
                          >
                            <Video className="w-3.5 h-3.5" /> <span>Broadcast</span>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-10 rounded-[28px] border text-center space-y-4" style={{ backgroundColor: 'var(--athlon-card)', borderColor: 'var(--athlon-border)' }}>
                    <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 mx-auto shadow-inner">
                      <Radio className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-base font-black text-foreground">No courts live right now</h3>
                      <p className="text-xs text-foreground/50">When matches are active on courts, point-by-point umpire scores and stream broadcasts will appear here in real time.</p>
                    </div>
                    <div className="flex items-center justify-center gap-3">
                      <Link
                        href={`/org/${org.id}/match-setup`}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-black text-xs uppercase tracking-wider shadow-md transition-all"
                      >
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>Launch Umpire Desk</span>
                      </Link>
                      <Link
                        href={`/org/${org.id}/livestream`}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-surface border border-red-500/30 text-red-500 font-black text-xs uppercase tracking-wider hover:bg-red-500/10 transition-all"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>Livestream Hub</span>
                      </Link>
                    </div>
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {/* Quick Log Usage Modal */}
      {selectedItemForUsage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div
            className="w-full max-w-md rounded-[28px] border p-6 shadow-2xl space-y-5 relative"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--athlon-border)' }}>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 font-black">
                  🏸
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-foreground">Log Usage</h3>
                  <p className="text-xs text-foreground/50">
                    {selectedItemForUsage.itemName} ({selectedItemForUsage.quantity} {selectedItemForUsage.unit || 'Pieces'} available)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedItemForUsage(null)}
                className="p-1.5 rounded-full text-foreground/40 hover:text-foreground hover:bg-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-foreground/60 mb-1.5">
                  Quantity Consumed ({selectedItemForUsage.unit || 'Pieces'})
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 5].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setUsageAmount(amt.toString())}
                      className={`flex-1 py-2 rounded-xl text-xs font-black transition-all border ${usageAmount === amt.toString()
                        ? 'bg-amber-500 text-black border-amber-500 shadow-md'
                        : 'bg-surface border-foreground/10 text-foreground/70 hover:text-foreground'
                        }`}
                    >
                      {amt}
                    </button>
                  ))}
                  <input
                    type="number"
                    min="1"
                    max={selectedItemForUsage.quantity}
                    value={usageAmount}
                    onChange={(e) => setUsageAmount(e.target.value)}
                    className="w-16 px-3 py-2 rounded-xl bg-surface border border-foreground/10 text-xs font-black text-center text-foreground focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {members.length > 0 && (
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-wider text-foreground/60 mb-1.5">
                    Issued to / Member (Optional)
                  </label>
                  <select
                    value={usageMemberUuid}
                    onChange={(e) => setUsageMemberUuid(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-foreground/10 text-xs font-bold text-foreground focus:outline-none focus:border-primary"
                  >
                    <option value="">Select Club Member...</option>
                    {members.map((m: any) => (
                      <option key={m.memberUuid || m.userUuid || m.id} value={m.memberUuid || m.userUuid || m.id}>
                        {m.name || m.user?.name || m.user?.displayName || 'Member'} ({m.role || 'MEMBER'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-black uppercase tracking-wider text-foreground/60 mb-1.5">
                  Match / Session Note
                </label>
                <input
                  type="text"
                  placeholder="e.g. Court 1 Evening Match Play"
                  value={usageNotes}
                  onChange={(e) => setUsageNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-foreground/10 text-xs font-bold text-foreground focus:outline-none focus:border-primary placeholder:text-foreground/30"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedItemForUsage(null)}
                className="flex-1 py-2.5 rounded-xl border border-foreground/10 text-foreground/70 font-bold text-xs hover:bg-white/5 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isUsageSubmitting || !usageAmount || parseInt(usageAmount, 10) <= 0}
                onClick={handleLogUsageSubmit}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs shadow-lg shadow-amber-500/20 active:scale-95 transition-all disabled:opacity-40"
              >
                {isUsageSubmitting ? 'Logging...' : 'Confirm Usage'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Community Upgrade / Plan Modal */}
      {/* ─── Redesigned Luxury Community PRO Upgrade Modal ─── */}
      {/* ─── Community PRO Upgrade Modal (Light & Dark Theme Adaptive) ─── */}
      {isUpgradeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 dark:bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
          <div
            className="w-full max-w-lg rounded-[32px] border border-amber-500/30 shadow-2xl relative overflow-hidden text-foreground p-5 sm:p-7 space-y-5 animate-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto hide-scrollbar"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'rgba(245, 158, 11, 0.35)',
            }}
          >
            {/* Ambient Multi-Layer Glow Rays */}
            <div className="absolute -top-24 -right-24 w-60 h-60 rounded-full bg-gradient-to-br from-amber-500/15 dark:from-amber-500/25 via-yellow-500/10 dark:via-yellow-500/15 to-transparent blur-3xl pointer-events-none" />
            <div className="absolute top-1/2 -left-20 w-48 h-48 rounded-full bg-amber-600/10 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-20 right-1/4 w-56 h-56 rounded-full bg-yellow-500/10 blur-3xl pointer-events-none" />

            {/* Top Close Button */}
            <button
              onClick={() => setIsUpgradeModalOpen(false)}
              className="absolute top-4 right-4 sm:top-5 sm:right-5 w-8 h-8 rounded-full border flex items-center justify-center text-foreground/60 hover:text-foreground transition-all z-20 cursor-pointer active:scale-95"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header Hero Section */}
            <div className="relative z-10 text-center space-y-3 pt-1 sm:pt-2">
              {/* Floating Glowing Badge */}
              <div className="relative mx-auto w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center">
                <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-amber-400 to-yellow-500 opacity-25 dark:opacity-35 blur-lg animate-pulse" />
                <div className="relative w-full h-full rounded-2xl sm:rounded-3xl bg-gradient-to-b from-amber-300 via-amber-400 to-yellow-500 p-[1.5px] shadow-2xl shadow-amber-500/30">
                  <div
                    className="w-full h-full rounded-[14px] sm:rounded-[22px] flex items-center justify-center"
                    style={{ backgroundColor: 'var(--athlon-surface)' }}
                  >
                    <Trophy className="w-8 h-8 sm:w-10 sm:h-10 text-amber-500 dark:text-amber-400 filter drop-shadow-[0_4px_10px_rgba(245,158,11,0.4)]" />
                    <div className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center shadow-md">
                      <Crown className="w-3.5 h-3.5 text-black fill-black" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Title & Tagline */}
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[10px] font-black uppercase tracking-widest shadow-sm">
                  <Sparkles className="w-3 h-3 text-amber-500 dark:text-amber-400" />
                  <span>ATHLON SPORTS PRO TIER</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
                  {communityDetails?.planType === 'COMMUNITY_PRO' ? (
                    'Community PRO Workspace Active'
                  ) : (
                    <>
                      Upgrade to{' '}
                      <span className="bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 dark:from-amber-200 dark:via-yellow-400 dark:to-amber-500 bg-clip-text text-transparent">
                        Community PRO
                      </span>
                    </>
                  )}
                </h3>
                <p className="text-xs text-foreground/65 max-w-sm mx-auto leading-relaxed font-medium">
                  {communityDetails?.planType === 'COMMUNITY_PRO'
                    ? 'Your circle has full championship tournament access, ref desk live scoring & leaderboards.'
                    : 'Turn your casual sports circle into a competitive tournament powerhouse.'}
                </p>
              </div>
            </div>

            {/* 2x2 Feature Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 relative z-10">
              {/* Feature 1 */}
              <div
                className="p-3.5 rounded-2xl border transition-all flex items-start gap-3 group"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 group-hover:scale-105 transition-transform">
                  <Trophy className="w-4 h-4" />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <h4 className="text-xs font-black text-foreground">Knockout Cups</h4>
                  <p className="text-[10.5px] text-foreground/60 leading-tight">
                    Single &amp; double elimination brackets with automated seeding.
                  </p>
                </div>
              </div>

              {/* Feature 2 */}
              <div
                className="p-3.5 rounded-2xl border transition-all flex items-start gap-3 group"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <div className="w-9 h-9 rounded-xl bg-yellow-500/15 border border-yellow-500/30 flex items-center justify-center text-yellow-600 dark:text-yellow-400 shrink-0 group-hover:scale-105 transition-transform">
                  <Award className="w-4 h-4" />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <h4 className="text-xs font-black text-foreground">League Pool Draws</h4>
                  <p className="text-[10.5px] text-foreground/60 leading-tight">
                    Round-robin groups with live standings &amp; points tables.
                  </p>
                </div>
              </div>

              {/* Feature 3 */}
              <div
                className="p-3.5 rounded-2xl border transition-all flex items-start gap-3 group"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 group-hover:scale-105 transition-transform">
                  <Zap className="w-4 h-4" />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <h4 className="text-xs font-black text-foreground">Live Court Ref Desk</h4>
                  <p className="text-[10.5px] text-foreground/60 leading-tight">
                    Point-by-point referee desk with public live spectator scoreboard.
                  </p>
                </div>
              </div>

              {/* Feature 4 */}
              <div
                className="p-3.5 rounded-2xl border transition-all flex items-start gap-3 group"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <div className="w-9 h-9 rounded-xl bg-yellow-500/15 border border-yellow-500/30 flex items-center justify-center text-yellow-600 dark:text-yellow-400 shrink-0 group-hover:scale-105 transition-transform">
                  <Medal className="w-4 h-4" />
                </div>
                <div className="space-y-0.5 min-w-0">
                  <h4 className="text-xs font-black text-foreground">Leaderboard &amp; Badges</h4>
                  <p className="text-[10.5px] text-foreground/60 leading-tight">
                    Elo rankings, championship hall of fame &amp; winner medals.
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Tier Comparison Strip */}
            <div
              className="p-3 rounded-2xl border flex items-center justify-between text-xs relative z-10"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500 dark:bg-blue-400 animate-pulse" />
                <span className="text-[11px] text-foreground/60 font-semibold">Free Tier:</span>
                <span className="text-[11px] text-foreground font-bold">Casual Play &amp; Feed</span>
              </div>
              <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-black text-[11px]">
                <span>PRO:</span>
                <span className="underline decoration-amber-500/40">Tournaments Unlocked</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5 relative z-10 pt-1">
              {communityDetails?.planType !== 'COMMUNITY_PRO' ? (
                <button
                  type="button"
                  disabled={isUpgradingCommunity}
                  onClick={handleUpgradeToPro}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-400 text-black font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_4px_20px_rgba(245,158,11,0.35)] dark:shadow-[0_4px_25px_rgba(245,158,11,0.45)] hover:shadow-[0_6px_30px_rgba(245,158,11,0.55)] flex items-center justify-center gap-2.5 active:scale-98 transition-all disabled:opacity-50 cursor-pointer group"
                >
                  {isUpgradingCommunity ? (
                    <>
                      <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                      <span>Upgrading Workspace...</span>
                    </>
                  ) : (
                    <>
                      <Crown className="w-4 h-4 fill-black group-hover:scale-110 transition-transform" />
                      <span>Upgrade to PRO (Instant Unlock)</span>
                    </>
                  )}
                </button>
              ) : (
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsUpgradeModalOpen(false);
                      router.push(`/org/${org.id}/tournaments`);
                    }}
                    className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 text-black font-black text-xs uppercase tracking-wider hover:opacity-95 transition-all shadow-md shadow-amber-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trophy className="w-4 h-4" />
                    <span>Open Tournaments</span>
                  </button>
                  <button
                    type="button"
                    disabled={isUpgradingCommunity}
                    onClick={handleDowngradeToFree}
                    className="py-3.5 px-4 rounded-2xl border text-foreground/75 hover:text-foreground font-bold text-xs transition-all cursor-pointer disabled:opacity-50"
                    style={{
                      backgroundColor: 'var(--athlon-surface)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    Switch to Free
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsUpgradeModalOpen(false)}
                className="w-full py-1.5 text-center text-xs font-bold text-foreground/50 hover:text-foreground transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Athlete Photo Verification Modal */}
      {previewPhotoData && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setPreviewPhotoData(null)}
        >
          <div
            className="relative max-w-sm w-full rounded-3xl overflow-hidden shadow-2xl border bg-card p-6 space-y-4 text-center"
            style={{ borderColor: 'var(--athlon-border)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-primary">
                Athlete Identity Check
              </span>
              <button
                onClick={() => setPreviewPhotoData(null)}
                className="w-8 h-8 rounded-full bg-surface border border-border flex items-center justify-center text-foreground/70 hover:text-foreground hover:scale-105 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative w-48 h-48 mx-auto rounded-2xl overflow-hidden border-2 border-primary/30 shadow-lg bg-surface/50 flex items-center justify-center">
              <img
                src={previewPhotoData.url}
                alt={previewPhotoData.playerName}
                className="w-full h-full object-cover"
              />
            </div>

            <div>
              <h3 className="text-lg font-black text-foreground">
                {previewPhotoData.playerName}
              </h3>
              <p className="text-xs font-semibold text-foreground/60 mt-0.5">
                {previewPhotoData.teamName} {previewPhotoData.phone ? `• ${previewPhotoData.phone}` : ''}
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => {
                  handleApproveRegistration(previewPhotoData.regUuid);
                  setPreviewPhotoData(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20 active:scale-95 transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Approve Entry</span>
              </button>

              <button
                onClick={() => {
                  handleRejectRegistration(previewPhotoData.regUuid);
                  setPreviewPhotoData(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 border border-rose-500/30 font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
                <span>Reject</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-2.5 rounded-2xl bg-foreground text-background font-black text-xs shadow-2xl flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      <style
        dangerouslySetInnerHTML={{
          __html: `
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `,
        }}
      />
    </div>
  );
}
