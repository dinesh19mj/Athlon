'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useParams, useRouter } from 'next/navigation';
import {
  Home,
  Trophy,
  CalendarDays,
  Bell,
  User,
  LogOut,
  Menu,
  Settings,
  Activity,
  Users,
  Building,
  Building2,
  MapPin,
  Grid,
  BarChart3,
  CreditCard,
  Video,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  ChevronRight,
  TrendingUp,
  Sparkles,
  Layers,
  Newspaper,
  Medal,
  ClipboardList,
  Tag,
  Boxes,
  Lock,
  Gavel,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { useOrganizerEntitlementsStore } from '@/store/useOrganizerEntitlementsStore';
import { useVenueEntitlementsStore } from '@/store/useVenueEntitlementsStore';
import { useOrgEntitlementsStore, SupportedOrgSubscriptionType } from '@/store/useOrgEntitlementsStore';
import { OrganizerPaywallModal } from '@/components/organizer/OrganizerPaywallModal';
import { FeaturePaywallModal } from '@/components/venue/FeaturePaywallModal';
import { OrgSubscriptionPaywallModal } from '@/components/organization/OrgSubscriptionPaywallModal';
import { FloatingBottomNav, FloatingBottomNavItem } from '@/components/navigation/FloatingBottomNav';
import ContextSwitcher from '@/components/ContextSwitcher';
import { Athlon3DIcon, Athlon3DIconProps } from '@/components/common/Athlon3DIcon';
import { AthlonLogo } from '@/components/common/AthlonLogo';

function getOrg3DIconType(name: string): Athlon3DIconProps['type'] {
  const n = name.toLowerCase();
  if (n === 'home' || n.includes('home') || n.includes('dashboard')) return 'home';
  if (n.includes('tournament') || n.includes('event') || n.includes('cup') || n.includes('league')) return 'tournaments';
  if (n.includes('stream') || n.includes('broadcast') || n.includes('livestream') || (n.includes('live') && !n.includes('calendar') && !n.includes('score') && !n.includes('grid'))) return 'livestream';
  if (n.includes('post') || n.includes('blog') || n.includes('gallery') || n.includes('feed') || n.includes('media') || n.includes('article')) return 'posts';
  if (n.includes('admission') || n.includes('intake') || n.includes('enroll')) return 'registered';
  if (n.includes('trainee') || n.includes('student') || n.includes('pupil') || n.includes('client') || n.includes('athlete')) return 'students';
  if (n.includes('calendar') || n.includes('session') || n.includes('schedule') || n.includes('slot') || n.includes('timetable')) return 'schedule';
  if (n.includes('booking') || n.includes('reservation')) return 'bookings';
  if (n.includes('batch') || n.includes('group') || n.includes('squad') || n.includes('package') || n.includes('recurring') || n.includes('series')) return 'batches';
  if (n.includes('coach') || n.includes('trainer') || n.includes('instructor')) return 'coaches';
  if (n.includes('member') || n.includes('staff') || n.includes('team')) return 'members';
  if (n.includes('attendance') || n.includes('check-in') || n.includes('roll')) return 'attendance';
  if (n.includes('performance') || n.includes('telemetry') || n.includes('analytic') || n.includes('report') || n.includes('occupancy') || n.includes('stat') || n.includes('metric')) return 'performance';
  if (n.includes('match') || n.includes('fixture') || n.includes('sparring')) return 'matches';
  if (n.includes('block') || n.includes('maint') || n.includes('hold')) return 'blocks';
  if (n.includes('setup') || n.includes('console') || n.includes('officiat')) return 'setup';
  if (n.includes('umpire') || n.includes('referee')) return 'umpire';
  if (n.includes('leaderboard') || n.includes('rank') || n.includes('standing') || n.includes('result')) return 'rankings';
  if (n.includes('inventory') || n.includes('equipment') || n.includes('shuttle') || n.includes('gear')) return 'inventory';
  if (n.includes('pricing') || n.includes('rate') || n.includes('tariff') || n.includes('price')) return 'pricing';
  if (n.includes('finance') || n.includes('fee') || n.includes('billing') || n.includes('payout') || n.includes('revenue') || n.includes('card') || n.includes('ledger')) return 'finances';
  if (n.includes('centre') || n.includes('campus') || n.includes('branch')) return 'facilities';
  if (n.includes('facility') || n.includes('infrastructure') || n.includes('district') || n.includes('court') || n.includes('arena') || n.includes('map')) return 'facilities';
  if (n.includes('profile') || n.includes('venue profile')) return 'profile';
  if (n.includes('setting') || n.includes('config') || n.includes('preference')) return 'settings';
  if (n.includes('registration') || n.includes('register') || n.includes('approv') || n.includes('entry') || n.includes('pass')) return 'registered';
  if (n.includes('academ') || n.includes('club')) return 'academies';
  return 'home';
}

export default function OrganizationLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const params = useParams();
  const router = useRouter();
  const { logout } = useAuthStore();
  const { activeWorkspaceId, setActiveWorkspace, organizations, personalProfile } =
    useWorkspaceStore();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  const orgId = (params?.orgId as string) || '';
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const saved = localStorage.getItem('athlon_org_sidebar_collapsed');
    if (saved !== null) {
      setIsSidebarCollapsed(saved === 'true');
    }
  }, []);

  const toggleSidebar = () => {
    const nextState = !isSidebarCollapsed;
    setIsSidebarCollapsed(nextState);
    localStorage.setItem('athlon_org_sidebar_collapsed', String(nextState));
  };

  const [fetchedOrg, setFetchedOrg] = useState<any>(null);
  const [loadingOrg, setLoadingOrg] = useState(false);

  // Sync route with store on load
  useEffect(() => {
    if (orgId && activeWorkspaceId !== orgId) {
      setActiveWorkspace(orgId);
    }
  }, [orgId, activeWorkspaceId, setActiveWorkspace]);

  // Fetch organization by ID if not in local store cache
  useEffect(() => {
    if (!orgId) return;
    const existing = organizations.find((o) => o.id === orgId);
    if (!existing && !fetchedOrg) {
      setLoadingOrg(true);
      import('@/lib/api/organization').then(({ OrganizationService }) => {
        OrganizationService.getById(orgId)
          .then((res: any) => {
            const data = res?.data || res;
            if (data && (data.organizationUuid || data.uuid || data.id || data.name)) {
              const orgObj = {
                id: data.organizationUuid || data.uuid || String(data.id || orgId),
                name: data.name || 'Workspace',
                type: (data.type as any) || 'ORGANIZER',
                logo: data.logo ? OrganizationService.getLogoUrl(data.logo) : undefined,
                role: data.role || 'ADMIN',
              };
              setFetchedOrg(orgObj);
            }
          })
          .catch((err) => console.warn('Could not fetch organization details:', err))
          .finally(() => setLoadingOrg(false));
      });
    }
  }, [orgId, organizations, fetchedOrg]);

  // An organization route is authoritative.
  const activeOrg = organizations.find((o) => o.id === orgId) || fetchedOrg || (loadingOrg ? null : {
    id: orgId,
    name: 'Workspace',
    type: 'ORGANIZER' as any,
    role: 'ADMIN',
  });

  const {
    walletByOrg,
    fetchEntitlements,
    hasFeature,
    openFeaturePaywall,
  } = useOrganizerEntitlementsStore();

  const {
    entitlementsByOrg: venueEntitlementsByOrg,
    fetchEntitlements: fetchVenueEntitlements,
    hasFeature: hasVenueFeature,
    openFeaturePaywall: openVenueFeaturePaywall,
  } = useVenueEntitlementsStore();

  const {
    academyByOrg,
    clubByOrg,
    coachByOrg,
    communityByOrg,
    fetchOrgEntitlements,
    hasFeature: hasOrgFeature,
    openFeaturePaywall: openOrgFeaturePaywall,
    openTrialExpiredPaywall,
  } = useOrgEntitlementsStore();

  const organizerWallet = orgId ? walletByOrg[orgId] : undefined;
  const venueEntitlements = orgId ? venueEntitlementsByOrg[orgId] : undefined;
  const academyEntitlements = orgId ? academyByOrg[orgId] : undefined;
  const clubEntitlements = orgId ? clubByOrg[orgId] : undefined;
  const coachEntitlements = orgId ? coachByOrg[orgId] : undefined;
  const communityEntitlements = orgId ? communityByOrg[orgId] : undefined;

  useEffect(() => {
    if (orgId && activeOrg?.type === 'ORGANIZER') {
      fetchEntitlements(orgId);
    }
    if (orgId && (activeOrg?.type === 'COURT' || (activeOrg?.type as string) === 'VENUE_MANAGER')) {
      fetchVenueEntitlements(orgId);
    }
    if (
      orgId &&
      activeOrg?.type &&
      ['ACADEMY', 'CLUB', 'COACH', 'COMMUNITY'].includes(String(activeOrg.type).toUpperCase())
    ) {
      fetchOrgEntitlements(orgId, String(activeOrg.type).toUpperCase());
    }
  }, [orgId, activeOrg?.type, fetchEntitlements, fetchVenueEntitlements, fetchOrgEntitlements]);

  // Close mobile menu on scroll
  useEffect(() => {
    const handleScroll = () => {
      if (isMenuOpen) setIsMenuOpen(false);
    };

    if (isMenuOpen) {
      window.addEventListener('scroll', handleScroll, { passive: true, capture: true });
      window.addEventListener('touchmove', handleScroll, { passive: true, capture: true });
    }

    return () => {
      window.removeEventListener('scroll', handleScroll, { capture: true });
      window.removeEventListener('touchmove', handleScroll, { capture: true });
    };
  }, [isMenuOpen]);

  if (!isMounted || (loadingOrg && !activeOrg)) {
    return <div className="h-screen w-full bg-background animate-pulse flex items-center justify-center text-xs text-foreground/50">Loading workspace...</div>;
  }

  if (!activeOrg) {
    return (
      <main className="min-h-screen grid place-items-center bg-background p-6 text-center">
        <div>
          <h1 className="text-xl font-bold text-foreground">Workspace unavailable</h1>
          <p className="mt-2 text-sm text-foreground/60">This workspace is not available in your current organization context.</p>
          <Link href="/home" className="mt-5 inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-black">Return to personal space</Link>
        </div>
      </main>
    );
  }

  // ── Strict Admin Approval & Subscription Gate ──────────────────────────
  const orgTypeUpper = String(activeOrg.type || '').toUpperCase();
  const isVenueOrg = orgTypeUpper === 'COURT' || orgTypeUpper === 'VENUE_MANAGER';
  const isOrganizerOrg = orgTypeUpper === 'ORGANIZER';
  const isAcademyOrg = orgTypeUpper === 'ACADEMY';
  const isClubOrg = orgTypeUpper === 'CLUB';
  const isCoachOrg = orgTypeUpper === 'COACH';
  const isCommunityOrg = orgTypeUpper === 'COMMUNITY';

  const activeEntitlementsObj = isVenueOrg
    ? venueEntitlements
    : isOrganizerOrg
    ? organizerWallet
    : isAcademyOrg
    ? academyEntitlements
    : isClubOrg
    ? clubEntitlements
    : isCoachOrg
    ? coachEntitlements
    : isCommunityOrg
    ? communityEntitlements
    : null;

  const activePlanCodeResolved = isVenueOrg
    ? (venueEntitlements?.planCode || '')
    : isOrganizerOrg
    ? (organizerWallet?.activeTierCode || '')
    : (activeEntitlementsObj as any)?.activePlanCode || '';

  const activeSubStatus = String((activeEntitlementsObj as any)?.subscriptionStatus || '').toUpperCase();
  const pendingReqStatus = String((activeEntitlementsObj as any)?.pendingRequestStatus || '').toUpperCase();
  const pendingPlanLabel =
    (activeEntitlementsObj as any)?.pendingPlanName ||
    (activeEntitlementsObj as any)?.pendingTierName ||
    (activeEntitlementsObj as any)?.pendingPlanCode ||
    (activeEntitlementsObj as any)?.pendingTierCode ||
    'Selected Plan';

  const isPendingAdminApproval = pendingReqStatus === 'PENDING' || pendingReqStatus === 'UNDER_REVIEW';
  const hasNoApprovedPlan = Boolean(
    activeEntitlementsObj &&
      (activePlanCodeResolved.toUpperCase() === 'NONE' ||
        activePlanCodeResolved === '' ||
        activeSubStatus === 'NONE' ||
        activeSubStatus === 'PENDING_APPROVAL' ||
        (activeEntitlementsObj as any)?.isExpired === true)
  );

  const subscriptionPageHref = isVenueOrg
    ? `/org/${orgId}/venue/subscription`
    : isOrganizerOrg
    ? `/org/${orgId}/organizer/subscription`
    : isAcademyOrg
    ? `/org/${orgId}/academy/subscription`
    : isClubOrg
    ? `/org/${orgId}/club/subscription`
    : isCoachOrg
    ? `/org/${orgId}/coach/subscription`
    : isCommunityOrg
    ? `/org/${orgId}/community/subscription`
    : `/home/subscription`;

  const isAllowedWhileLocked =
    pathname.includes('/subscription') || pathname === `/org/${orgId}/profile`;
  const isWorkspaceAccessBlocked = hasNoApprovedPlan && !isAllowedWhileLocked;

  const handleRefreshApprovalStatus = () => {
    if (!orgId) return;
    if (isOrganizerOrg) fetchEntitlements(orgId, true);
    else if (isVenueOrg) fetchVenueEntitlements(orgId, true);
    else if (['ACADEMY', 'CLUB', 'COACH', 'COMMUNITY'].includes(orgTypeUpper)) {
      fetchOrgEntitlements(orgId, orgTypeUpper, true);
    }
  };

  // 1. Original Mobile Navigation Resolver (100% UNTOUCHED)
  const getNavItems = () => {
    const base = [{ name: 'Home', href: `/org/${orgId}/dashboard`, icon: Home }];

    if (activeOrg.type === 'ORGANIZER') {
      return [
        ...base,
        { name: 'Tournaments', href: `/org/${orgId}/tournaments`, icon: Trophy },
        { name: 'Player Auction', href: `/org/${orgId}/organizer/auction`, icon: Gavel },
        { name: 'Registrations', href: `/org/${orgId}/registrations`, icon: Users },
        { name: 'Inventory & Gear', href: `/org/${orgId}/inventory`, icon: Boxes },
        { name: 'Finances', href: `/org/${orgId}/finances`, icon: CreditCard },
        { name: 'Roles & Officials', href: `/org/${orgId}/roles`, icon: Shield },
        { name: 'Results', href: `/org/${orgId}/results`, icon: Activity },
        { name: 'Subscription & Credits', href: `/org/${orgId}/organizer/subscription`, icon: Sparkles },
      ];
    }
    if (activeOrg.type === 'ACADEMY') {
      return [
        ...base,
        { name: 'Attendance', href: `/org/${orgId}/attendance`, icon: CalendarDays },
        { name: 'Tournaments', href: `/org/${orgId}/tournaments`, icon: Trophy },
        { name: 'Inventory', href: `/org/${orgId}/inventory`, icon: Grid },
        { name: 'Feed & Gallery', href: `/org/${orgId}/posts`, icon: Newspaper },
        { name: 'Admissions', href: `/org/${orgId}/admissions`, icon: Sparkles },
        { name: 'Students', href: `/org/${orgId}/students`, icon: Users },
        { name: 'Coaches', href: `/org/${orgId}/coaches`, icon: User },
        { name: 'Fees', href: `/org/${orgId}/fees`, icon: CreditCard },
        { name: 'Subscription & Quotas', href: `/org/${orgId}/academy/subscription`, icon: Shield },
      ];
    }
    if (activeOrg.type === 'ASSOCIATION') {
      return [
        ...base,
        { name: 'Tournaments', href: `/org/${orgId}/tournaments`, icon: Trophy },
        { name: 'Districts', href: `/org/${orgId}/districts`, icon: MapPin },
        { name: 'Academies', href: `/org/${orgId}/academies`, icon: Building },
        { name: 'Approvals', href: `/org/${orgId}/approvals`, icon: Bell },
      ];
    }
    if (activeOrg.type === 'CLUB') {
      return [
        ...base,
        { name: 'Tournaments', href: `/org/${orgId}/tournaments`, icon: Trophy },
        { name: 'Members', href: `/org/${orgId}/members`, icon: Users },
        { name: 'Matches', href: `/org/${orgId}/matches`, icon: Activity },
        { name: 'Attendance', href: `/org/${orgId}/attendance`, icon: CalendarDays },
        { name: 'Leaderboard', href: `/org/${orgId}/leaderboard`, icon: Medal },
        { name: 'Inventory', href: `/org/${orgId}/inventory`, icon: Grid },
        { name: 'Finances', href: `/org/${orgId}/finances`, icon: CreditCard },
        { name: 'Analytics', href: `/org/${orgId}/analytics`, icon: TrendingUp },
        { name: 'Subscription & Pass', href: `/org/${orgId}/club/subscription`, icon: Sparkles },
      ];
    }
    if (activeOrg.type === 'COACH') {
      return [
        ...base,
        { name: 'Trainees', href: `/org/${orgId}/students`, icon: Users },
        { name: 'Sessions', href: `/org/${orgId}/batches`, icon: CalendarDays },
        { name: 'Attendance', href: `/org/${orgId}/attendance`, icon: ClipboardList },
        { name: 'Finances', href: `/org/${orgId}/finances`, icon: CreditCard },
        { name: 'Coaching Fees', href: `/org/${orgId}/fees`, icon: Tag },
        { name: 'Feed & Media', href: `/org/${orgId}/posts`, icon: Newspaper },
        { name: 'Tournaments', href: `/org/${orgId}/tournaments`, icon: Trophy },
        { name: 'Subscription & Quotas', href: `/org/${orgId}/coach/subscription`, icon: Sparkles },
      ];
    }
    if (activeOrg.type === 'COURT' || (activeOrg.type as string) === 'VENUE_MANAGER') {
      return [
        ...base,
        { name: 'Calendar', href: `/org/${orgId}/venue/calendar`, icon: CalendarDays },
        { name: 'Bookings', href: `/org/${orgId}/venue/bookings`, icon: ClipboardList },
        { name: 'Recurring', href: `/org/${orgId}/venue/recurring`, icon: Layers },
        { name: 'Customers', href: `/org/${orgId}/venue/customers`, icon: Users },
        { name: 'Facilities', href: `/org/${orgId}/venue/facilities`, icon: Building },
        { name: 'Memberships', href: `/org/${orgId}/venue/memberships`, icon: CreditCard },
        { name: 'Pricing', href: `/org/${orgId}/venue/pricing`, icon: Tag },
        { name: 'Blocks', href: `/org/${orgId}/venue/blocks`, icon: Shield },
        { name: 'Reports', href: `/org/${orgId}/venue/reports`, icon: TrendingUp },
        { name: 'Finances', href: `/org/${orgId}/venue/finances`, icon: CreditCard },
        { name: 'Subscription', href: `/org/${orgId}/venue/subscription`, icon: Shield },
        { name: 'Settings', href: `/org/${orgId}/settings`, icon: Settings },
      ];
    }
    if (activeOrg.type === 'COMMUNITY') {
      return [
        ...base,
        { name: "Let's Play", href: `/org/${orgId}/sessions`, icon: CalendarDays },
        { name: 'Members', href: `/org/${orgId}/community-members`, icon: Users },
        { name: 'Feed', href: `/org/${orgId}/feed`, icon: Newspaper },
        { name: 'Matches', href: `/org/${orgId}/teams`, icon: Activity },
        { name: 'Tournaments', href: `/org/${orgId}/tournaments`, icon: Trophy },
        { name: 'Kitty / Expenses', href: `/org/${orgId}/expenses`, icon: CreditCard },
        { name: 'Subscription & Plan', href: `/org/${orgId}/community/subscription`, icon: Sparkles },
        { name: 'Settings', href: `/org/${orgId}/settings`, icon: Settings },
      ];
    }
    return base;
  };

  const navItems = getNavItems();
  const Icon0 = navItems[0]?.icon;
  const Icon1 = navItems[1]?.icon;
  const Icon2 = navItems[2]?.icon;

  // 2. Desktop Navigation Sections (Structured with categories like Personal Hub)
  const getNavSections = () => {
    if (activeOrg.type === 'COACH') {
      const traineeQuotaBadge = coachEntitlements
        ? `${coachEntitlements.currentTrainees ?? 0}/${coachEntitlements.maxTrainees ?? 15}`
        : null;
      const pkgQuotaBadge =
        coachEntitlements && (coachEntitlements.maxPackages ?? 3) < 100
          ? `${coachEntitlements.currentPackages ?? 0}/${coachEntitlements.maxPackages ?? 3} Plans`
          : null;
      const coachPlanBadge = coachEntitlements?.isExpired
        ? 'EXPIRED'
        : coachEntitlements?.isTrialActive
        ? `TRIAL • ${coachEntitlements.daysRemaining ?? 30}D`
        : coachEntitlements?.activePlanCode === 'COACH_PRO'
        ? 'PRO'
        : 'STARTER';

      return [
        {
          title: 'Training & Operations',
          items: [
            { name: 'Home', href: `/org/${orgId}/dashboard`, icon: Home, badge: null, isLive: false },
            { name: 'Sessions & Schedule', href: `/org/${orgId}/batches`, icon: CalendarDays, badge: null, isLive: false },
            { name: 'Daily Attendance', href: `/org/${orgId}/attendance`, icon: ClipboardList, badge: null, isLive: false },
          ],
        },
        {
          title: 'Students & Trainees',
          items: [
            { name: 'Trainee Enrolment', href: `/org/${orgId}/students`, icon: Users, badge: traineeQuotaBadge, isLive: false },
            { name: 'Coach Finances & Treasury', href: `/org/${orgId}/finances`, icon: CreditCard, badge: null, isLive: false },
            { name: 'Coaching Fee Plans', href: `/org/${orgId}/fees`, icon: Tag, badge: pkgQuotaBadge, isLive: false },
          ],
        },
        {
          title: 'Competitions & Media',
          items: [
            { name: 'Tournaments & Matches', href: `/org/${orgId}/tournaments`, icon: Trophy, badge: null, isLive: false },
            { name: 'Feed & Highlights', href: `/org/${orgId}/posts`, icon: Newspaper, badge: null, isLive: false },
          ],
        },
        {
          title: 'Plan, Profile & Credentials',
          items: [
            { name: 'Subscription & Quotas', href: `/org/${orgId}/coach/subscription`, icon: Sparkles, badge: coachPlanBadge, isLive: false },
            { name: 'Coach Profile & Experience', href: `/org/${orgId}/profile`, icon: Building2, badge: null, isLive: false },
            { name: 'Workspace Settings', href: `/org/${orgId}/settings`, icon: Settings, badge: null, isLive: false },
          ],
        },
      ];
    }
    if (activeOrg.type === 'ACADEMY') {
      const hasMultiCentre = hasOrgFeature(orgId, 'ACADEMY', 'ACADEMY_MULTI_CENTRE');
      const hasInternalMatches = hasOrgFeature(orgId, 'ACADEMY', 'ACADEMY_INTERNAL_MATCHES');
      const hasAcademyInventory = hasOrgFeature(orgId, 'ACADEMY', 'ACADEMY_EQUIPMENT_INVENTORY');
      const studentsQuotaBadge = academyEntitlements
        ? `${academyEntitlements.currentStudents ?? 0}/${academyEntitlements.maxStudents ?? 15}`
        : null;
      const coachesQuotaBadge = academyEntitlements
        ? `${academyEntitlements.currentCoaches ?? 0}/${academyEntitlements.maxCoaches ?? 1}`
        : null;
      const centresQuotaBadge = academyEntitlements
        ? `${academyEntitlements.currentCentres ?? 1}/${academyEntitlements.maxCentres ?? 1}`
        : null;
      const academyPlanBadge = academyEntitlements?.activePlanName
        ? academyEntitlements.activePlanName.replace(/^Academy\s+/i, '').replace(/^Grassroots\s+/i, '').toUpperCase()
        : 'FREE';

      return [
        {
          title: 'Operations',
          items: [
            { name: 'Home', href: `/org/${orgId}/dashboard`, icon: Home, badge: null, isLive: false },
            {
              name: 'Centres & Campuses',
              href: `/org/${orgId}/centres`,
              icon: MapPin,
              badge: hasMultiCentre ? centresQuotaBadge : 'PRO',
              isLive: false,
            },
            { name: 'Facilities & Courts', href: `/org/${orgId}/facilities`, icon: Building, badge: null, isLive: false },
            { name: 'Coaching & Batches', href: `/org/${orgId}/batches`, icon: Layers, badge: null, isLive: false },
            { name: 'Attendance', href: `/org/${orgId}/attendance`, icon: CalendarDays, badge: null, isLive: false },
          ],
        },
        {
          title: 'People',
          items: [
            { name: 'Students', href: `/org/${orgId}/students`, icon: Users, badge: studentsQuotaBadge, isLive: false },
            { name: 'Coaches', href: `/org/${orgId}/coaches`, icon: User, badge: coachesQuotaBadge, isLive: false },
            { name: 'Staff', href: `/org/${orgId}/staff`, icon: Shield, badge: null, isLive: false },
          ],
        },
        {
          title: 'Competitions & Events',
          items: [
            { name: 'Tournaments', href: `/org/${orgId}/tournaments`, icon: Trophy, badge: null, isLive: false },
            {
              name: 'Match Setup',
              href: `/org/${orgId}/match-setup`,
              icon: Activity,
              badge: hasInternalMatches ? null : 'PRO',
              isLive: false,
              lockedOrgFeature: hasInternalMatches ? undefined : { orgType: 'ACADEMY' as SupportedOrgSubscriptionType, code: 'ACADEMY_INTERNAL_MATCHES' },
            },
          ],
        },
        {
          title: 'Community & Media',
          items: [
            { name: 'Feed & Gallery', href: `/org/${orgId}/posts`, icon: Newspaper, badge: null, isLive: false },
          ],
        },
        {
          title: 'Finance & Gear',
          items: [
            { name: 'Finances & Fees', href: `/org/${orgId}/finances`, icon: CreditCard, badge: null, isLive: false },
            {
              name: 'Inventory & Shuttles',
              href: `/org/${orgId}/inventory`,
              icon: Grid,
              badge: hasAcademyInventory ? null : 'PRO',
              isLive: false,
              lockedOrgFeature: hasAcademyInventory ? undefined : { orgType: 'ACADEMY' as SupportedOrgSubscriptionType, code: 'ACADEMY_EQUIPMENT_INVENTORY' },
            },
          ],
        },
        {
          title: 'Plan, Settings & Profile',
          items: [
            { name: 'Subscription & Quotas', href: `/org/${orgId}/academy/subscription`, icon: Sparkles, badge: academyPlanBadge, isLive: false },
            { name: 'Academy Profile', href: `/org/${orgId}/profile`, icon: Building2, badge: null, isLive: false },
            { name: 'Workspace Settings', href: `/org/${orgId}/settings`, icon: Settings, badge: null, isLive: false },
          ],
        },
      ];
    }

    if (activeOrg.type === 'CLUB') {
      const clubMembersBadge = clubEntitlements
        ? `${clubEntitlements.currentMembers ?? 0}/${clubEntitlements.maxMembers ?? 100}`
        : null;
      const clubPlanBadge = clubEntitlements?.isExpired
        ? 'EXPIRED'
        : clubEntitlements?.isTrialActive
        ? `TRIAL • ${clubEntitlements.daysRemaining ?? 30}D`
        : 'ACTIVE';

      return [
        {
          title: 'Club Operations',
          items: [
            { name: 'Home', href: `/org/${orgId}/dashboard`, icon: Home, badge: null, isLive: false },
            { name: 'Tournaments', href: `/org/${orgId}/tournaments`, icon: Trophy, badge: null, isLive: false },
            { name: 'Members', href: `/org/${orgId}/members`, icon: Users, badge: clubMembersBadge, isLive: false },
            { name: 'Matches & Games', href: `/org/${orgId}/matches`, icon: Activity, badge: null, isLive: false },
            { name: 'Attendance', href: `/org/${orgId}/attendance`, icon: CalendarDays, badge: null, isLive: false },
          ],
        },
        {
          title: 'Standings & Finance',
          items: [
            { name: 'Leaderboard', href: `/org/${orgId}/leaderboard`, icon: Medal, badge: null, isLive: false },
            { name: 'Inventory & Equipment', href: `/org/${orgId}/inventory`, icon: Grid, badge: null, isLive: false },
            { name: 'Finances & Kitty', href: `/org/${orgId}/finances`, icon: CreditCard, badge: null, isLive: false },
            { name: 'Club Analytics', href: `/org/${orgId}/analytics`, icon: TrendingUp, badge: null, isLive: false },
          ],
        },
        {
          title: 'Plan, Settings & Profile',
          items: [
            { name: 'Subscription & Pass', href: `/org/${orgId}/club/subscription`, icon: Sparkles, badge: clubPlanBadge, isLive: false },
            { name: 'Club Profile', href: `/org/${orgId}/profile`, icon: Building2, badge: null, isLive: false },
            { name: 'Workspace Settings', href: `/org/${orgId}/settings`, icon: Settings, badge: null, isLive: false },
          ],
        },
      ];
    }

    if (activeOrg.type === 'COURT' || (activeOrg.type as string) === 'VENUE_MANAGER') {
      const hasRecurring = hasVenueFeature(orgId, 'VENUE_RECURRING_BOOKINGS');
      const hasCrm = hasVenueFeature(orgId, 'VENUE_ADVANCED_CRM');
      const hasMemberships = hasVenueFeature(orgId, 'VENUE_MEMBERSHIPS');
      const hasDynamicPricing = hasVenueFeature(orgId, 'VENUE_DYNAMIC_PRICING');
      const hasAnalytics = hasVenueFeature(orgId, 'VENUE_ADVANCED_ANALYTICS');
      const venueTierBadge = venueEntitlements?.planName
        ? venueEntitlements.planName.replace(/^Venue\s+/i, '').toUpperCase()
        : 'PLAN';
      const courtsQuotaBadge = venueEntitlements
        ? `${venueEntitlements.usage?.FACILITIES_USED ?? 1}/${venueEntitlements.limits?.MAX_FACILITIES ?? 1} Courts`
        : null;

      return [
        {
          title: 'Venue Operations',
          items: [
            { name: 'Home', href: `/org/${orgId}/dashboard`, icon: Home, badge: null, isLive: false },
            { name: 'Live Calendar', href: `/org/${orgId}/venue/calendar`, icon: CalendarDays, badge: 'Live', isLive: true },
            { name: 'Bookings & Walk-ins', href: `/org/${orgId}/venue/bookings`, icon: ClipboardList, badge: null, isLive: false },
            {
              name: 'Recurring Series',
              href: `/org/${orgId}/venue/recurring`,
              icon: Layers,
              badge: hasRecurring ? null : 'STARTER+',
              isLive: false,
              lockedVenueFeature: hasRecurring ? undefined : 'VENUE_RECURRING_BOOKINGS',
            },
          ],
        },
        {
          title: 'Facility Management',
          items: [
            { name: 'Facilities & Courts', href: `/org/${orgId}/venue/facilities`, icon: Building, badge: courtsQuotaBadge, isLive: false },
            {
              name: 'Pricing & Slot Rates',
              href: `/org/${orgId}/venue/pricing`,
              icon: Tag,
              badge: hasDynamicPricing ? null : 'STARTER+',
              isLive: false,
              lockedVenueFeature: hasDynamicPricing ? undefined : 'VENUE_DYNAMIC_PRICING',
            },
            { name: 'Blocks & Maintenance', href: `/org/${orgId}/venue/blocks`, icon: Shield, badge: null, isLive: false },
          ],
        },
        {
          title: 'Insights & Treasury',
          items: [
            {
              name: 'Reports & Revenue',
              href: `/org/${orgId}/venue/reports`,
              icon: TrendingUp,
              badge: hasAnalytics ? null : 'PRO',
              isLive: false,
              lockedVenueFeature: hasAnalytics ? undefined : 'VENUE_ADVANCED_ANALYTICS',
            },
            { name: 'Venue Finances', href: `/org/${orgId}/venue/finances`, icon: CreditCard, badge: null, isLive: false },
          ],
        },
        {
          title: 'Settings & Administration',
          items: [
            { name: 'Subscription & Quotas', href: `/org/${orgId}/venue/subscription`, icon: Shield, badge: venueTierBadge, isLive: false },
            { name: 'Workspace Settings', href: `/org/${orgId}/settings`, icon: Settings, badge: null, isLive: false },
          ],
        },
      ];
    }

    if (activeOrg.type === 'ORGANIZER') {
      const hasTeamChamp = hasFeature(orgId, 'TEAM_CHAMPIONSHIP');
      const hasInventory = hasFeature(orgId, 'TOURNAMENT_INVENTORY');
      const hasStandaloneAuction =
        hasFeature(orgId, 'STANDALONE_AUCTION_MODULE') ||
        hasFeature(orgId, 'LIVE_AUCTION_ELIGIBLE') ||
        (organizerWallet?.auctionCreditsAvailable ?? 0) > 0;
      const tierBadge = organizerWallet?.activeTierName
        ? organizerWallet.activeTierName.replace(/^Tournament\s+/i, '').toUpperCase()
        : 'PLAN';
      const creditsBadge =
        organizerWallet && typeof organizerWallet.tournamentCreditsAvailable === 'number'
          ? `${organizerWallet.tournamentCreditsAvailable} Cr`
          : null;

      return [
        {
          title: 'Tournament Operations',
          items: [
            { name: 'Home', href: `/org/${orgId}/dashboard`, icon: Home, badge: null, isLive: false },
            { name: 'Tournaments', href: `/org/${orgId}/tournaments`, icon: Trophy, badge: creditsBadge, isLive: false },
            {
              name: 'Team Championships',
              href: `/org/${orgId}/team-championship/create`,
              icon: Medal,
              badge: hasTeamChamp ? null : 'PRO',
              isLive: false,
              lockedFeature: hasTeamChamp ? undefined : 'TEAM_CHAMPIONSHIP',
            },
            {
              name: 'Player Auction',
              href: `/org/${orgId}/organizer/auction`,
              icon: Gavel,
              badge: hasStandaloneAuction
                ? organizerWallet?.auctionCreditsAvailable
                  ? `${organizerWallet.auctionCreditsAvailable} Pass`
                  : 'LIVE'
                : 'AUCTION',
              isLive: hasStandaloneAuction,
              lockedFeature: hasStandaloneAuction ? undefined : 'STANDALONE_AUCTION_MODULE',
            },
            { name: 'Registrations', href: `/org/${orgId}/registrations`, icon: Users, badge: null, isLive: false },
            { name: 'Results', href: `/org/${orgId}/results`, icon: Activity, badge: null, isLive: false },
          ],
        },
        {
          title: 'Operations & Treasury',
          items: [
            {
              name: 'Inventory & Gear',
              href: `/org/${orgId}/inventory`,
              icon: Boxes,
              badge: hasInventory ? null : 'PRO',
              isLive: false,
              lockedFeature: hasInventory ? undefined : 'TOURNAMENT_INVENTORY',
            },
            { name: 'Finances', href: `/org/${orgId}/finances`, icon: CreditCard, badge: null, isLive: false },
            { name: 'Roles & Officials', href: `/org/${orgId}/roles`, icon: Shield, badge: null, isLive: false },
          ],
        },
        {
          title: 'Plan, Profile & Settings',
          items: [
            {
              name: 'Subscription & Credits',
              href: `/org/${orgId}/organizer/subscription`,
              icon: Sparkles,
              badge: tierBadge,
              isLive: false,
            },
            { name: 'Org Profile', href: `/org/${orgId}/profile`, icon: Building2, badge: null, isLive: false },
            { name: 'Workspace Settings', href: `/org/${orgId}/settings`, icon: Settings, badge: null, isLive: false },
          ],
        },
      ];
    }

    if (activeOrg.type === 'COMMUNITY') {
      const hasKitty = hasOrgFeature(orgId, 'COMMUNITY', 'COMMUNITY_EXPENSE_KITTY');
      const hasMatchScoring = hasOrgFeature(orgId, 'COMMUNITY', 'COMMUNITY_MATCH_SCORING');
      const commMembersBadge = communityEntitlements
        ? `${communityEntitlements.currentMembers ?? 1}/${communityEntitlements.maxMembers ?? 50}`
        : null;
      const commPlanBadge =
        communityEntitlements?.activePlanCode === 'COMMUNITY_PRO' ? 'PRO' : 'FREE';

      return [
        {
          title: 'Play & Sessions',
          items: [
            { name: 'Home', href: `/org/${orgId}/dashboard`, icon: Home, badge: null, isLive: false },
            { name: "Let's Play Sessions", href: `/org/${orgId}/sessions`, icon: CalendarDays, badge: 'Live RSVP', isLive: false },
            { name: 'Members & Roles', href: `/org/${orgId}/community-members`, icon: Users, badge: commMembersBadge, isLive: false },
          ],
        },
        {
          title: 'Social & Feed',
          items: [
            { name: 'Community Feed & Polls', href: `/org/${orgId}/feed`, icon: Newspaper, badge: null, isLive: false },
            {
              name: 'Matches',
              href: `/org/${orgId}/teams`,
              icon: Activity,
              badge: hasMatchScoring ? null : 'PRO',
              isLive: false,
              lockedOrgFeature: hasMatchScoring ? undefined : { orgType: 'COMMUNITY' as SupportedOrgSubscriptionType, code: 'COMMUNITY_MATCH_SCORING' },
            },
            { name: 'Tournaments', href: `/org/${orgId}/tournaments`, icon: Trophy, badge: 'PRO', isLive: false },
          ],
        },
        {
          title: 'Kitty, Plan & Management',
          items: [
            {
              name: 'Expenses & Kitty',
              href: `/org/${orgId}/expenses`,
              icon: CreditCard,
              badge: hasKitty ? null : 'PRO',
              isLive: false,
              lockedOrgFeature: hasKitty ? undefined : { orgType: 'COMMUNITY' as SupportedOrgSubscriptionType, code: 'COMMUNITY_EXPENSE_KITTY' },
            },
            { name: 'Subscription & Plan', href: `/org/${orgId}/community/subscription`, icon: Sparkles, badge: commPlanBadge, isLive: false },
            { name: 'Community Settings', href: `/org/${orgId}/settings`, icon: Settings, badge: null, isLive: false },
          ],
        },
      ];
    }

    return [
      {
        title: 'Navigation',
        items: [{ name: 'Home', href: `/org/${orgId}/dashboard`, icon: Home, badge: null, isLive: false }],
      },
      {
        title: `${activeOrg.name} Hub`,
        items: navItems.slice(1).map((item) => ({
          ...item,
          badge: item.name === 'Live Stream' ? 'Live' : null,
          isLive: item.name === 'Live Stream',
        })),
      },
      {
        title: 'Settings & Profile',
        items: [
          { name: 'Org Profile', href: `/org/${orgId}/profile`, icon: Building2, badge: null, isLive: false },
          { name: 'Workspace Settings', href: `/org/${orgId}/settings`, icon: Settings, badge: null, isLive: false },
        ],
      },
    ];
  };

  const navSections = getNavSections();

  return (
    <div className="flex h-screen h-[100dvh] min-h-[100dvh] bg-background text-foreground overflow-hidden">
      {/* ══════════════════════════════════════════════════════════════════════
          DESKTOP SIDEBAR - MATCHING EXACT PERSONAL / USER DASHBOARD DESIGN
         ══════════════════════════════════════════════════════════════════════ */}
      <aside
        className={`hidden md:flex flex-col h-full border-r relative z-40 transition-all duration-300 ease-in-out select-none shadow-2xl ${
          isSidebarCollapsed ? 'w-20' : 'w-72'
        }`}
        style={{
          backgroundColor: 'var(--athlon-sidebar)',
          borderColor: 'var(--athlon-border)',
        }}
      >
        {/* Header Strip with Athlon Brand Emblem & Collapse Toggle */}
        <div
          className={`border-b flex items-center transition-all ${
            isSidebarCollapsed ? 'p-3 justify-center flex-col gap-3' : 'px-4 py-2 h-[72px] justify-between'
          }`}
          style={{ borderColor: 'var(--athlon-border)' }}
        >
          {!isSidebarCollapsed ? (
            <div className="flex items-center min-w-0 flex-1 mr-2">
              <AthlonLogo height={82} className="-my-2" />
            </div>
          ) : (
            <AthlonLogo collapsed />
          )}

          {/* Toggle Button */}
          <button
            onClick={toggleSidebar}
            title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            className="p-2 rounded-xl border text-foreground/60 hover:text-foreground hover:bg-white/5 active:scale-95 transition-all shrink-0"
            style={{ borderColor: 'var(--athlon-border)' }}
          >
            {isSidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4 text-primary" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-6 overflow-y-auto hide-scrollbar">
          {navSections.map((section, idx) => (
            <div key={idx} className="space-y-1.5">
              {!isSidebarCollapsed && (
                <div className="px-3 text-[10px] font-black uppercase tracking-widest text-foreground/40 mb-2 truncate">
                  {section.title}
                </div>
              )}

              {section.items.map((item) => {
                const isActive =
                  pathname === item.href || (item.href !== `/org/${orgId}/dashboard` && pathname.startsWith(item.href));

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={(e) => {
                      const lockedFeat = (item as any).lockedFeature;
                      if (lockedFeat) {
                        e.preventDefault();
                        openFeaturePaywall(orgId, lockedFeat, item.name);
                        return;
                      }
                      const lockedVenueFeat = (item as any).lockedVenueFeature;
                      if (lockedVenueFeat) {
                        e.preventDefault();
                        openVenueFeaturePaywall(orgId, lockedVenueFeat, item.name);
                        return;
                      }
                      const lockedOrgFeat = (item as any).lockedOrgFeature as
                        | { orgType: SupportedOrgSubscriptionType; code: string }
                        | undefined;
                      if (lockedOrgFeat) {
                        e.preventDefault();
                        openOrgFeaturePaywall(orgId, lockedOrgFeat.orgType, lockedOrgFeat.code, item.name);
                      }
                    }}
                    title={isSidebarCollapsed ? item.name : undefined}
                    className={`flex items-center rounded-2xl transition-all font-bold text-xs group relative ${
                      isSidebarCollapsed ? 'justify-center p-3.5' : 'justify-between px-3.5 py-3'
                    } ${
                      isActive
                        ? 'bg-primary/15 text-primary border border-primary/30 shadow-md shadow-primary/5 font-black'
                        : 'text-foreground/70 hover:text-foreground hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon
                        className={`w-5 h-5 transition-transform group-hover:scale-110 ${
                          isActive ? 'text-primary' : 'text-foreground/60'
                        }`}
                      />
                      {!isSidebarCollapsed && <span>{item.name}</span>}
                    </div>

                    {!isSidebarCollapsed && item.badge && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-black ${
                          item.badge === 'PRO' || item.badge === 'STARTER+'
                            ? 'bg-gradient-to-r from-amber-500/20 to-yellow-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1 shadow-sm'
                            : item.isLive
                            ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse'
                            : 'bg-primary/10 text-primary border border-primary/20'
                        }`}
                      >
                        {(item.badge === 'PRO' || item.badge === 'STARTER+') && <Lock className="w-2.5 h-2.5" />}
                        <span>{item.badge}</span>
                      </span>
                    )}

                    {isSidebarCollapsed && isActive && (
                      <div className="absolute right-1 top-1/2 -translate-y-1/2 w-1 h-5 rounded-full bg-primary" />
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Quick Link to Personal Portal */}
        {!isSidebarCollapsed && (
          <div className="px-4 py-2">
            <Link
              href="/home"
              className="w-full p-3 rounded-2xl border bg-gradient-to-r from-primary/10 to-emerald-500/10 hover:from-primary/20 hover:to-emerald-500/20 border-primary/30 flex items-center justify-between text-left transition-all shadow-md group"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-primary text-black flex items-center justify-center font-black shrink-0 shadow-md shadow-primary/30">
                  <Home className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-foreground">Athlete Portal</div>
                  <div className="text-[10px] text-foreground/50 truncate">Personal Hub</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-primary group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        )}

        {/* User / Org Footer Profile & Logout */}
        <div
          className={`p-3 border-t flex items-center ${
            isSidebarCollapsed ? 'flex-col gap-3 justify-center' : 'justify-between gap-3'
          }`}
          style={{
            backgroundColor: 'var(--athlon-sidebar)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          {!isSidebarCollapsed && (
            <Link
              href={`/org/${orgId}/profile`}
              className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-80 transition-opacity group"
            >
              <div
                className="w-9 h-9 rounded-xl overflow-hidden border bg-black/40 flex items-center justify-center shrink-0 group-hover:border-primary/50 transition-colors"
                style={{ borderColor: 'var(--athlon-border)' }}
              >
                {activeOrg.logo ? (
                  <img src={activeOrg.logo} alt={activeOrg.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="font-black text-xs text-primary">{activeOrg.name.charAt(0)}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-black text-foreground truncate group-hover:text-primary transition-colors">{activeOrg.name}</div>
                <div className="text-[10px] font-mono text-primary truncate">{activeOrg.type} Profile →</div>
              </div>
            </Link>
          )}

          <button
            onClick={() => {
              logout();
              window.location.href = '/';
            }}
            title="Logout"
            className={`rounded-xl border text-foreground/50 hover:text-red-400 hover:bg-red-500/10 hover:border-red-500/30 active:scale-95 transition-all flex items-center justify-center ${
              isSidebarCollapsed ? 'p-2.5 w-full' : 'p-2'
            }`}
            style={{ borderColor: 'var(--athlon-border)' }}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* ══════════════════════════════════════════════════════════════════════
          MAIN CONTENT AREA
         ══════════════════════════════════════════════════════════════════════ */}
      <main className="flex-1 overflow-y-auto overscroll-y-contain overscroll-x-none overflow-x-hidden min-w-0 w-full max-w-full bg-background md:pb-0 pb-28">
        {isWorkspaceAccessBlocked ? (
          <div className="min-h-[78vh] flex items-center justify-center p-4 sm:p-6">
            <div className="w-full max-w-md rounded-[30px] border border-border bg-card text-foreground overflow-hidden shadow-[0_20px_60px_-15px_rgba(0,0,0,0.2)] dark:shadow-[0_24px_70px_-15px_rgba(0,0,0,0.65)] relative">
              {/* Header Zone with Subtle Ambient Glow */}
              <div className="relative px-6 pt-7 pb-5 text-center overflow-hidden">
                <div
                  className={`absolute -top-14 left-1/2 -translate-x-1/2 w-48 h-48 rounded-full blur-3xl opacity-15 dark:opacity-20 pointer-events-none ${
                    isPendingAdminApproval ? 'bg-amber-500' : 'bg-primary'
                  }`}
                />

                {/* Dual-Ring Icon Medallion */}
                <div className="relative z-10 w-18 h-18 mx-auto mb-4 flex items-center justify-center">
                  <div
                    className={`absolute inset-0 rounded-[22px] opacity-20 ${
                      isPendingAdminApproval
                        ? 'bg-amber-500 animate-ping [animation-duration:2.6s]'
                        : 'bg-primary'
                    }`}
                  />
                  <div
                    className={`relative w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg ${
                      isPendingAdminApproval
                        ? 'bg-amber-500 text-black shadow-amber-500/30'
                        : 'bg-primary text-primary-foreground shadow-primary/30'
                    }`}
                  >
                    {isPendingAdminApproval ? (
                      <Clock className="w-7 h-7 stroke-[2.4]" />
                    ) : (
                      <Lock className="w-7 h-7 stroke-[2.4]" />
                    )}
                  </div>
                </div>

                <div className="relative z-10 space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-surface border border-border text-foreground/80">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isPendingAdminApproval
                          ? 'bg-amber-500 animate-pulse'
                          : 'bg-primary'
                      }`}
                    />
                    <span>
                      {isPendingAdminApproval
                        ? 'Manual Approval Pending'
                        : 'Activation Required'}
                    </span>
                  </div>

                  <h2 className="text-xl font-black text-foreground tracking-tight pt-1">
                    {isPendingAdminApproval
                      ? 'Waiting for Admin Approval'
                      : 'Activate Your Workspace'}
                  </h2>

                  <p className="text-xs text-text-muted leading-relaxed max-w-xs mx-auto">
                    {isPendingAdminApproval
                      ? 'Your plan request is being verified by the Admin team. All modules will unlock immediately once approved.'
                      : 'Select and activate a subscription plan to unlock all modules for this workspace.'}
                  </p>
                </div>
              </div>

              {/* Body: Plan Summary & Step Tracker */}
              <div className="px-6 pb-6 space-y-4">
                {/* Workspace + Requested Plan Capsule */}
                <div className="rounded-2xl bg-surface/80 dark:bg-white/[0.03] border border-border/80 p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0 text-left">
                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-text-muted block">
                      {activeOrg.name}
                    </span>
                    <span className="text-sm font-black text-foreground truncate block mt-0.5">
                      {isPendingAdminApproval ? pendingPlanLabel : 'No Active Plan'}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border ${
                      isPendingAdminApproval
                        ? 'bg-amber-500/12 border-amber-500/30 text-amber-600 dark:text-amber-400'
                        : 'bg-surface border-border text-text-muted'
                    }`}
                  >
                    {isPendingAdminApproval ? 'In Review' : 'Locked'}
                  </span>
                </div>

                {/* 3-Step Approval Progress */}
                {isPendingAdminApproval && (
                  <div className="rounded-2xl bg-surface/50 dark:bg-white/[0.02] border border-border/70 px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-col items-center gap-1 flex-1">
                        <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[11px] font-black">
                          ✓
                        </div>
                        <span className="text-[9.5px] font-bold text-foreground">Submitted</span>
                      </div>
                      <div className="h-[2px] flex-1 bg-amber-500/40 rounded-full -mt-4" />
                      <div className="flex flex-col items-center gap-1 flex-1">
                        <div className="w-6 h-6 rounded-full bg-amber-500 text-black flex items-center justify-center shadow-sm shadow-amber-500/30">
                          <Clock className="w-3.5 h-3.5 stroke-[2.5]" />
                        </div>
                        <span className="text-[9.5px] font-extrabold text-amber-600 dark:text-amber-400">
                          Admin Review
                        </span>
                      </div>
                      <div className="h-[2px] flex-1 bg-border rounded-full -mt-4" />
                      <div className="flex flex-col items-center gap-1 flex-1">
                        <div className="w-6 h-6 rounded-full bg-surface border border-border text-text-muted flex items-center justify-center">
                          <Lock className="w-3 h-3" />
                        </div>
                        <span className="text-[9.5px] font-bold text-text-muted">Unlocked</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="space-y-2.5 pt-1">
                  {isPendingAdminApproval ? (
                    <button
                      type="button"
                      onClick={handleRefreshApprovalStatus}
                      className="w-full py-3 px-4 rounded-2xl bg-primary text-primary-foreground font-black text-xs flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Check Approval Status</span>
                    </button>
                  ) : (
                    <Link
                      href={subscriptionPageHref}
                      className="w-full py-3 px-4 rounded-2xl bg-primary text-primary-foreground font-black text-xs flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:opacity-95 active:scale-[0.98] transition-all"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>Choose a Plan</span>
                    </Link>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <Link
                      href={subscriptionPageHref}
                      className="py-2.5 px-3 rounded-2xl border border-border bg-surface hover:border-primary/40 text-xs font-bold text-foreground text-center active:scale-[0.98] transition-all"
                    >
                      View Plan
                    </Link>
                    <Link
                      href="/home"
                      className="py-2.5 px-3 rounded-2xl border border-border bg-surface hover:border-primary/40 text-xs font-bold text-foreground text-center active:scale-[0.98] transition-all"
                    >
                      Go Home
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          children
        )}
      </main>
      <OrganizerPaywallModal />
      <FeaturePaywallModal />
      <OrgSubscriptionPaywallModal />

      {/* ══════════════════════════════════════════════════════════════════════
          MOBILE BOTTOM NAV (Floating Pill Dock)
         ══════════════════════════════════════════════════════════════════════ */}
      <FloatingBottomNav
        zIndexClass="z-40"
        leftItems={[
          ...(navItems[0]
            ? [
                {
                  label: navItems[0].name,
                  href: navItems[0].href,
                  iconType: 'home' as const,
                  active: pathname === navItems[0].href,
                },
              ]
            : []),
          ...(navItems[1]
            ? [
                {
                  label: navItems[1].name,
                  href: navItems[1].href,
                  iconType: getOrg3DIconType(navItems[1].name),
                  active: pathname === navItems[1].href,
                },
              ]
            : []),
        ] as FloatingBottomNavItem[]}
        rightItems={[
          ...(navItems[2]
            ? [
                {
                  label: navItems[2].name,
                  href: navItems[2].href,
                  iconType: getOrg3DIconType(navItems[2].name),
                  active: pathname === navItems[2].href,
                },
              ]
            : []),
          {
            label: 'Profile',
            href: `/org/${orgId}/profile`,
            iconType: 'profile',
            active: pathname === `/org/${orgId}/profile`,
          },
        ] as FloatingBottomNavItem[]}
      />
    </div>
  );
}
