'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  MapPin,
  Check,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Zap,
  Calendar,
  CreditCard,
  ChevronDown,
  ChevronUp,
  Star,
  Flame,
  Layers,
  Crown,
  Trophy,
  GraduationCap,
  Users,
  Search,
  BadgeCheck,
  HelpCircle,
  PhoneCall,
  CheckCircle2,
  Lock,
  ArrowUpRight,
  SlidersHorizontal,
  Ticket,
  Clock,
  IndianRupee,
  Shield,
  Tag,
  Activity,
  Sliders,
  ChevronRight,
  CheckSquare,
  UserCheck,
  Gavel,
  Radio,
  Eye,
  Home,
  Headphones,
  AlertCircle,
  X,
  LayoutGrid,
  List,
  GalleryHorizontalEnd,
  Info
} from 'lucide-react';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { useWorkspaceStore, Organization } from '@/lib/store/useWorkspaceStore';
import { useOrgModulesStore } from '@/lib/store/useOrgModulesStore';
import { OrganizationModuleConfig } from '@/lib/api/organizationModule';
import { SubscriptionService, VenueSubscriptionPlan, UserSubscriptionRequest } from '@/lib/api/subscription';
import { OrganizerSubscriptionService, TournamentSubscriptionPlan } from '@/lib/api/organizerSubscription';
import { AcademySubscriptionService, AcademySubscriptionPlan } from '@/lib/api/academySubscription';
import { ClubSubscriptionService, ClubSubscriptionPlan } from '@/lib/api/clubSubscription';
import { CoachSubscriptionService, CoachSubscriptionPlan } from '@/lib/api/coachSubscription';
import { CommunitySubscriptionService, CommunitySubscriptionPlan } from '@/lib/api/communitySubscription';

export type BillingCycle = 'monthly' | 'yearly';
export type OrgCategory = 'COURT' | 'ORGANIZER' | 'ACADEMY' | 'CLUB' | 'COACH' | 'COMMUNITY' | (string & {});

const ICON_MAP: Record<string, any> = {
  Building2,
  MapPin,
  Trophy,
  GraduationCap,
  Users,
  Zap,
  Shield,
  Layers,
  Crown,
  Ticket,
  UserCheck,
  Activity,
  Sliders,
};

const DEFAULT_CATEGORIES: { id: OrgCategory; label: string; icon: any; count: string }[] = [
  { id: 'COURT', label: 'Venues & Turfs', icon: Building2, count: '4 Tiers' },
  { id: 'ORGANIZER', label: 'Tournaments', icon: Trophy, count: '3 Plans' },
  { id: 'ACADEMY', label: 'Academies', icon: GraduationCap, count: '4 Tiers' },
  { id: 'CLUB', label: 'Clubs & Teams', icon: Users, count: '1 Plan' },
  { id: 'COACH', label: 'Coaches', icon: Zap, count: '2 Tiers' },
  { id: 'COMMUNITY', label: 'Community', icon: Shield, count: '3 Tiers' },
];

// Generic Plan Model for multi-organization support
export interface GenericPlan {
  id: string;
  name: string;
  badge?: string;
  subtitle: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number;
  isSingleEvent?: boolean;
  isPopular?: boolean;
  commissionRate?: number;
  quotas: { label: string; value: string }[];
  highlightFeatures: string[];
  disabledFeatures?: string[];
  theme: {
    border: string;
    gradient: string;
    accent: string;
    badgeBg: string;
    badgeText: string;
  };
}

// Feature Label Maps for Dynamic Features Translation
const VENUE_FEATURE_LABELS: Record<string, string> = {
  VENUE_FACILITY_MANAGEMENT: 'Bookable Facility & Court Management',
  VENUE_DYNAMIC_PRICING: 'Dynamic Peak & Weekend Pricing Rules',
  VENUE_RECURRING_BOOKINGS: 'Recurring Academy Batch Reservations',
  VENUE_ADVANCED_CRM: 'Customer CRM & VIP Spend Tracking',
  VENUE_MEMBERSHIPS: 'Prepaid Play Passes & Membership Wallets',
  VENUE_PREPAID_PACKAGES: 'Prepaid Court Packages & Bundles',
  VENUE_COUPONS: 'Promotional Discount Coupons & Promo Codes',
  VENUE_LOYALTY: 'Player Loyalty Rewards & Cashbacks',
  VENUE_QR_CHECKIN: 'Contactless QR Player Check-in & Gate Pass',
  VENUE_POS: 'POS Billing & Pro-Shop Counter Sales',
  VENUE_EQUIPMENT_RENTAL: 'Equipment Rentals & Return Tracking',
  VENUE_INVENTORY: 'Stock Movement & Inventory Tracking',
  VENUE_ADVANCED_INVENTORY: 'Multi-Location Inter-Branch Inventory',
  VENUE_EXPENSES: 'Expense Ledgers & P&L Statements',
  VENUE_ADVANCED_ANALYTICS: 'Revenue Forecasting & Utilization Heatmaps',
  VENUE_STAFF_ATTENDANCE: 'Staff Shift Schedules & Attendance',
  VENUE_PAYROLL: 'Staff Payroll Calculation & Commission',
  VENUE_ASSET_MANAGEMENT: 'Court Maintenance Blocks & Asset Logs',
  VENUE_CLEANING: 'Automated Cleaning Shift Rosters',
  VENUE_MULTI_BRANCH: 'Multi-Branch Unified Switcher',
  VENUE_API_ACCESS: 'Direct API Webhooks & Financial Sync',
};

const TOURNAMENT_FEATURE_LABELS: Record<string, string> = {
  BASIC_SETUP: 'Basic Tournament Structure & Categories',
  ONLINE_REGISTRATION: 'Online Registration & UPI Payment Verification',
  PAYMENT_VERIFICATION: 'Automated Payment Verification Desk',
  DOUBLES_PARTNER_LINKING: 'Doubles Partner Linking & Automated Draws',
  KNOCKOUT_AND_LEAGUE_DRAWS: 'Single Knockout & Round-Robin Draws',
  POOLED_KNOCKOUT: 'Pooled Knockout & Multi-Stage Draws',
  ADVANCED_DRAWS: 'Advanced Double-Elimination & Compass Draws',
  BASIC_AUTO_SCHEDULING: 'Automated Match Scheduling Engine',
  ADVANCED_SCHEDULING: 'Intelligent Court Scheduling & Conflict Detection',
  REST_INTERVAL_ENFORCEMENT: 'Mandatory Rest Interval Enforcement',
  ADVANCED_SEEDING: 'Advanced Seeding Matrix & Player Ratings',
  LIVE_SCORING: 'Digital Umpire Console for Real-Time Scoring',
  BASIC_OBS_OVERLAYS: 'Live Scoring & Basic 1080p OBS Broadcast Overlays',
  ADVANCED_BROADCAST_OVERLAYS: 'Dynamic OBS Broadcast Stream Overlays & Sponsor Ads',
  BASIC_FINANCIAL_REPORTING: 'Financial Reporting & Official PDF Certificates',
  ADVANCED_FINANCIAL_REPORTING: 'Advanced Financial Ledgers & Cash Flow Reports',
  TOURNAMENT_CERTIFICATES: 'Official PDF Certificates & Badges',
  SPONSOR_PLACEMENTS: 'Sponsor Placements on Public Pages',
  SPONSOR_ROTATION: 'Dynamic Multi-Sponsor Banner Rotation',
  TOURNAMENT_INVENTORY: 'Tournament Equipment & Shuttle Stock Tracking',
  ADVANCED_PERMISSIONS: 'Staff Roles & Permission Matrix',
  TEAM_CHAMPIONSHIP: 'Team Championship Multi-Match Ties',
  AUCTION_PLAYER_REGISTRATION: 'Automated Auction Player Registration',
  FULL_AUCTION: 'Full Auction Mode Support',
  PARTIAL_AUCTION: 'Partial Auction Mode Support',
  NO_AUCTION: 'Standard Non-Auction Mode Support',
  FRANCHISE_SQUAD_MANAGEMENT: 'Franchise Owner Purse & Squad Management',
  LIVE_AUCTION_ELIGIBLE: 'Live Player Auction Console Included',
  LIVE_AUCTION_ACTIVATION: 'Real-Time Live Player Auction & Bidding Console',
  STANDALONE_AUCTION_MODULE: 'Dedicated Standalone Player Auction Module',
  TIE_RUBBER_SCORING: 'Rubber Tie Scoring Matrix',
  ADVANCED_ORGANIZER_ERP: 'Complete Organizer ERP & Stock Movement',
  CROSS_VENUE_COORDINATION: 'Cross-Venue Coordination & Master Timetables',
};

const ACADEMY_FEATURE_LABELS: Record<string, string> = {
  ACADEMY_BASIC_ROSTER: 'Active Trainee Roster Management',
  ACADEMY_ATTENDANCE: 'Daily Student Attendance Register',
  ACADEMY_FEE_TRACKING: 'Offline & Online Fee Collection Ledger',
  ACADEMY_DIGITAL_ID: 'Student Digital Identity Cards & QR Pass',
  ACADEMY_FEE_REMINDERS: 'Automated Monthly Fee WhatsApp Reminders',
  ACADEMY_PARENT_NOTICES: 'Parent Notice Broadcasts & SMS Updates',
  ACADEMY_SKILL_ASSESSMENT: 'Custom Fitness, Agility & Skill Benchmarks',
  ACADEMY_INTERNAL_MATCHES: 'Internal Practice Match Setup & Leaderboard',
  ACADEMY_MULTI_CENTRE: 'Multi-Campus Branch Switcher & Multi-Centre Sync',
  ACADEMY_EQUIPMENT_INVENTORY: 'Equipment & Training Gear Inventory',
  ACADEMY_COACH_PAYROLL: 'Coach Payroll Calculation & Session Shift Logs',
  ACADEMY_ONLINE_ADMISSIONS: 'Online Student Admissions & Registration Forms',
  ACADEMY_PERFORMANCE_ANALYTICS: 'Coach Video Review & Performance Feedback Notes',
  ACADEMY_DIRECT_DEBIT: 'Automated UPI Fee Payment Collection Links',
  ACADEMY_TRANSFER_LOGS: 'Trainee Inter-Campus Transfers & Historical Logs',
  ACADEMY_WHITE_LABEL: 'White-Label Custom Trainee / Parent Mobile App',
};

const CLUB_FEATURE_LABELS: Record<string, string> = {
  CLUB_BATCH_MANAGEMENT: 'Court Batch & Slot Scheduling Calendar',
  CLUB_ATTENDANCE: 'Member RSVP & Live Check-in Attendance',
  CLUB_FEE_TRACKING: 'Member Fee Dues & Collection Tracking',
  CLUB_EXPENSE_KITTY: 'Shared Kitty & Expense Splitter',
  CLUB_LEADERBOARD: 'Intra-Club Match Scoring & Leaderboard',
  CLUB_MATCH_SCORING: 'Live Game Scoring & Head-to-Head Stats',
  CLUB_INVENTORY: 'Shuttlecock & Equipment Inventory Tracking',
};

const COACH_FEATURE_LABELS: Record<string, string> = {
  COACH_CALENDAR: 'Personal Coaching Calendar & Slot Booking',
  COACH_ATTENDANCE: 'Trainee Daily Check-in & Session Attendance',
  COACH_FEE_TRACKING: 'Rate Cards & Direct Digital UPI Receipts',
  COACH_PROFILE: 'Coach Public Profile & Discovery Showcase',
  COACH_DRILL_CARDS: 'Trainee Drill Cards & Progress Reports',
  COACH_AUTO_REMINDERS: 'Automated Monthly Fee WhatsApp Reminders',
  COACH_VERIFIED_BADGE: 'Verified Coach Badge & Priority Search',
  COACH_VIDEO_ANALYSIS: 'Trainee Video Review & Performance Feedback',
};

const COMMUNITY_FEATURE_LABELS: Record<string, string> = {
  COMMUNITY_SESSIONS: 'Weekly Pickup Sessions & RSVP Queue',
  COMMUNITY_RSVP: 'Member RSVPs, Guest Counts & Check-in',
  COMMUNITY_FEED: 'Interactive Social Feed, Posts & Photos',
  COMMUNITY_POLLS: 'Member Polls & Group Decision Voting',
  COMMUNITY_EXPENSE_KITTY: 'Shared Kitty & Expense Splitter',
  COMMUNITY_LEADERBOARD: 'Friendly Match Scoring & ELO Leaderboard',
  COMMUNITY_MATCH_SCORING: 'Match Result Records & Head-to-Head Stats',
  COMMUNITY_AUTO_ALERTS: 'WhatsApp Session Alerts & Reminders',
};

// Standalone Add-on: Live Player Auction Activation Pass
const AUCTION_PASS_PLAN: GenericPlan = {
  id: 'AUCTION_PASS',
  name: 'Live Auction',
  badge: '⚡ ADD-ON • ₹499',
  isSingleEvent: true,
  subtitle: 'Real-Time Player Auction Console',
  description: 'Unlock live player bidding console for 1 tournament. Unlimited rounds, pause/resume free, multi-session free.',
  monthlyPrice: 499,
  yearlyPrice: 499,
  quotas: [
    { label: 'Event', value: '1 Tournament' },
    { label: 'Bidding', value: 'Real-Time Console' },
    { label: 'Purse', value: 'Franchise Wallets' },
  ],
  highlightFeatures: [
    'Real-Time Live Player Bidding & Calling Console',
    'Franchise Owner Purse Balances & Bid Increments',
    'Category-wise Player Pools & Sold/Unsold State',
    'Squad Limits & Automated Team Roster Assignment',
    'Pausing, Resuming & Multi-Day Sessions Cost ₹0 Extra',
    'YouTube Live Auction Graphics & Player Profile Overlays',
  ],
  disabledFeatures: [],
  theme: {
    border: 'border-amber-500/40 dark:border-amber-500/50 shadow-amber-500/15 ring-1 ring-amber-500/30',
    gradient: 'from-amber-500/[0.10] via-card to-card dark:from-amber-950/50 dark:via-slate-900 dark:to-slate-950',
    accent: 'text-amber-600 dark:text-amber-400',
    badgeBg: 'bg-amber-500/20 border border-amber-500/40',
    badgeText: 'text-amber-700 dark:text-amber-300 font-bold',
  },
};

// 4. Sports Club Plan (Single Plan: ₹299/mo, Single Sport, All Modules)
const CLUB_PLANS: GenericPlan[] = [
  {
    id: 'CLUB_PLAN',
    name: 'Club Plan',
    badge: 'SINGLE SPORT • ALL MODULES',
    isPopular: true,
    subtitle: 'All-in-One Single Sport Club Plan',
    description: 'Single sport club management with full access to all modules — members, attendance, matches, leaderboards, finances & inventory.',
    monthlyPrice: 299,
    yearlyPrice: 2999,
    quotas: [
      { label: 'Sports', value: 'Single Sport' },
      { label: 'Members', value: 'Unlimited' },
      { label: 'Modules', value: 'All Included' },
    ],
    highlightFeatures: [
      'Single Sport Club Management',
      'Full Access to All Club Modules',
      'Unlimited Members & Coordinators',
      'Court Batch Slot Scheduling & Visual Calendar',
      'Member RSVP & Live Check-in Attendance',
      'Shared Kitty & Expense Splitter',
      'Member Fee Dues & Collection Tracking',
      'Intra-Club Match Scoring & Leaderboard',
      'Equipment Inventory & Feed Gallery',
    ],
    disabledFeatures: [],
    theme: {
      border: 'border-emerald-500/50 dark:border-emerald-500/70 shadow-emerald-500/15 ring-1 ring-emerald-500/30',
      gradient: 'from-emerald-500/[0.1] via-card to-card dark:from-emerald-950/70 dark:via-slate-900 dark:to-slate-950',
      accent: 'text-emerald-600 dark:text-emerald-400',
      badgeBg: 'bg-gradient-to-r from-emerald-500 to-teal-400',
      badgeText: 'text-slate-950 font-black',
    },
  },
];

// 5. Coach Plans (2 Paid Tiers: Starter ₹299/mo, Pro ₹999/mo — Single Sport, All Modules)
const COACH_PLANS: GenericPlan[] = [
  {
    id: 'COACH_STARTER',
    name: 'Starter Plan',
    badge: '50 STUDENTS · 3 RATE CARDS',
    subtitle: 'Single Sport · Solo Coaches',
    description: 'Single sport coach plan with up to 50 students, 3 package rate cards, and full access to all modules.',
    monthlyPrice: 299,
    yearlyPrice: 2999,
    quotas: [
      { label: 'Sports', value: 'Single Sport' },
      { label: 'Students', value: 'Max 50' },
      { label: 'Rate Cards', value: '3 Packages' },
    ],
    highlightFeatures: [
      'Single Sport Coach Workspace',
      'Maximum 50 Active Students',
      '3 Package Rate Cards',
      'Full Access to All Coach Modules',
      'Personal Coaching Calendar & Attendance',
      'Fee Tracking, Drill Cards & Verified Profile',
    ],
    disabledFeatures: [],
    theme: {
      border: 'border-amber-500/40 dark:border-amber-500/50',
      gradient: 'from-amber-500/[0.08] via-card to-card dark:from-amber-950/40 dark:via-slate-900 dark:to-slate-950',
      accent: 'text-amber-600 dark:text-amber-400',
      badgeBg: 'bg-amber-500/15 border border-amber-500/30',
      badgeText: 'text-amber-700 dark:text-amber-300 font-bold',
    },
  },
  {
    id: 'COACH_PRO',
    name: 'Pro Plan',
    badge: '👑 UNLIMITED STUDENTS',
    isPopular: true,
    subtitle: 'Single Sport · High-Volume Coaches',
    description: 'Single sport coach plan with unlimited students, unlimited package rate cards, and full access to all modules.',
    monthlyPrice: 999,
    yearlyPrice: 9999,
    quotas: [
      { label: 'Sports', value: 'Single Sport' },
      { label: 'Students', value: 'Unlimited' },
      { label: 'Rate Cards', value: 'Unlimited' },
    ],
    highlightFeatures: [
      'Single Sport Coach Workspace',
      'Unlimited Active Students',
      'Unlimited Package Rate Cards',
      'Full Access to All Coach Modules',
      'Personal Coaching Calendar & Attendance',
      'Fee Tracking, Drill Cards & Verified Profile',
    ],
    disabledFeatures: [],
    theme: {
      border: 'border-orange-500/50 dark:border-orange-500/70 shadow-orange-500/15 ring-1 ring-orange-500/30',
      gradient: 'from-orange-500/[0.1] via-card to-card dark:from-orange-950/70 dark:via-slate-900 dark:to-slate-950',
      accent: 'text-orange-600 dark:text-orange-400',
      badgeBg: 'bg-gradient-to-r from-amber-500 to-orange-500',
      badgeText: 'text-slate-950 font-black',
    },
  },
];

// 6. Community Plans (3 Tiers: Free ₹0, Starter ₹399/mo, Pro ₹799/mo)
const COMMUNITY_PLANS: GenericPlan[] = [
  {
    id: 'COMMUNITY_FREE',
    name: 'Free Plan',
    badge: 'FREE FOREVER',
    subtitle: 'Single Sport · Unlimited Members',
    description: 'Single sport community with unlimited members, up to 5 sessions, 20 matches, and all modules except Tournament & Feed.',
    monthlyPrice: 0,
    yearlyPrice: 0,
    quotas: [
      { label: 'Members', value: 'Unlimited' },
      { label: 'Sessions', value: 'Max 5' },
      { label: 'Matches', value: 'Max 20' },
    ],
    highlightFeatures: [
      'Single Sport Community',
      'Unlimited Members & Coordinators',
      'Maximum 5 Sessions',
      'Maximum 20 Matches',
      'All Modules Except Tournament & Feed',
    ],
    disabledFeatures: ['Community Feed', 'Community Tournaments'],
    theme: {
      border: 'border-sky-500/40 dark:border-sky-500/50',
      gradient: 'from-sky-500/[0.08] via-card to-card dark:from-sky-950/40 dark:via-slate-900 dark:to-slate-950',
      accent: 'text-sky-600 dark:text-sky-400',
      badgeBg: 'bg-sky-500/15 border border-sky-500/30',
      badgeText: 'text-sky-700 dark:text-sky-300 font-bold',
    },
  },
  {
    id: 'COMMUNITY_STARTER',
    name: 'Starter Plan',
    badge: '⭐ POPULAR · 50 FEEDS',
    isPopular: true,
    subtitle: 'Single Sport · Growing Communities',
    description: 'Single sport community with unlimited members, up to 20 sessions, unlimited matches, 50 feeds, and all modules except Tournament.',
    monthlyPrice: 399,
    yearlyPrice: 3999,
    quotas: [
      { label: 'Sessions', value: 'Max 20' },
      { label: 'Matches', value: 'Unlimited' },
      { label: 'Feeds', value: 'Max 50' },
    ],
    highlightFeatures: [
      'Single Sport Community',
      'Unlimited Members & Coordinators',
      'Maximum 20 Sessions',
      'Unlimited Matches',
      'Maximum 50 Feed Posts',
      'All Modules Except Tournament',
    ],
    disabledFeatures: ['Community Tournaments'],
    theme: {
      border: 'border-blue-500/50 dark:border-blue-500/70 shadow-blue-500/15 ring-1 ring-blue-500/30',
      gradient: 'from-blue-500/[0.1] via-card to-card dark:from-blue-950/70 dark:via-slate-900 dark:to-slate-950',
      accent: 'text-blue-600 dark:text-blue-400',
      badgeBg: 'bg-gradient-to-r from-sky-500 to-blue-600',
      badgeText: 'text-white font-black',
    },
  },
  {
    id: 'COMMUNITY_PRO',
    name: 'Pro Plan',
    badge: '👑 ALL MODULES · 1 TOURNAMENT',
    subtitle: 'Single Sport · Full Community Suite',
    description: 'Single sport community with unlimited members, sessions, matches & feeds, 1 tournament, and full access to all modules.',
    monthlyPrice: 799,
    yearlyPrice: 7999,
    quotas: [
      { label: 'Sessions', value: 'Unlimited' },
      { label: 'Feeds', value: 'Unlimited' },
      { label: 'Tournament', value: '1 Included' },
    ],
    highlightFeatures: [
      'Single Sport Community',
      'Unlimited Members & Coordinators',
      'Unlimited Sessions, Matches & Feeds',
      '1 Community Tournament Included',
      'Full Access to All Modules',
    ],
    disabledFeatures: [],
    theme: {
      border: 'border-indigo-500/50 dark:border-indigo-500/70 shadow-indigo-500/15',
      gradient: 'from-indigo-500/[0.1] via-card to-card dark:from-indigo-950/70 dark:via-slate-900 dark:to-slate-950',
      accent: 'text-indigo-600 dark:text-indigo-400',
      badgeBg: 'bg-gradient-to-r from-indigo-500 to-purple-600',
      badgeText: 'text-white font-black',
    },
  },
];

const VENUE_FAQS = [
  {
    question: "How are facility & court limits calculated?",
    answer: "Facility limits represent bookable physical resources (courts, turfs, pitches, swimming pools, nets) managed in your venue. For example, a 6-badminton-court hall requires a plan with at least 6 facilities (Starter allows up to 3, Professional allows up to 10)."
  },
  {
    question: "Do staff limits include the venue owner?",
    answer: "Yes, the staff limit includes the owner and all invited team accounts (Facility Admins, Front Desk / Receptionists, Court Supervisors, and Accounts Managers)."
  },
  {
    question: "How do marketplace commissions work?",
    answer: "Athlon charges a marketplace commission only on online bookings received from the public Athlon consumer app. Direct walk-in desk bookings, offline reservations, and cash payments have 0% platform fee. Higher plans enjoy lower marketplace commissions (down to 2%)."
  },
  {
    question: "Can I upgrade or switch from monthly to annual billing anytime?",
    answer: "Yes, you can upgrade your plan or switch between monthly and annual billing at any time from your Venue Subscription dashboard. Switching to annual saves approximately 20% (equal to 2 months free per year)."
  },
  {
    question: "How do prepaid play passes and memberships work in the Professional plan?",
    answer: "The Professional and Business plans unlock the Memberships engine. You can create 10-hour, 25-hour, or monthly prepaid passes, assign them to frequent players, and deduct hours during walk-in court check-ins."
  }
];

const TOURNAMENT_FAQS = [
  {
    question: "Do Tournament or Auction plans expire after a month?",
    answer: "No. Starter Plan (₹499), Pro Plan (₹999), and Auction Plan (₹499) all have no month limit and never expire until you use your event pass."
  },
  {
    question: "What is the difference between Starter Plan and Pro Plan?",
    answer: "Starter Plan (₹499) lets you host 1 complete single-sport tournament with access to all tournament modules. Pro Plan (₹999) lets you host 1 tournament or team championship with Live Player Auction included and access to all modules."
  },
  {
    question: "How does the Auction Plan (₹499) work?",
    answer: "The Auction Plan unlocks the dedicated standalone Player Auction module so you can run a live player auction (team purses, bidding console, squad rosters, and CSV export) for any single-sport match without setting up a full tournament."
  },
  {
    question: "Can I manage multiple sports on one Tournament plan?",
    answer: "Each Tournament or Auction plan is scoped to a single sport with full access to the included modules and no time restriction."
  }
];

const ACADEMY_FAQS = [
  {
    question: "How are student / trainee capacity limits calculated?",
    answer: "Student limits apply to actively enrolled trainees across your academy batches. Inactive, graduated, or paused student profiles do not consume your capacity quota."
  },
  {
    question: "What happens if we reach our student limit during mid-term admissions?",
    answer: "Existing enrolled students, daily attendance marking, and scheduled batches are never blocked or interrupted. To enroll additional new students, you can either upgrade your plan tier or add a +50 student capacity booster add-on."
  },
  {
    question: "Do coach staff accounts have individual mobile access?",
    answer: "Yes, coach logins provide dedicated staff portals to mark batch attendance, record fitness benchmark scores, and add player evaluation notes directly from their mobile phones."
  },
  {
    question: "How does the multi-campus branch switcher work in Professional and Elite plans?",
    answer: "Academy administrators can switch between campuses seamlessly with one click, manage location-specific batches and fee structures, and view consolidated financial performance."
  },
  {
    question: "Can parents view their child's attendance and pay fees online?",
    answer: "Yes, parents receive automated WhatsApp payment links and can view attendance calendars and coach evaluation notes through the Athlon student portal."
  }
];

const CLUB_FAQS = [
  {
    question: "What is included in the Club Plan?",
    answer: "For ₹299/month (or ₹2,999/year), your single-sport club receives full access to every module — court batch scheduling, member attendance, fee tracking, expense kitty, match scoring, leaderboards, inventory, and role permissions."
  },
  {
    question: "How many sports does the Club Plan cover?",
    answer: "The Club Plan is designed for a single sport per club organization with no hidden tiers or locked modules."
  },
  {
    question: "Are there limits on members or managers?",
    answer: "No — the Club Plan supports unlimited active club members and coordinators."
  },
  {
    question: "Can members view their attendance and shared kitty balance?",
    answer: "Yes, club members can check their attendance record, view upcoming court batch slots, log RSVPs, and see transparent expense breakdowns and leaderboard rankings in the Athlon club portal."
  }
];

const COACH_FAQS = [
  {
    question: "How does the Coach Starter 30-day free trial work?",
    answer: "Every newly registered Coach workspace receives 30 days of full free access to the Coach Starter tier. You can schedule sessions, enrol up to 15 trainees, and manage rate cards. From the second month onwards, you can continue for ₹299/month."
  },
  {
    question: "What is the difference between Coach Starter and Coach Professional?",
    answer: "Coach Starter (₹299/mo) supports up to 15 trainees and basic session scheduling. Coach Professional (₹499/mo) expands capacity to 50 trainees, adds customizable drill cards, fitness benchmarks, automated WhatsApp fee payment reminders, and the Verified Coach badge on Athlon."
  },
  {
    question: "How are active trainee limits counted?",
    answer: "Only currently enrolled, active trainee clients count toward your quota. Inactive, past, or graduated student profiles do not consume your capacity."
  },
  {
    question: "Can parents and trainees book 1-on-1 slots directly?",
    answer: "Yes, coaches can share their personalized Athlon booking link, allowing trainees or parents to select available coaching slots and confirm sessions seamlessly."
  }
];

const COMMUNITY_FAQS = [
  {
    question: "Is Community Free really ₹0 forever?",
    answer: "Yes, Community Free is 100% free forever for up to 50 active members. You can host unlimited pickup sessions, track RSVPs, post announcements, run polls, and share photos with no expiry date and no credit card required."
  },
  {
    question: "When should we upgrade to Community Pro?",
    answer: "When your community grows beyond 50 members (up to 250), or when you want to track shared expenses and kitty dues, record friendly match results with live leaderboards, and send automated WhatsApp event broadcasts, Community Pro gives you all these tools for just ₹199/month (or ₹1,990/year)."
  },
  {
    question: "How is the member capacity limit counted?",
    answer: "Only active members currently part of your community roster count towards your limit. Inactive or removed members do not consume member slots."
  },
  {
    question: "How does the Shared Kitty & Expense Splitter work in Community Pro?",
    answer: "Coordinators can log court booking charges, shuttlecock purchases, or refreshments into the community treasury. Athlon automatically calculates per-member contributions and tracks settlement statuses transparently."
  },
  {
    question: "Can multiple coordinators manage sessions and announcements?",
    answer: "Yes, Community Free supports up to 2 coordinators, while Community Pro supports up to 5 coordinators with dedicated event scheduling and attendance moderation permissions."
  }
];

function getPlanTheme(planCode: string, name: string) {
  const code = (planCode || name || '').toUpperCase();
  if (code.includes('FREE')) {
    return {
      border: 'border-border',
      gradient: 'from-card via-surface/60 to-surface/80 dark:from-slate-900/90 dark:to-slate-950',
      accent: 'text-foreground',
      badgeBg: 'bg-surface border border-border',
      badgeText: 'text-foreground font-bold',
    };
  }
  if (code.includes('STARTER')) {
    return {
      border: 'border-cyan-500/40 dark:border-cyan-500/50',
      gradient: 'from-cyan-500/[0.08] via-card to-card dark:from-cyan-950/40 dark:via-slate-900 dark:to-slate-950',
      accent: 'text-cyan-600 dark:text-cyan-400',
      badgeBg: 'bg-cyan-500/15 border border-cyan-500/30',
      badgeText: 'text-cyan-700 dark:text-cyan-300 font-bold',
    };
  }
  if (code.includes('PRO') || code.includes('PROFESSIONAL')) {
    return {
      border: 'border-indigo-500/50 dark:border-indigo-500/70 shadow-indigo-500/15 ring-1 ring-indigo-500/30',
      gradient: 'from-indigo-500/[0.1] via-card to-card dark:from-indigo-950/70 dark:via-slate-900 dark:to-slate-950',
      accent: 'text-indigo-600 dark:text-indigo-400',
      badgeBg: 'bg-gradient-to-r from-indigo-500 to-emerald-400',
      badgeText: 'text-slate-950 font-black',
    };
  }
  if (code.includes('BUSINESS') || code.includes('ELITE')) {
    return {
      border: 'border-emerald-500/40 dark:border-emerald-500/60 shadow-emerald-500/10',
      gradient: 'from-emerald-500/[0.08] via-card to-card dark:from-emerald-950/50 dark:via-slate-900 dark:to-slate-950',
      accent: 'text-emerald-600 dark:text-emerald-400',
      badgeBg: 'bg-emerald-500/15 border border-emerald-500/30',
      badgeText: 'text-emerald-700 dark:text-emerald-300 font-bold',
    };
  }
  if (code.includes('ENTERPRISE')) {
    return {
      border: 'border-purple-500/40 dark:border-purple-500/60 shadow-purple-500/10',
      gradient: 'from-purple-500/[0.08] via-card to-card dark:from-purple-950/50 dark:via-slate-900 dark:to-slate-950',
      accent: 'text-purple-600 dark:text-purple-400',
      badgeBg: 'bg-purple-500/15 border border-purple-500/30',
      badgeText: 'text-purple-700 dark:text-purple-300 font-bold',
    };
  }
  return {
    border: 'border-amber-500/40 dark:border-amber-500/50 shadow-amber-500/15 ring-1 ring-amber-500/30',
    gradient: 'from-amber-500/[0.10] via-card to-card dark:from-amber-950/50 dark:via-slate-900 dark:to-slate-950',
    accent: 'text-amber-600 dark:text-amber-400',
    badgeBg: 'bg-amber-500/20 border border-amber-500/40',
    badgeText: 'text-amber-700 dark:text-amber-300 font-bold',
  };
}

function mapVenuePlanToGeneric(p: VenueSubscriptionPlan): GenericPlan {
  const code = (p.planCode || '').toUpperCase();
  const isPop = code.includes('PRO');
  const maxFac = p.limits?.MAX_FACILITIES ?? p.limits?.MAX_COURTS ?? 5;
  const maxSports = p.limits?.MAX_SPORTS ?? (code.includes('BUSINESS') || code.includes('ENTERPRISE') ? -1 : 1);
  const maxStaff = p.limits?.MAX_STAFF ?? -1;
  const maxVenues = p.limits?.MAX_VENUES ?? -1;
  const isUnlimitedFac = maxFac < 0 || maxFac >= 999;
  const isMultiSport = maxSports < 0 || maxSports > 1;
  const isUnlimitedStaff = maxStaff < 0 || maxStaff >= 999;
  const isUnlimitedVenues = maxVenues < 0 || maxVenues >= 999;

  const highlights: string[] = [
    isMultiSport ? 'Multi-Sport Support (All Sports)' : 'Single Sport Support',
    isUnlimitedFac
      ? isMultiSport
        ? 'Unlimited Venues / Courts per Sport'
        : 'Unlimited Venues / Courts'
      : isMultiSport
        ? `Up to ${maxFac} Venues / Courts per Sport`
        : `Up to ${maxFac} Venues / Courts`,
    'Live Calendar, Walk-in & Online Bookings',
    'Recurring Bookings & Maintenance Blocks',
    'Dynamic Slot Pricing & Tariffs',
    'Customers, Memberships & Finances',
    'Revenue Reports & Staff Roles',
  ];

  const disabled: string[] = [];

  const badge = code.includes('STARTER') ? 'SINGLE SPORT' :
    code.includes('PRO') ? '👑 MOST POPULAR' :
      code.includes('BUSINESS') ? 'MULTI-SPORT' : 'UNLIMITED';

  const subtitle = code.includes('STARTER') ? 'Single sport · Up to 5 courts' :
    code.includes('PRO') ? 'Single sport · Unlimited courts' :
      code.includes('BUSINESS') ? 'Multi-sport · Up to 5 courts/sport' : 'Multi-sport · Unlimited courts';

  return {
    id: p.planCode,
    name: p.name.replace(/^Venue\s+/i, ''),
    badge,
    isPopular: isPop,
    subtitle,
    description: p.description,
    monthlyPrice: Number(p.monthlyPrice) || 0,
    yearlyPrice: Number(p.yearlyPrice) || 0,
    commissionRate: Number(p.marketplaceCommissionRate) || 0,
    quotas: [
      { label: 'Sports', value: isMultiSport ? 'Multi-Sport' : '1 Sport' },
      { label: 'Courts', value: isUnlimitedFac ? 'Unlimited' : isMultiSport ? `${maxFac} / Sport` : `Max ${maxFac}` },
    ],
    highlightFeatures: highlights,
    disabledFeatures: disabled,
    theme: getPlanTheme(p.planCode, p.name),
  };
}

function mapOrganizerPlanToGeneric(p: TournamentSubscriptionPlan): GenericPlan {
  const code = (p.planCode || '').toUpperCase();
  const isPop = code.includes('PRO');
  const isAuctionOnly = code.includes('AUCTION');
  const credits = p.tournamentCredits ?? p.limits?.TOURNAMENT_CREDITS ?? (isAuctionOnly ? 0 : 1);
  const auctions = p.includedAuctionCredits ?? p.limits?.INCLUDED_AUCTION_CREDITS ?? 0;

  const highlights: string[] = [];
  if (isAuctionOnly) {
    highlights.push('Single Sport · Player Auction Module Only');
    highlights.push('No Month Limit / No Expiry');
    highlights.push('Team Purses & Live Bidding Console');
    highlights.push('Player Pool Import & Sold / Unsold Tracking');
    highlights.push('Final Squad Rosters & CSV Export');
  } else if (isPop) {
    highlights.push('Single Sport · 1 Tournament or Team Championship');
    highlights.push('No Month Limit / No Expiry');
    highlights.push('Live Player Auction Console Included');
    highlights.push('Online Registrations, Draws & Live Scoring');
    highlights.push('Inventory, Finances, Results & Roles');
  } else {
    highlights.push('Single Sport · 1 Complete Tournament');
    highlights.push('No Month Limit / No Expiry');
    highlights.push('Online Registrations & Payment Verification');
    highlights.push('Draws, Scheduling & Live Scoring');
    highlights.push('Inventory, Finances, Results & Roles');
  }

  const disabled: string[] = [];
  if (code === 'TOURNAMENT_STARTER') {
    disabled.push('Live Player Auction & Bidding Console');
    disabled.push('Team Championship Multi-Match Ties');
  } else if (isAuctionOnly) {
    disabled.push('Full Tournament Draws & Match Scheduling');
  }

  const badge = isAuctionOnly
    ? '🔨 AUCTION MODULE ONLY'
    : isPop
      ? '👑 TOURNAMENT + AUCTION'
      : '1 TOURNAMENT · NO EXPIRY';

  const subtitle = isAuctionOnly
    ? 'Single Sport · Standalone Player Auction · No Month Limit'
    : isPop
      ? 'Single Sport · 1 Tournament or Championship + Auction · No Month Limit'
      : 'Single Sport · 1 Complete Tournament · All Modules · No Month Limit';

  const quotas = isAuctionOnly
    ? [
      { label: 'Sport', value: 'Single Sport' },
      { label: 'Module', value: 'Player Auction' },
    ]
    : [
      { label: 'Sport', value: 'Single Sport' },
      { label: 'Events', value: isPop ? '1 + Auction' : `${credits || 1} Tournament` },
    ];

  return {
    id: p.planCode,
    name: p.name.replace(/^Tournament\s+/i, ''),
    badge,
    isPopular: isPop,
    isSingleEvent: true,
    subtitle,
    description: p.description,
    monthlyPrice: Number(p.packagePrice) || 0,
    yearlyPrice: Number(p.packagePrice) || 0,
    quotas,
    highlightFeatures: highlights,
    disabledFeatures: disabled,
    theme: getPlanTheme(p.planCode, p.name),
  };
}

function mapAcademyPlanToGeneric(p: AcademySubscriptionPlan): GenericPlan {
  const code = (p.planCode || '').toUpperCase();
  const isPop = code.includes('PRO');
  const maxStudents = p.limits?.MAX_STUDENTS ?? p.maxStudents ?? 50;
  const maxCentres = p.limits?.MAX_CENTRES ?? p.maxCentres ?? 1;

  const highlights: string[] = [
    'Single Sport Academy',
    maxStudents < 0 ? 'Unlimited Active Students' : `Maximum ${maxStudents} Active Students`,
    maxCentres < 0 ? 'Unlimited Centres' : `Maximum ${maxCentres} Centre${maxCentres > 1 ? 's' : ''}`,
    'Students, Coaches & Online Admissions',
    'Daily Attendance & Fee Management',
    'Tournaments, Inventory & Feed Gallery',
    'Roles & Permissions',
  ];

  const badge = code.includes('STARTER') ? '50 STUDENTS · 1 CENTRE' :
    code.includes('PRO') ? '👑 150 STUDENTS · 2 CENTRES' :
      code.includes('BUSINESS') ? '🚀 250 STUDENTS · 5 CENTRES' : '💎 UNLIMITED · ALL CENTRES';

  const subtitle = code.includes('STARTER') ? 'Single Sport · Up to 50 Students & 1 Centre' :
    code.includes('PRO') ? 'Single Sport · Up to 150 Students & 2 Centres' :
      code.includes('BUSINESS') ? 'Single Sport · Up to 250 Students & 5 Centres' : 'Single Sport · Unlimited Students & Centres';

  return {
    id: p.planCode,
    name: p.name.replace(/^Academy\s+/i, ''),
    badge,
    isPopular: isPop,
    subtitle,
    description: p.description,
    monthlyPrice: Number(p.monthlyPrice) || 0,
    yearlyPrice: Number(p.yearlyPrice) || 0,
    quotas: [
      { label: 'Students', value: maxStudents < 0 ? 'Unlimited' : `Max ${maxStudents}` },
      { label: 'Centres', value: maxCentres < 0 ? 'Unlimited' : `${maxCentres} Centre${maxCentres > 1 ? 's' : ''}` },
    ],
    highlightFeatures: highlights,
    disabledFeatures: [],
    theme: getPlanTheme(p.planCode, p.name),
  };
}

function mapClubPlanToGeneric(p: ClubSubscriptionPlan): GenericPlan {
  const maxMembers = p.limits?.MAX_MEMBERS ?? p.maxMembers ?? -1;
  const maxSports = p.limits?.MAX_SPORTS ?? 1;

  const highlights: string[] = [
    maxSports === 1 ? 'Single Sport Club' : 'Multi-Sport Club',
    maxMembers < 0 ? 'Unlimited Members & Coordinators' : `Up to ${maxMembers} Club Members`,
    'Matches, Attendance & Leaderboard',
    'Tournaments & Equipment Inventory',
    'Finances, Analytics & Roles',
  ];

  return {
    id: p.planCode || 'CLUB_PLAN',
    name: p.name || 'Club Plan',
    badge: 'SINGLE SPORT • ALL MODULES',
    isPopular: true,
    subtitle: 'All-in-One Single Sport Club Plan',
    description: p.description || 'Single sport club management with full access to all modules — members, attendance, matches, leaderboards, finances & inventory.',
    monthlyPrice: Number(p.monthlyPrice) || 299,
    yearlyPrice: Number(p.yearlyPrice) || 2999,
    quotas: [
      { label: 'Sports', value: maxSports === 1 ? 'Single Sport' : 'Multi-Sport' },
      { label: 'Members', value: maxMembers < 0 ? 'Unlimited' : `Max ${maxMembers}` },
    ],
    highlightFeatures: highlights,
    disabledFeatures: [],
    theme: {
      border: 'border-emerald-500/50 dark:border-emerald-500/70 shadow-emerald-500/15 ring-1 ring-emerald-500/30',
      gradient: 'from-emerald-500/[0.1] via-card to-card dark:from-emerald-950/70 dark:via-slate-900 dark:to-slate-950',
      accent: 'text-emerald-600 dark:text-emerald-400',
      badgeBg: 'bg-gradient-to-r from-emerald-500 to-teal-400',
      badgeText: 'text-slate-950 font-black',
    },
  };
}

function mapCoachPlanToGeneric(p: CoachSubscriptionPlan): GenericPlan {
  const code = (p.planCode || '').toUpperCase();
  const isPop = code.includes('PRO');
  const maxTrainees = p.limits?.MAX_TRAINEES ?? p.maxTrainees ?? (isPop ? -1 : 50);
  const maxPackages = p.limits?.MAX_PACKAGES ?? (isPop ? -1 : 3);

  const highlights: string[] = [
    'Single Sport Coach Workspace',
    maxTrainees < 0 ? 'Unlimited Active Students' : `Maximum ${maxTrainees} Active Students`,
    maxPackages < 0 ? 'Unlimited Package Rate Cards' : `${maxPackages} Package Rate Cards`,
    'Sessions, Schedule & Daily Attendance',
    'Coaching Fees, Finances & Feed',
    'Tournaments Access',
  ];

  const badge = isPop ? '👑 UNLIMITED STUDENTS' : '50 STUDENTS · 3 RATE CARDS';
  const subtitle = isPop ? 'Single Sport · Unlimited Students & Rate Cards' : 'Single Sport · Up to 50 Students & 3 Rate Cards';

  return {
    id: p.planCode,
    name: p.name || (isPop ? 'Pro Plan' : 'Starter Plan'),
    badge,
    isPopular: isPop,
    subtitle,
    description: p.description,
    monthlyPrice: Number(p.monthlyPrice) || (isPop ? 999 : 299),
    yearlyPrice: Number(p.yearlyPrice) || (isPop ? 9999 : 2999),
    quotas: [
      { label: 'Students', value: maxTrainees < 0 ? 'Unlimited' : `Max ${maxTrainees}` },
      { label: 'Rate Cards', value: maxPackages < 0 ? 'Unlimited' : `${maxPackages} Cards` },
    ],
    highlightFeatures: highlights,
    disabledFeatures: [],
    theme: isPop
      ? {
        border: 'border-orange-500/50 dark:border-orange-500/70 shadow-orange-500/15 ring-1 ring-orange-500/30',
        gradient: 'from-orange-500/[0.1] via-card to-card dark:from-orange-950/70 dark:via-slate-900 dark:to-slate-950',
        accent: 'text-orange-600 dark:text-orange-400',
        badgeBg: 'bg-gradient-to-r from-amber-500 to-orange-500',
        badgeText: 'text-slate-950 font-black',
      }
      : {
        border: 'border-amber-500/40 dark:border-amber-500/50',
        gradient: 'from-amber-500/[0.08] via-card to-card dark:from-amber-950/40 dark:via-slate-900 dark:to-slate-950',
        accent: 'text-amber-600 dark:text-amber-400',
        badgeBg: 'bg-amber-500/15 border border-amber-500/30',
        badgeText: 'text-amber-700 dark:text-amber-300 font-bold',
      },
  };
}

function mapCommunityPlanToGeneric(p: CommunitySubscriptionPlan): GenericPlan {
  const code = (p.planCode || '').toUpperCase();
  const isStarter = code.includes('STARTER');
  const isPro = code.includes('PRO');
  const maxSessions = p.limits?.MAX_SESSIONS ?? (isPro ? -1 : isStarter ? 20 : 5);
  const maxMatches = p.limits?.MAX_MATCHES ?? (isPro || isStarter ? -1 : 20);
  const maxFeeds = p.limits?.MAX_FEEDS ?? (isPro ? -1 : isStarter ? 50 : 0);
  const maxTournaments = p.limits?.MAX_TOURNAMENTS ?? (isPro ? 1 : 0);

  const highlights: string[] = [
    'Single Sport Community',
    'Unlimited Members & Coordinators',
    maxSessions < 0 ? 'Unlimited Sessions' : `Maximum ${maxSessions} Sessions`,
    maxMatches < 0 ? 'Unlimited Matches' : `Maximum ${maxMatches} Matches`,
  ];
  if (maxFeeds < 0) highlights.push('Unlimited Feed Posts');
  else if (maxFeeds > 0) highlights.push(`Maximum ${maxFeeds} Feed Posts`);
  if (maxTournaments > 0) highlights.push(`${maxTournaments} Community Tournament Included`);
  highlights.push(isPro ? 'Full Access to All Modules' : isStarter ? 'All Modules Except Tournament' : 'All Modules Except Tournament & Feed');

  const disabled: string[] = [];
  if (maxFeeds === 0) disabled.push('Community Feed');
  if (maxTournaments === 0) disabled.push('Community Tournaments');

  const badge = isPro ? '👑 ALL MODULES · 1 TOURNAMENT' : isStarter ? '⭐ POPULAR · 50 FEEDS' : 'FREE FOREVER';
  const subtitle = isPro ? 'Single Sport · Full Community Suite' : isStarter ? 'Single Sport · Growing Communities' : 'Single Sport · Unlimited Members';

  return {
    id: p.planCode,
    name: p.name || (isPro ? 'Pro Plan' : isStarter ? 'Starter Plan' : 'Free Plan'),
    badge,
    isPopular: isStarter,
    subtitle,
    description: p.description,
    monthlyPrice: Number(p.monthlyPrice) || (isPro ? 799 : isStarter ? 399 : 0),
    yearlyPrice: Number(p.yearlyPrice) || (isPro ? 7999 : isStarter ? 3999 : 0),
    quotas: [
      { label: 'Sessions', value: maxSessions < 0 ? 'Unlimited' : `Max ${maxSessions}` },
      { label: 'Matches', value: maxMatches < 0 ? 'Unlimited' : `Max ${maxMatches}` },
    ],
    highlightFeatures: highlights,
    disabledFeatures: disabled,
    theme: isPro
      ? {
        border: 'border-indigo-500/50 dark:border-indigo-500/70 shadow-indigo-500/15',
        gradient: 'from-indigo-500/[0.1] via-card to-card dark:from-indigo-950/70 dark:via-slate-900 dark:to-slate-950',
        accent: 'text-indigo-600 dark:text-indigo-400',
        badgeBg: 'bg-gradient-to-r from-indigo-500 to-purple-600',
        badgeText: 'text-white font-black',
      }
      : isStarter
        ? {
          border: 'border-blue-500/50 dark:border-blue-500/70 shadow-blue-500/15 ring-1 ring-blue-500/30',
          gradient: 'from-blue-500/[0.1] via-card to-card dark:from-blue-950/70 dark:via-slate-900 dark:to-slate-950',
          accent: 'text-blue-600 dark:text-blue-400',
          badgeBg: 'bg-gradient-to-r from-sky-500 to-blue-600',
          badgeText: 'text-white font-black',
        }
        : {
          border: 'border-sky-500/40 dark:border-sky-500/50',
          gradient: 'from-sky-500/[0.08] via-card to-card dark:from-sky-950/40 dark:via-slate-900 dark:to-slate-950',
          accent: 'text-sky-600 dark:text-sky-400',
          badgeBg: 'bg-sky-500/15 border border-sky-500/30',
          badgeText: 'text-sky-700 dark:text-sky-300 font-bold',
        },
  };
}

// Compact Dynamic Fallback Generator for Offline Readiness
function getFallbackPlans(category: OrgCategory): GenericPlan[] {
  if (category === 'COURT') {
    const allVenueFeatures: Record<string, boolean> = {
      VENUE_FACILITY_MANAGEMENT: true,
      VENUE_DYNAMIC_PRICING: true,
      VENUE_RECURRING_BOOKINGS: true,
      VENUE_ADVANCED_CRM: true,
      VENUE_MEMBERSHIPS: true,
      VENUE_POS: true,
      VENUE_EQUIPMENT_RENTAL: true,
      VENUE_INVENTORY: true,
      VENUE_ADVANCED_ANALYTICS: true,
      VENUE_MULTI_BRANCH: true,
    };
    const defaultVenues: VenueSubscriptionPlan[] = [
      {
        planId: 1,
        planUuid: 'v-starter',
        planCode: 'VENUE_STARTER',
        name: 'Starter Plan',
        description: 'Single sport venue — manage up to 5 courts with full access to all modules.',
        displayOrder: 1,
        versionId: 1,
        versionNumber: 1,
        marketplaceCommissionRate: 0,
        monthlyPrice: 499,
        yearlyPrice: 4990,
        limits: { MAX_SPORTS: 1, MAX_FACILITIES: 5, MAX_VENUES: -1, MAX_STAFF: -1 },
        features: allVenueFeatures,
      },
      {
        planId: 2,
        planUuid: 'v-pro',
        planCode: 'VENUE_PRO',
        name: 'Pro Plan',
        description: 'Single sport venue — manage unlimited courts with full access to all modules.',
        displayOrder: 2,
        versionId: 1,
        versionNumber: 1,
        marketplaceCommissionRate: 0,
        monthlyPrice: 999,
        yearlyPrice: 9990,
        limits: { MAX_SPORTS: 1, MAX_FACILITIES: -1, MAX_VENUES: -1, MAX_STAFF: -1 },
        features: allVenueFeatures,
      },
      {
        planId: 3,
        planUuid: 'v-biz',
        planCode: 'VENUE_BUSINESS',
        name: 'Business Plan',
        description: 'Multi-sport venue — manage up to 5 courts per sport with full access to all modules.',
        displayOrder: 3,
        versionId: 1,
        versionNumber: 1,
        marketplaceCommissionRate: 0,
        monthlyPrice: 1499,
        yearlyPrice: 14990,
        limits: { MAX_SPORTS: -1, MAX_FACILITIES: 5, MAX_VENUES: -1, MAX_STAFF: -1 },
        features: allVenueFeatures,
      },
      {
        planId: 4,
        planUuid: 'v-ent',
        planCode: 'VENUE_ENTERPRISE',
        name: 'Enterprise Plan',
        description: 'Multi-sport venue — manage unlimited courts per sport with full access to all modules.',
        displayOrder: 4,
        versionId: 1,
        versionNumber: 1,
        marketplaceCommissionRate: 0,
        monthlyPrice: 2499,
        yearlyPrice: 24990,
        limits: { MAX_SPORTS: -1, MAX_FACILITIES: -1, MAX_VENUES: -1, MAX_STAFF: -1 },
        features: allVenueFeatures,
      },
    ];
    return defaultVenues.map(mapVenuePlanToGeneric);
  }

  if (category === 'ORGANIZER') {
    const defaultTournaments: TournamentSubscriptionPlan[] = [
      {
        planId: 11,
        planUuid: 't-starter',
        planCode: 'TOURNAMENT_STARTER',
        name: 'Starter Plan',
        description: 'Single sport tournament pass — host 1 complete tournament with full access to all modules and no month limit.',
        displayOrder: 1,
        versionId: 1,
        versionNumber: 1,
        packagePrice: 499,
        tournamentCredits: 1,
        includedAuctionCredits: 0,
        validityDays: -1,
        limits: { MAX_SPORTS: 1, MAX_PARTICIPANTS: -1, MAX_CATEGORIES: -1, MAX_COURTS: -1, TOURNAMENT_CREDITS: 1, INCLUDED_AUCTION_CREDITS: 0, VALIDITY_DAYS: -1 },
        features: {
          BASIC_SETUP: true,
          ONLINE_REGISTRATION: true,
          PAYMENT_VERIFICATION: true,
          DOUBLES_PARTNER_LINKING: true,
          ADVANCED_BROADCAST_OVERLAYS: true,
          TOURNAMENT_INVENTORY: true,
          ADVANCED_FINANCIAL_REPORTING: true,
        },
      },
      {
        planId: 12,
        planUuid: 't-pro',
        planCode: 'TOURNAMENT_PRO',
        name: 'Pro Plan',
        description: 'Single sport full pass — host 1 tournament or team championship with live player auction, all modules, and no month limit.',
        displayOrder: 2,
        versionId: 1,
        versionNumber: 1,
        packagePrice: 999,
        tournamentCredits: 1,
        includedAuctionCredits: 1,
        validityDays: -1,
        limits: { MAX_SPORTS: 1, MAX_PARTICIPANTS: -1, MAX_CATEGORIES: -1, MAX_COURTS: -1, TOURNAMENT_CREDITS: 1, INCLUDED_AUCTION_CREDITS: 1, AUCTION_ALLOWED: 1, VALIDITY_DAYS: -1 },
        features: {
          BASIC_SETUP: true,
          ONLINE_REGISTRATION: true,
          ADVANCED_SEEDING: true,
          ADVANCED_BROADCAST_OVERLAYS: true,
          TEAM_CHAMPIONSHIP: true,
          LIVE_AUCTION_ELIGIBLE: true,
          STANDALONE_AUCTION_MODULE: true,
          TOURNAMENT_INVENTORY: true,
        },
      },
      {
        planId: 13,
        planUuid: 't-auction',
        planCode: 'TOURNAMENT_AUCTION',
        name: 'Auction Plan',
        description: 'Dedicated standalone player auction module for any single-sport match — team purses, live bidding console, and squad export with no month limit.',
        displayOrder: 3,
        versionId: 1,
        versionNumber: 1,
        packagePrice: 499,
        tournamentCredits: 0,
        includedAuctionCredits: 1,
        validityDays: -1,
        limits: { MAX_SPORTS: 1, MAX_PARTICIPANTS: -1, TOURNAMENT_CREDITS: 0, INCLUDED_AUCTION_CREDITS: 1, AUCTION_ALLOWED: 1, STANDALONE_AUCTION_ONLY: 1, VALIDITY_DAYS: -1 },
        features: {
          STANDALONE_AUCTION_MODULE: true,
          AUCTION_PLAYER_REGISTRATION: true,
          FRANCHISE_SQUAD_MANAGEMENT: true,
          LIVE_AUCTION_ELIGIBLE: true,
        },
      },
    ];
    return defaultTournaments.map(mapOrganizerPlanToGeneric);
  }

  if (category === 'ACADEMY') {
    const allAcademyFeatures = {
      ACADEMY_BASIC_ROSTER: true,
      ACADEMY_ATTENDANCE: true,
      ACADEMY_FEE_TRACKING: true,
      ACADEMY_ONLINE_ADMISSIONS: true,
      ACADEMY_FEE_REMINDERS: true,
      ACADEMY_MULTI_CENTRE: true,
      ACADEMY_COACH_PAYROLL: true,
      ACADEMY_PERFORMANCE_ANALYTICS: true,
    };
    const defaultAcademies: AcademySubscriptionPlan[] = [
      {
        planId: 21,
        planUuid: 'a-starter',
        planCode: 'ACADEMY_STARTER',
        name: 'Starter Plan',
        description: 'Single sport academy with up to 50 students, 1 centre, and full access to all modules.',
        displayOrder: 1,
        versionId: 1,
        versionNumber: 1,
        monthlyPrice: 499,
        yearlyPrice: 4999,
        maxStudents: 50,
        maxCoaches: -1,
        maxCentres: 1,
        limits: { MAX_SPORTS: 1, MAX_STUDENTS: 50, MAX_COACHES: -1, MAX_CENTRES: 1 },
        features: allAcademyFeatures,
      },
      {
        planId: 22,
        planUuid: 'a-pro',
        planCode: 'ACADEMY_PRO',
        name: 'Pro Plan',
        description: 'Single sport academy with up to 150 students, 2 centres, and full access to all modules.',
        displayOrder: 2,
        versionId: 1,
        versionNumber: 1,
        monthlyPrice: 999,
        yearlyPrice: 9999,
        maxStudents: 150,
        maxCoaches: -1,
        maxCentres: 2,
        limits: { MAX_SPORTS: 1, MAX_STUDENTS: 150, MAX_COACHES: -1, MAX_CENTRES: 2 },
        features: allAcademyFeatures,
      },
      {
        planId: 23,
        planUuid: 'a-biz',
        planCode: 'ACADEMY_BUSINESS',
        name: 'Business Plan',
        description: 'Single sport academy with up to 250 students, up to 5 centres, and full access to all modules.',
        displayOrder: 3,
        versionId: 1,
        versionNumber: 1,
        monthlyPrice: 1499,
        yearlyPrice: 14999,
        maxStudents: 250,
        maxCoaches: -1,
        maxCentres: 5,
        limits: { MAX_SPORTS: 1, MAX_STUDENTS: 250, MAX_COACHES: -1, MAX_CENTRES: 5 },
        features: allAcademyFeatures,
      },
      {
        planId: 24,
        planUuid: 'a-ent',
        planCode: 'ACADEMY_ENTERPRISE',
        name: 'Enterprise Plan',
        description: 'Single sport academy with unlimited students, unlimited centres, and full access to all modules.',
        displayOrder: 4,
        versionId: 1,
        versionNumber: 1,
        monthlyPrice: 2499,
        yearlyPrice: 24999,
        maxStudents: -1,
        maxCoaches: -1,
        maxCentres: -1,
        limits: { MAX_SPORTS: 1, MAX_STUDENTS: -1, MAX_COACHES: -1, MAX_CENTRES: -1 },
        features: allAcademyFeatures,
      },
    ];
    return defaultAcademies.map(mapAcademyPlanToGeneric);
  }

  if (category === 'CLUB') return CLUB_PLANS;
  if (category === 'COACH') return COACH_PLANS;
  if (category === 'COMMUNITY') return COMMUNITY_PLANS;
  return [];
}

export function SubscriptionPackages({ hideNavbar = false }: { hideNavbar?: boolean } = {}) {
  const router = useRouter();
  const { isAuthenticated, userUuid } = useAuthStore();
  const { organizations } = useWorkspaceStore();

  const [mySubscriptionRequests, setMySubscriptionRequests] = useState<UserSubscriptionRequest[]>([]);

  const fetchMySubscriptionRequests = React.useCallback(async () => {
    if (!isAuthenticated || !userUuid) {
      setMySubscriptionRequests([]);
      return;
    }
    try {
      const res: any = await SubscriptionService.getMySubscriptionRequests(userUuid);
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      setMySubscriptionRequests(list);
    } catch {
      // Non-blocking: ignore if endpoint unavailable
    }
  }, [isAuthenticated, userUuid]);

  useEffect(() => {
    fetchMySubscriptionRequests();
  }, [fetchMySubscriptionRequests]);

  const pendingRequests = React.useMemo(
    () =>
      mySubscriptionRequests.filter(
        (r) => r.requestStatus === 'PENDING' || r.requestStatus === 'UNDER_REVIEW'
      ),
    [mySubscriptionRequests]
  );

  const recentRejectedRequests = React.useMemo(() => {
    const pendingOrgIds = new Set(pendingRequests.map((r) => r.organizationUuid || String(r.organizationId)));
    const seenOrgs = new Set<string>();
    const rejected: UserSubscriptionRequest[] = [];
    for (const r of mySubscriptionRequests) {
      const key = r.organizationUuid || String(r.organizationId);
      if (pendingOrgIds.has(key) || seenOrgs.has(key)) continue;
      seenOrgs.add(key);
      if (r.requestStatus === 'REJECTED') {
        rejected.push(r);
      }
    }
    return rejected;
  }, [mySubscriptionRequests, pendingRequests]);

  const getPendingRequestForPlan = React.useCallback(
    (plan: GenericPlan): UserSubscriptionRequest | undefined => {
      if (!pendingRequests.length) return undefined;
      const planIdUpper = (plan.id || '').toUpperCase();
      const planNameUpper = (plan.name || '').toUpperCase();
      return pendingRequests.find((req) => {
        const reqCode = (req.planCode || '').toUpperCase();
        const reqName = (req.planName || '').toUpperCase();
        const reqPkg = (req.packageUuid || '').toUpperCase();
        return (
          (reqPkg && reqPkg === planIdUpper) ||
          (reqCode && reqCode === planIdUpper) ||
          (reqName && reqName === planNameUpper)
        );
      });
    },
    [pendingRequests]
  );

  const [activeOrgType, setActiveOrgType] = useState<OrgCategory>('COURT');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('VENUE_PROFESSIONAL');
  const [mobileLayout, setMobileLayout] = useState<'scroll' | 'grid' | 'list'>('scroll');
  const [showComparison, setShowComparison] = useState<boolean>(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [planDetailsModal, setPlanDetailsModal] = useState<GenericPlan | null>(null);

  // Dynamic Plans State from Backend
  const [backendPlans, setBackendPlans] = useState<Record<OrgCategory, GenericPlan[] | null>>({
    COURT: null,
    ORGANIZER: null,
    ACADEMY: null,
    CLUB: null,
    COACH: null,
    COMMUNITY: null,
  });
  const [isLoadingPlans, setIsLoadingPlans] = useState<boolean>(true);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);

  // Synchronize live plans from backend
  const syncLivePlans = React.useCallback(async (force = false) => {
    setIsLoadingPlans(true);
    try {
      const [venueRes, orgRes, academyRes, clubRes, coachRes, communityRes] = await Promise.allSettled([
        SubscriptionService.getVenuePlans(),
        OrganizerSubscriptionService.getPlans(),
        AcademySubscriptionService.getPlans(),
        ClubSubscriptionService.getPlans(),
        CoachSubscriptionService.getPlans(),
        CommunitySubscriptionService.getPlans(),
      ]);

      setBackendPlans((prev) => {
        const next = { ...prev };

        if (venueRes.status === 'fulfilled') {
          const apiData = (venueRes.value as any)?.data || venueRes.value;
          if (Array.isArray(apiData) && apiData.length > 0) {
            next.COURT = apiData.map(mapVenuePlanToGeneric);
          }
        }

        if (orgRes.status === 'fulfilled') {
          const apiData = (orgRes.value as any)?.data || orgRes.value;
          if (Array.isArray(apiData) && apiData.length > 0) {
            next.ORGANIZER = apiData.map(mapOrganizerPlanToGeneric);
          }
        }

        if (academyRes.status === 'fulfilled') {
          const apiData = (academyRes.value as any)?.data || academyRes.value;
          if (Array.isArray(apiData) && apiData.length > 0) {
            next.ACADEMY = apiData.map(mapAcademyPlanToGeneric);
          }
        }

        if (clubRes.status === 'fulfilled') {
          const apiData = (clubRes.value as any)?.data || clubRes.value;
          if (Array.isArray(apiData) && apiData.length > 0) {
            next.CLUB = apiData.map(mapClubPlanToGeneric);
          }
        }

        if (coachRes.status === 'fulfilled') {
          const apiData = (coachRes.value as any)?.data || coachRes.value;
          if (Array.isArray(apiData) && apiData.length > 0) {
            next.COACH = apiData.map(mapCoachPlanToGeneric);
          }
        }

        if (communityRes.status === 'fulfilled') {
          const apiData = (communityRes.value as any)?.data || communityRes.value;
          if (Array.isArray(apiData) && apiData.length > 0) {
            next.COMMUNITY = apiData.map(mapCommunityPlanToGeneric);
          }
        }

        return next;
      });

      setLastSyncTime(new Date());
    } catch (err) {
      console.warn(`[SubscriptionPackages] Live plans sync error:`, err);
    } finally {
      setIsLoadingPlans(false);
    }
  }, []);

  useEffect(() => {
    syncLivePlans();
  }, [syncLivePlans]);

  // Upgrade Modal State
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [selectedPlanForUpgrade, setSelectedPlanForUpgrade] = useState<GenericPlan | null>(null);
  const [selectedOrgId, setSelectedOrgId] = useState<string>('');
  const [submittingUpgrade, setSubmittingUpgrade] = useState(false);
  const [upgradeSuccess, setUpgradeSuccess] = useState(false);
  const [upgradeResultStatus, setUpgradeResultStatus] = useState<'ACTIVE' | 'PENDING_APPROVAL' | null>(null);
  const [upgradeError, setUpgradeError] = useState<string | null>(null);
  const [loadingOrgSubStatus, setLoadingOrgSubStatus] = useState(false);
  const [orgSubStatusMap, setOrgSubStatusMap] = useState<
    Record<
      string,
      {
        activePlanId?: string;
        activePlanCode?: string;
        activePlanName?: string;
        pendingRequests: Array<{ planCode?: string; planName?: string; status?: string }>;
      }
    >
  >({});

  useEffect(() => {
    if (!isUpgradeModalOpen || !selectedOrgId) return;
    let active = true;
    async function loadSelectedOrgSubscription() {
      setLoadingOrgSubStatus(true);
      try {
        const [activeRes, reqRes, entRes] = await Promise.allSettled([
          SubscriptionService.getActiveForOrg(selectedOrgId),
          SubscriptionService.getOrgSubscriptionRequests(selectedOrgId),
          SubscriptionService.getVenueEntitlements(selectedOrgId),
        ]);

        const activeData =
          activeRes.status === 'fulfilled'
            ? activeRes.value?.data || activeRes.value
            : null;
        const entData: any =
          entRes.status === 'fulfilled'
            ? entRes.value?.data || entRes.value
            : null;
        const rawReqs =
          reqRes.status === 'fulfilled'
            ? Array.isArray(reqRes.value?.data)
              ? reqRes.value.data
              : Array.isArray(reqRes.value)
                ? (reqRes.value as any)
                : []
            : [];

        const pendingRequests = rawReqs
          .filter((r: any) => String(r?.status || '').toUpperCase() === 'PENDING_APPROVAL')
          .map((r: any) => ({
            planCode: r?.planCode,
            planName: r?.planName,
            status: r?.status,
          }));

        const pkg = activeData?.subscriptionPackage;
        const activeStatusStr = String(activeData?.status || entData?.subscriptionStatus || '').toUpperCase();
        const isActuallyActive =
          activeStatusStr === 'ACTIVE' ||
          activeStatusStr === 'TRIALING' ||
          (Boolean(pkg || entData?.planCode) && activeStatusStr !== 'CANCELLED' && activeStatusStr !== 'EXPIRED' && activeStatusStr !== 'PENDING_APPROVAL');

        if (active) {
          setOrgSubStatusMap((prev) => ({
            ...prev,
            [selectedOrgId]: {
              activePlanId: isActuallyActive
                ? (pkg?.uuid || activeData?.planUuid || activeData?.packageUuid || activeData?.planId || entData?.planUuid)
                : undefined,
              activePlanCode: isActuallyActive
                ? (entData?.planCode || pkg?.code || activeData?.planCode || activeData?.code)
                : undefined,
              activePlanName: isActuallyActive
                ? (entData?.planName || pkg?.name || activeData?.planName || activeData?.packageName || activeData?.name)
                : undefined,
              pendingRequests,
            },
          }));
        }
      } catch (err) {
        console.warn('Could not load org subscription status:', err);
      } finally {
        if (active) setLoadingOrgSubStatus(false);
      }
    }
    loadSelectedOrgSubscription();
    return () => {
      active = false;
    };
  }, [isUpgradeModalOpen, selectedOrgId]);

  const {
    modules: orgModules,
    fetchModules: fetchOrgModules,
    getModule,
  } = useOrgModulesStore();

  useEffect(() => {
    fetchOrgModules();
  }, [fetchOrgModules]);

  // Notice modal for Early Access / Workspace Provisioning Paused
  const [moduleNoticeModal, setModuleNoticeModal] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    badge: string;
    isComingSoon: boolean;
  }>({
    isOpen: false,
    title: '',
    description: '',
    badge: '',
    isComingSoon: false,
  });

  // Dynamic modules list from admin registry
  const dynamicCategories = React.useMemo(() => {
    if (!orgModules || orgModules.length === 0) {
      return DEFAULT_CATEGORIES;
    }
    const filtered = orgModules
      .filter((m) => m.isEnabled && m.showInPricing && m.status !== 'DISABLED')
      .sort((a, b) => a.displayOrder - b.displayOrder);

    if (filtered.length === 0) {
      return DEFAULT_CATEGORIES;
    }

    return filtered.map((m) => {
      const defaultMatch = DEFAULT_CATEGORIES.find((d) => d.id === m.moduleKey);
      const IconComponent = (m.iconName && ICON_MAP[m.iconName]) || defaultMatch?.icon || Building2;
      return {
        id: m.moduleKey as OrgCategory,
        label: m.categoryLabel || m.displayName,
        icon: IconComponent,
        count: m.badgeText || (m.status === 'COMING_SOON' ? 'SOON' : m.status === 'BETA' ? 'BETA' : defaultMatch?.count || 'Active'),
        status: m.status,
        allowWorkspaceCreation: m.allowWorkspaceCreation,
        maintenanceMessage: m.maintenanceMessage,
        displayName: m.displayName,
        description: m.description,
        targetLaunchDate: m.targetLaunchDate,
      };
    });
  }, [orgModules]);

  // Ensure activeOrgType matches an enabled category
  useEffect(() => {
    if (dynamicCategories.length > 0) {
      const exists = dynamicCategories.some((c) => c.id === activeOrgType);
      if (!exists) {
        setActiveOrgType(dynamicCategories[0].id);
      }
    }
  }, [dynamicCategories, activeOrgType]);

  const activeModuleConfig = getModule(activeOrgType);

  // Filter organizations matching active category
  const matchingOrgs = organizations.filter((o) => {
    if (activeOrgType === 'COURT') return o.type === 'COURT' || (o.type as string) === 'VENUE_MANAGER';
    if (activeOrgType === 'ORGANIZER') return o.type === 'ORGANIZER';
    if (activeOrgType === 'ACADEMY') return o.type === 'ACADEMY';
    if (activeOrgType === 'CLUB') return o.type === 'CLUB';
    if (activeOrgType === 'COACH') return o.type === 'COACH';
    if (activeOrgType === 'COMMUNITY') return o.type === 'COMMUNITY';
    return false;
  });

  // Current Plan Set according to Active Org Type (Live Dynamic with fallback)
  const currentPlans: GenericPlan[] = React.useMemo(() => {
    const live = backendPlans[activeOrgType];
    if (live && live.length > 0) return live;
    return getFallbackPlans(activeOrgType);
  }, [activeOrgType, backendPlans]);

  const isLiveSynced = Boolean(backendPlans[activeOrgType] && backendPlans[activeOrgType]!.length > 0);

  // When changing category, auto-focus its popular or first plan
  useEffect(() => {
    const popular = currentPlans.find((p) => p.isPopular) || currentPlans[0];
    if (popular) {
      setSelectedPlanId(popular.id);
    }
  }, [activeOrgType, currentPlans]);

  const activeFocusedPlan = currentPlans.find((p) => p.id === selectedPlanId) || currentPlans[0];

  const activeFaqs = React.useMemo(() => {
    if (activeOrgType === 'ACADEMY') return ACADEMY_FAQS;
    if (activeOrgType === 'ORGANIZER') return TOURNAMENT_FAQS;
    if (activeOrgType === 'CLUB') return CLUB_FAQS;
    if (activeOrgType === 'COACH') return COACH_FAQS;
    if (activeOrgType === 'COMMUNITY') return COMMUNITY_FAQS;
    return VENUE_FAQS;
  }, [activeOrgType]);

  const handleSelectPlan = (plan: GenericPlan) => {
    if (activeModuleConfig?.status === 'COMING_SOON') {
      setModuleNoticeModal({
        isOpen: true,
        title: `${activeModuleConfig.displayName} Launching Soon`,
        description: activeModuleConfig.maintenanceMessage || 'We are fine-tuning this module with dedicated features for sports professionals. You have been placed on the priority invite list.',
        badge: 'COMING SOON',
        isComingSoon: true,
      });
      return;
    }

    if (activeModuleConfig && (!activeModuleConfig.isEnabled || !activeModuleConfig.allowWorkspaceCreation)) {
      setModuleNoticeModal({
        isOpen: true,
        title: `${activeModuleConfig.displayName} Onboarding Paused`,
        description: activeModuleConfig.maintenanceMessage || 'New workspace creation for this vertical is temporarily paused for routine system upgrades. Existing workspaces are operating normally.',
        badge: 'PAUSED',
        isComingSoon: false,
      });
      return;
    }

    if (plan.id === 'VENUE_ENTERPRISE' || plan.id === 'ACADEMY_ENTERPRISE') {
      window.location.href = 'mailto:enterprise@athlonsports.in?subject=Athlon%20Enterprise%20Inquiry';
      return;
    }

    if (!isAuthenticated) {
      router.push(`/login?redirect=${encodeURIComponent(`/setup-workspace?type=${activeOrgType}&plan=${plan.id}&billing=${billingCycle}`)}`);
      return;
    }

    if (matchingOrgs.length > 0) {
      setSelectedPlanForUpgrade(plan);
      setSelectedOrgId(matchingOrgs[0].id);
      setUpgradeError(null);
      setUpgradeSuccess(false);
      setIsUpgradeModalOpen(true);
    } else {
      router.push(`/setup-workspace?type=${activeOrgType}&plan=${plan.id}&billing=${billingCycle}`);
    }
  };

  const handleConfirmUpgrade = async () => {
    if (!selectedPlanForUpgrade || !selectedOrgId) return;
    setSubmittingUpgrade(true);
    setUpgradeError(null);

    try {
      const res: any = await SubscriptionService.subscribeOrg({
        organizationUuid: selectedOrgId,
        packageUuid: selectedPlanForUpgrade.id,
        billingCycle: billingCycle === 'yearly' ? 'YEARLY' : 'MONTHLY',
        paymentReference: `WEB_SUB_${Date.now()}`,
      });

      const responseStatus = res?.data?.status || res?.status;
      const isPending =
        responseStatus === 'PENDING_APPROVAL' ||
        ((selectedPlanForUpgrade.monthlyPrice > 0 || selectedPlanForUpgrade.yearlyPrice > 0) &&
          responseStatus !== 'ACTIVE');

      setUpgradeResultStatus(isPending ? 'PENDING_APPROVAL' : 'ACTIVE');
      setUpgradeSuccess(true);
      fetchMySubscriptionRequests();

      if (!isPending) {
        setTimeout(() => {
          setIsUpgradeModalOpen(false);
          if (activeOrgType === 'ACADEMY') {
            router.push(`/org/${selectedOrgId}/academy/subscription`);
          } else if (activeOrgType === 'ORGANIZER') {
            router.push(`/org/${selectedOrgId}/organizer/subscription`);
          } else if (activeOrgType === 'CLUB') {
            router.push(`/org/${selectedOrgId}/club/subscription`);
          } else if (activeOrgType === 'COACH') {
            router.push(`/org/${selectedOrgId}/coach/subscription`);
          } else if (activeOrgType === 'COMMUNITY') {
            router.push(`/org/${selectedOrgId}/community/subscription`);
          } else {
            router.push(`/org/${selectedOrgId}/venue/subscription`);
          }
        }, 1500);
      }
    } catch (err: any) {
      setUpgradeError(err?.data?.message || err?.message || 'Failed to submit subscription request');
    } finally {
      setSubmittingUpgrade(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-background text-foreground transition-colors duration-300">
      {/* Background Ambient Glow (Light Theme Only) */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 dark:hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[700px] h-[450px] bg-primary/10 rounded-full blur-[120px]" />
        <div className="absolute top-[35%] -left-40 w-[400px] h-[400px] bg-indigo-500/5 rounded-full blur-[100px]" />
        <div className="absolute top-[60%] -right-40 w-[400px] h-[400px] bg-amber-500/5 rounded-full blur-[100px]" />
      </div>

      {/* ========================================================================= */}
      {/* ── MOBILE VIEW (< md) ─────────────────────────────────────────────────── */}
      {/* ========================================================================= */}
      {/* Clean, Stylish Mobile Plans Experience (block md:hidden)                  */}
      {/* ========================================================================= */}
      <div className="block md:hidden w-full max-w-lg mx-auto px-4 pt-3 pb-36 space-y-4 relative z-10">

        {/* ── Minimal Header & Billing Toggle ─────────────────────────────────── */}
        <section className="rounded-3xl border border-border/80 bg-card/95 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-black tracking-tight text-foreground leading-tight">
                Plans &amp; Pricing
              </h1>
              <p className="text-[11.5px] text-text-muted mt-0.5">
                Pick a workspace type and choose your plan
              </p>
            </div>
            <span className="shrink-0 text-[10px] font-bold px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
              {currentPlans.length} {currentPlans.length === 1 ? 'Plan' : 'Plans'}
            </span>
          </div>

          {activeOrgType !== 'ORGANIZER' && (
            <div className="p-1 bg-surface border border-border/80 rounded-2xl flex items-center">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`flex-1 py-1.5 rounded-xl text-[11.5px] font-bold transition-all ${billingCycle === 'monthly'
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-text-muted hover:text-foreground'
                  }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('yearly')}
                className={`flex-1 py-1.5 rounded-xl text-[11.5px] font-bold flex items-center justify-center gap-1.5 transition-all ${billingCycle === 'yearly'
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-text-muted hover:text-foreground'
                  }`}
              >
                <span>Annual</span>
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded-md font-extrabold uppercase ${billingCycle === 'yearly'
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    }`}
                >
                  Save
                </span>
              </button>
            </div>
          )}
        </section>

        {/* ── Pending / Rejected Approval Banner (Mobile) ─────────────────────── */}
        {(pendingRequests.length > 0 || recentRejectedRequests.length > 0) && (
          <div className="space-y-2">
            {pendingRequests.map((req) => (
              <div
                key={req.requestUuid}
                className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Clock className="w-4 h-4 text-amber-500 shrink-0 animate-pulse" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">
                      {req.planName || req.planCode || 'Selected Plan'}
                    </p>
                    <p className="text-[10.5px] text-amber-600 dark:text-amber-400 font-medium">
                      Waiting for Admin Approval
                      {req.amount != null && Number(req.amount) > 0
                        ? ` · ₹${Number(req.amount).toLocaleString('en-IN')}`
                        : ''}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-500/20 text-[9.5px] font-black uppercase text-amber-600 dark:text-amber-300">
                  Pending
                </span>
              </div>
            ))}

            {recentRejectedRequests.map((req) => (
              <div
                key={req.requestUuid}
                className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    <span className="text-xs font-bold text-foreground truncate">
                      {req.planName || req.planCode || 'Request'} Rejected
                    </span>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-rose-500/20 text-[9.5px] font-bold uppercase text-rose-600 dark:text-rose-400">
                    Rejected
                  </span>
                </div>
                {req.rejectionReason && (
                  <p className="text-[10.5px] text-rose-600 dark:text-rose-300">{req.rejectionReason}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ── Category Selector Pills ─────────────────────────────────────────── */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none -mx-1 px-1">
          {dynamicCategories.map((cat) => {
            const isSelected = activeOrgType === cat.id;
            const IconComp = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveOrgType(cat.id as OrgCategory)}
                className={`shrink-0 px-3.5 py-2 rounded-2xl text-[11.5px] font-bold transition-all border flex items-center gap-1.5 active:scale-95 ${isSelected
                    ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                    : 'bg-card border-border/80 text-foreground/80 hover:border-primary/40'
                  }`}
              >
                <IconComp className="w-3.5 h-3.5 shrink-0" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* ── Plan View Mode Bar (Scroll / Grid / List) ───────────────────────── */}
        {currentPlans.length > 0 && activeModuleConfig?.status !== 'COMING_SOON' && (
          <div className="flex items-center justify-between gap-2 px-0.5">
            <span className="text-xs font-extrabold text-foreground">
              {dynamicCategories.find((c) => c.id === activeOrgType)?.label || 'Plans'}
            </span>

            <div className="inline-flex items-center p-0.5 rounded-xl bg-card border border-border/80 shadow-xs">
              {[
                { id: 'scroll', label: 'Scroll', icon: GalleryHorizontalEnd },
                { id: 'grid', label: 'Grid', icon: LayoutGrid },
                { id: 'list', label: 'List', icon: List },
              ].map((mode) => {
                const Icon = mode.icon;
                const active = mobileLayout === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    aria-label={mode.label}
                    title={mode.label}
                    onClick={() => setMobileLayout(mode.id as 'scroll' | 'grid' | 'list')}
                    className={`p-1.5 rounded-lg flex items-center justify-center transition-all ${active
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-text-muted hover:text-foreground'
                      }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Plans Container (Scrollable / Grid / List) ──────────────────────── */}
        {isLoadingPlans && !backendPlans[activeOrgType] ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2].map((i) => (
              <div key={i} className="rounded-3xl p-4 border border-border bg-card animate-pulse space-y-3">
                <div className="h-4 bg-surface rounded w-2/3" />
                <div className="h-7 bg-surface rounded w-1/2" />
                <div className="h-10 bg-surface rounded-xl w-full" />
              </div>
            ))}
          </div>
        ) : currentPlans.length === 0 || activeModuleConfig?.status === 'COMING_SOON' ? (
          <div className="w-full rounded-3xl p-6 border border-amber-500/30 bg-card text-center space-y-3 shadow-sm">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-xl">
              🚀
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-black text-foreground">
                {activeModuleConfig?.displayName || 'Coming Soon'}
              </h3>
              <p className="text-xs text-text-muted max-w-xs mx-auto">
                {activeModuleConfig?.description || 'Plans for this module are launching soon.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setModuleNoticeModal({
                  isOpen: true,
                  title: `${activeModuleConfig?.displayName || 'Module'} Waitlist`,
                  description: 'You are on the priority list and will be notified once registration opens.',
                  badge: 'WAITLIST REGISTERED',
                  isComingSoon: true,
                })
              }
              className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs active:scale-95 transition-all"
            >
              Notify Me
            </button>
          </div>
        ) : (
          (() => {
            const renderPrice = (plan: GenericPlan) => {
              const price = plan.isSingleEvent
                ? plan.monthlyPrice
                : billingCycle === 'yearly'
                  ? plan.yearlyPrice
                  : plan.monthlyPrice;
              const unit = plan.isSingleEvent
                ? 'One-Time'
                : billingCycle === 'yearly'
                  ? '/yr'
                  : '/mo';
              return { price, unit };
            };

            const getCardPalette = (plan: GenericPlan) => {
              const code = (plan.id || '').toUpperCase();
              if (plan.isPopular || code.includes('PRO')) {
                return {
                  isDarkHero: true,
                  cardBorder: 'border-primary/45 shadow-[0_14px_34px_-10px_var(--athlon-primary-glow,rgba(249,115,22,0.35))]',
                  heroBg: 'bg-gradient-to-br from-zinc-900 via-neutral-900 to-stone-900 text-white',
                  orbClass: 'bg-primary/40',
                  iconBg: 'bg-primary text-primary-foreground shadow-md shadow-primary/30',
                  priceText: 'text-white',
                  unitText: 'text-zinc-200',
                  unitStyle: { color: 'rgba(255, 255, 255, 0.82)' } as React.CSSProperties,
                  titleStyle: { color: '#ffffff' } as React.CSSProperties,
                  badgeClass: 'bg-amber-400/20 text-amber-200 border border-amber-300/35',
                  badgeStyle: { color: '#fde68a', backgroundColor: 'rgba(251, 191, 36, 0.18)', borderColor: 'rgba(253, 230, 138, 0.35)' } as React.CSSProperties,
                  ctaClass: 'bg-primary text-primary-foreground shadow-md shadow-primary/25 hover:opacity-95',
                  Icon: Crown,
                };
              }
              if (code.includes('AUCTION')) {
                return {
                  isDarkHero: true,
                  cardBorder: 'border-amber-500/45 shadow-[0_14px_30px_-10px_rgba(245,158,11,0.3)]',
                  heroBg: 'bg-gradient-to-br from-amber-950 via-stone-900 to-zinc-900 text-white',
                  orbClass: 'bg-amber-400/35',
                  iconBg: 'bg-amber-500 text-black shadow-md shadow-amber-500/30',
                  priceText: 'text-white',
                  unitText: 'text-amber-100',
                  unitStyle: { color: 'rgba(254, 243, 199, 0.85)' } as React.CSSProperties,
                  titleStyle: { color: '#ffffff' } as React.CSSProperties,
                  badgeClass: 'bg-amber-400/20 text-amber-200 border border-amber-300/35',
                  badgeStyle: { color: '#fde68a', backgroundColor: 'rgba(251, 191, 36, 0.18)', borderColor: 'rgba(253, 230, 138, 0.35)' } as React.CSSProperties,
                  ctaClass: 'bg-amber-500 text-black shadow-md shadow-amber-500/25 hover:opacity-95',
                  Icon: Gavel,
                };
              }
              if (code.includes('ENTERPRISE')) {
                return {
                  isDarkHero: true,
                  cardBorder: 'border-violet-500/40 shadow-[0_14px_30px_-10px_rgba(139,92,246,0.28)]',
                  heroBg: 'bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 text-white',
                  orbClass: 'bg-violet-500/35',
                  iconBg: 'bg-violet-600 text-white shadow-md shadow-violet-500/30',
                  priceText: 'text-white',
                  unitText: 'text-indigo-100',
                  unitStyle: { color: 'rgba(224, 231, 255, 0.85)' } as React.CSSProperties,
                  titleStyle: { color: '#ffffff' } as React.CSSProperties,
                  badgeClass: 'bg-violet-400/20 text-violet-200 border border-violet-300/35',
                  badgeStyle: { color: '#ddd6fe', backgroundColor: 'rgba(167, 139, 250, 0.18)', borderColor: 'rgba(221, 214, 254, 0.35)' } as React.CSSProperties,
                  ctaClass: 'bg-violet-600 text-white shadow-md shadow-violet-500/25 hover:opacity-95',
                  Icon: Sparkles,
                };
              }
              if (code.includes('BUSINESS')) {
                return {
                  isDarkHero: false,
                  cardBorder: 'border-emerald-500/35 shadow-[0_12px_28px_-10px_rgba(16,185,129,0.2)]',
                  heroBg: 'bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-transparent text-foreground',
                  orbClass: 'bg-emerald-400/25',
                  iconBg: 'bg-emerald-600 text-white shadow-md shadow-emerald-500/25',
                  priceText: 'text-foreground',
                  unitText: 'text-text-muted',
                  unitStyle: undefined,
                  titleStyle: undefined,
                  badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30',
                  badgeStyle: undefined,
                  ctaClass: 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20 hover:opacity-95',
                  Icon: ShieldCheck,
                };
              }
              if (plan.monthlyPrice === 0) {
                return {
                  isDarkHero: false,
                  cardBorder: 'border-sky-500/30 shadow-[0_10px_24px_-10px_rgba(14,165,233,0.18)]',
                  heroBg: 'bg-gradient-to-br from-sky-500/15 via-cyan-500/8 to-transparent text-foreground',
                  orbClass: 'bg-sky-400/25',
                  iconBg: 'bg-sky-500 text-white shadow-md shadow-sky-500/25',
                  priceText: 'text-foreground',
                  unitText: 'text-text-muted',
                  unitStyle: undefined,
                  titleStyle: undefined,
                  badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30',
                  badgeStyle: undefined,
                  ctaClass: 'bg-foreground text-background shadow-sm',
                  Icon: Star,
                };
              }
              return {
                isDarkHero: false,
                cardBorder: 'border-primary/25 shadow-[0_12px_28px_-10px_var(--athlon-primary-glow,rgba(249,115,22,0.18))]',
                heroBg: 'bg-gradient-to-br from-primary/14 via-primary/5 to-transparent text-foreground',
                orbClass: 'bg-primary/25',
                iconBg: 'bg-primary text-primary-foreground shadow-md shadow-primary/25',
                priceText: 'text-foreground',
                unitText: 'text-text-muted',
                unitStyle: undefined,
                titleStyle: undefined,
                badgeClass: 'bg-primary/15 text-primary border border-primary/30',
                badgeStyle: undefined,
                ctaClass: 'bg-foreground text-background shadow-md',
                Icon: Zap,
              };
            };

            if (mobileLayout === 'grid') {
              return (
                <div className="grid grid-cols-2 gap-3">
                  {currentPlans.map((plan) => {
                    const { price, unit } = renderPrice(plan);
                    const pendingReq = getPendingRequestForPlan(plan);
                    const pal = getCardPalette(plan);
                    const TierIcon = pal.Icon;
                    return (
                      <div
                        key={`grid-${plan.id}`}
                        className={`rounded-[26px] border bg-card flex flex-col justify-between overflow-hidden transition-all ${pal.cardBorder}`}
                      >
                        {/* Stylish Colored Top Banner */}
                        <div className={`relative p-3.5 pb-3 overflow-hidden ${pal.heroBg}`}>
                          <div className={`absolute -top-6 -right-6 w-20 h-20 rounded-full blur-2xl pointer-events-none ${pal.orbClass}`} />
                          <div className="relative z-10 space-y-2.5">
                            <div className="flex items-center justify-between gap-1">
                              <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${pal.iconBg}`}>
                                <TierIcon className="w-3.5 h-3.5" />
                              </div>
                              {plan.isPopular && (
                                <span
                                  style={pal.badgeStyle}
                                  className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider backdrop-blur-sm ${pal.badgeClass}`}
                                >
                                  Popular
                                </span>
                              )}
                            </div>

                            <div>
                              <h3
                                style={pal.titleStyle}
                                className={`text-[13.5px] font-black tracking-tight leading-tight truncate ${pal.priceText}`}
                              >
                                {plan.name}
                              </h3>
                              <div className="flex items-baseline gap-0.5 mt-1">
                                <span
                                  style={pal.titleStyle}
                                  className={`text-xl font-black font-mono tracking-tight ${pal.priceText}`}
                                >
                                  {price === 0 ? 'Free' : `₹${price.toLocaleString('en-IN')}`}
                                </span>
                                {price > 0 && (
                                  <span style={pal.unitStyle} className={`text-[9.5px] font-semibold ${pal.unitText}`}>
                                    {unit}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Clean Lower Body */}
                        <div className="p-3 pt-2.5 flex-1 flex flex-col justify-between gap-2.5 bg-card">
                          <div className="flex flex-wrap gap-1">
                            {plan.quotas.slice(0, 2).map((q, idx) => (
                              <span
                                key={idx}
                                className="text-[9.5px] font-bold px-2 py-0.5 rounded-lg bg-surface border border-border/70 text-foreground/85 truncate max-w-full"
                              >
                                {q.value}
                              </span>
                            ))}
                          </div>

                          <div className="space-y-1.5">
                            <button
                              type="button"
                              onClick={() => setPlanDetailsModal(plan)}
                              className="w-full py-1.5 px-2 rounded-xl bg-surface border border-border/80 text-[10.5px] font-bold text-foreground hover:border-primary/40 flex items-center justify-center gap-1 active:scale-95 transition-all"
                            >
                              <Info className="w-3 h-3 text-primary" />
                              <span>Details</span>
                            </button>

                            {pendingReq ? (
                              <div className="w-full py-2 px-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[10px] font-black text-center">
                                Pending
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSelectPlan(plan)}
                                className={`w-full py-2 px-2 rounded-xl text-[10.5px] font-black flex items-center justify-center gap-1 active:scale-95 transition-all ${pal.ctaClass}`}
                              >
                                <span>{price === 0 ? 'Start Free' : 'Choose'}</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            }

            if (mobileLayout === 'list') {
              return (
                <div className="space-y-3.5">
                  {currentPlans.map((plan) => {
                    const { price, unit } = renderPrice(plan);
                    const pendingReq = getPendingRequestForPlan(plan);
                    const pal = getCardPalette(plan);
                    const TierIcon = pal.Icon;
                    return (
                      <div
                        key={`list-${plan.id}`}
                        className={`rounded-[26px] border bg-card overflow-hidden transition-all ${pal.cardBorder}`}
                      >
                        {/* Stylish Header Strip */}
                        <div className={`relative px-4 py-3.5 overflow-hidden flex items-center justify-between gap-3 ${pal.heroBg}`}>
                          <div className={`absolute -top-8 -right-8 w-28 h-28 rounded-full blur-2xl pointer-events-none ${pal.orbClass}`} />
                          <div className="relative z-10 flex items-center gap-3 min-w-0">
                            <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${pal.iconBg}`}>
                              <TierIcon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h3
                                  style={pal.titleStyle}
                                  className={`text-base font-black tracking-tight truncate ${pal.priceText}`}
                                >
                                  {plan.name}
                                </h3>
                                {plan.isPopular && (
                                  <span
                                    style={pal.badgeStyle}
                                    className={`px-2 py-0.5 rounded-full text-[8.5px] font-black uppercase ${pal.badgeClass}`}
                                  >
                                    Popular
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="relative z-10 text-right shrink-0">
                            <div
                              style={pal.titleStyle}
                              className={`text-xl font-black font-mono leading-none ${pal.priceText}`}
                            >
                              {price === 0 ? '₹0' : `₹${price.toLocaleString('en-IN')}`}
                            </div>
                            <span style={pal.unitStyle} className={`text-[10px] font-semibold block mt-0.5 ${pal.unitText}`}>
                              {price === 0 ? 'Free' : unit}
                            </span>
                          </div>
                        </div>

                        {/* Body & Actions */}
                        <div className="p-3.5 space-y-3 bg-card">
                          <div className="flex items-center divide-x divide-border/70 rounded-2xl bg-surface/80 border border-border/70 py-2">
                            {plan.quotas.slice(0, 2).map((q, idx) => (
                              <div key={idx} className="flex-1 text-center px-2">
                                <div className="text-xs font-black text-foreground truncate">{q.value}</div>
                                <div className="text-[8.5px] font-bold uppercase tracking-wider text-text-muted">
                                  {q.label}
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPlanDetailsModal(plan)}
                              className="px-3.5 py-2.5 rounded-xl bg-surface border border-border/80 text-xs font-bold text-foreground hover:border-primary/40 flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                            >
                              <Info className="w-3.5 h-3.5 text-primary" />
                              <span>Details</span>
                            </button>

                            {pendingReq ? (
                              <div className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-black flex items-center justify-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 animate-pulse" />
                                <span>Pending Approval</span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSelectPlan(plan)}
                                className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition-all ${pal.ctaClass}`}
                              >
                                <span>{price === 0 ? 'Start Free' : `Choose ${plan.name}`}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            }

            // Default: Horizontal Scrollable Premium Membership Cards
            return (
              <div className="space-y-2.5">
                <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory pb-3 -mx-4 px-4 scrollbar-none">
                  {currentPlans.map((plan) => {
                    const { price, unit } = renderPrice(plan);
                    const pendingReq = getPendingRequestForPlan(plan);
                    const pal = getCardPalette(plan);
                    const TierIcon = pal.Icon;
                    return (
                      <div
                        key={`scroll-${plan.id}`}
                        className={`snap-center shrink-0 w-[83%] max-w-[315px] rounded-[28px] border bg-card flex flex-col justify-between overflow-hidden transition-all ${pal.cardBorder}`}
                      >
                        {/* ── Top Luxury Header & Hero Price ── */}
                        <div className={`relative p-5 pb-4.5 overflow-hidden ${pal.heroBg}`}>
                          {/* Decorative ambient glow orb + subtle sheen */}
                          <div className={`absolute -top-10 -right-10 w-32 h-32 rounded-full blur-2xl pointer-events-none ${pal.orbClass}`} />
                          <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.12] to-transparent pointer-events-none" />

                          <div className="relative z-10 space-y-4">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${pal.iconBg}`}>
                                  <TierIcon className="w-4.5 h-4.5" />
                                </div>
                                <h3
                                  style={pal.titleStyle}
                                  className={`text-lg font-black tracking-tight leading-tight truncate ${pal.priceText}`}
                                >
                                  {plan.name}
                                </h3>
                              </div>

                              {plan.isPopular && (
                                <span
                                  style={pal.badgeStyle}
                                  className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider backdrop-blur-md ${pal.badgeClass}`}
                                >
                                  <Crown className="w-2.5 h-2.5" /> Popular
                                </span>
                              )}
                            </div>

                            {/* Oversized Hero Price Row */}
                            <div className="flex items-end justify-between gap-2">
                              <div className="flex items-baseline gap-1">
                                <span
                                  style={pal.titleStyle}
                                  className={`text-3xl font-black font-mono tracking-tight leading-none ${pal.priceText}`}
                                >
                                  {price === 0 ? '₹0' : `₹${price.toLocaleString('en-IN')}`}
                                </span>
                                <span style={pal.unitStyle} className={`text-xs font-bold ${pal.unitText}`}>
                                  {price === 0 ? 'Free' : unit}
                                </span>
                              </div>

                              {plan.isSingleEvent ? (
                                <span
                                  style={
                                    pal.isDarkHero
                                      ? { color: '#6ee7b7', backgroundColor: 'rgba(16, 185, 129, 0.18)', borderColor: 'rgba(110, 231, 183, 0.35)' }
                                      : undefined
                                  }
                                  className={`text-[9.5px] font-extrabold px-2.5 py-1 rounded-full border ${pal.isDarkHero
                                      ? 'text-emerald-300'
                                      : 'bg-emerald-500/12 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                                    }`}
                                >
                                  No Expiry
                                </span>
                              ) : billingCycle === 'yearly' && plan.monthlyPrice > 0 ? (
                                <span
                                  style={
                                    pal.isDarkHero
                                      ? { color: '#6ee7b7', backgroundColor: 'rgba(16, 185, 129, 0.18)', borderColor: 'rgba(110, 231, 183, 0.35)' }
                                      : undefined
                                  }
                                  className={`text-[9.5px] font-extrabold px-2.5 py-1 rounded-full border ${pal.isDarkHero
                                      ? 'text-emerald-300'
                                      : 'bg-emerald-500/12 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                                    }`}
                                >
                                  Save ₹{Math.max(0, plan.monthlyPrice * 12 - plan.yearlyPrice).toLocaleString('en-IN')}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        {/* ── Lower Body: Frosted Metric Bar + Highlights + Actions ── */}
                        <div className="p-4 pt-3.5 flex-1 flex flex-col justify-between gap-4 bg-card">
                          <div className="space-y-3.5">
                            {/* Unified Sleek Metric Bar */}
                            <div className="flex items-center divide-x divide-border/70 rounded-2xl bg-surface/80 border border-border/70 py-2.5">
                              {plan.quotas.slice(0, 2).map((q, idx) => (
                                <div key={idx} className="flex-1 text-center px-2">
                                  <div className="text-xs font-black text-foreground truncate">
                                    {q.value}
                                  </div>
                                  <div className="text-[8.5px] font-bold uppercase tracking-wider text-text-muted mt-0.5 truncate">
                                    {q.label}
                                  </div>
                                </div>
                              ))}
                            </div>

                            {/* 2 Clean Key Highlights */}
                            <div className="space-y-2 px-0.5">
                              {plan.highlightFeatures.slice(0, 2).map((f, idx) => (
                                <div key={idx} className="flex items-center gap-2.5 text-[11.5px] font-medium text-foreground/85">
                                  <span className="w-4.5 h-4.5 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                  </span>
                                  <span className="truncate">{f}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Bottom Tactile Buttons */}
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setPlanDetailsModal(plan)}
                              className="px-3.5 py-2.5 rounded-2xl bg-surface border border-border/80 text-xs font-bold text-foreground hover:border-primary/40 flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                            >
                              <Info className="w-3.5 h-3.5 text-primary" />
                              <span>Details</span>
                            </button>

                            {pendingReq ? (
                              <div className="flex-1 py-2.5 px-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs font-black flex items-center justify-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 animate-pulse" />
                                <span>Pending</span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSelectPlan(plan)}
                                className={`flex-1 py-2.5 px-3.5 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition-all ${pal.ctaClass}`}
                              >
                                <span>{price === 0 ? 'Start Free' : 'Choose Plan'}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {currentPlans.length > 1 && (
                  <p className="text-center text-[10px] font-medium text-text-muted">
                    Swipe to explore plans · Tap <strong>Details</strong> for full features
                  </p>
                )}
              </div>
            );
          })()
        )}

        {/* ── Compact FAQs ────────────────────────────────────────────────────── */}
        {activeFaqs.length > 0 && (
          <div className="space-y-2 pt-2">
            <h2 className="text-xs font-extrabold text-foreground px-1">Quick Questions</h2>
            <div className="space-y-2">
              {activeFaqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={`mob-faq-${idx}`} className="rounded-2xl border border-border/80 bg-card overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full px-3.5 py-3 text-left font-bold text-xs text-foreground flex justify-between items-center gap-2"
                    >
                      <span>{faq.question}</span>
                      {isOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 text-primary shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-text-muted shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-3.5 pb-3 text-[11px] text-text-secondary leading-relaxed border-t border-border/60 pt-2">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* ── DESKTOP VIEW (hidden md:block) ─────────────────────────────────────── */}
      {/* ========================================================================= */}
      <div className="hidden md:block relative z-10 w-full">
        {/* Desktop Top Navbar (Full Width) */}
        {!hideNavbar && (
          <header
            className="sticky top-0 z-50 w-full border-b backdrop-blur-xl bg-background/85 transition-all duration-300"
            style={{ borderColor: 'var(--athlon-border)' }}
          >
            <div className="max-w-7xl mx-auto px-6 lg:px-8 h-20 flex items-center justify-between">
              {/* Brand Logo */}
              <Link href="/" className="flex items-center gap-3 group">
                <div
                  className="w-11 h-11 rounded-2xl flex items-center justify-center text-primary group-hover:scale-105 transition-transform shadow-lg"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    border: '1px solid var(--athlon-border)',
                    boxShadow: '0 0 20px var(--athlon-primary-soft)',
                  }}
                >
                  <Crown className="w-5 h-5 text-primary" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xl font-black tracking-tight text-foreground leading-none">
                    ATHLON
                  </span>
                  <span
                    className="text-[10px] font-mono font-bold tracking-widest uppercase leading-tight mt-0.5"
                    style={{ color: 'var(--athlon-primary)' }}
                  >
                    Sports Platform
                  </span>
                </div>
              </Link>

              {/* Center Navigation Links */}
              <nav className="flex items-center gap-1 bg-surface/40 p-1.5 rounded-2xl border border-foreground/5 backdrop-blur-md">
                <Link
                  href="/"
                  className="px-4 py-2 rounded-xl text-sm font-bold text-foreground/80 hover:text-foreground hover:bg-foreground/5 transition-all flex items-center gap-2"
                >
                  <Home className="w-4 h-4 text-primary" />
                  <span>Home</span>
                </Link>

                <Link
                  href="/venues"
                  className="px-4 py-2 rounded-xl text-sm font-bold text-foreground/80 hover:text-foreground hover:bg-foreground/5 transition-all flex items-center gap-2"
                >
                  <Building2 className="w-4 h-4 text-emerald-400" />
                  <span>Venues &amp; Turfs</span>
                </Link>

                <Link
                  href="/academies"
                  className="px-4 py-2 rounded-xl text-sm font-bold text-foreground/80 hover:text-foreground hover:bg-foreground/5 transition-all flex items-center gap-2"
                >
                  <GraduationCap className="w-4 h-4 text-emerald-400" />
                  <span>Academies</span>
                </Link>

                <Link
                  href="/tournaments"
                  className="px-4 py-2 rounded-xl text-sm font-bold text-foreground/80 hover:text-foreground hover:bg-foreground/5 transition-all flex items-center gap-2"
                >
                  <Trophy className="w-4 h-4 text-primary" />
                  <span>Tournaments</span>
                </Link>

                <Link
                  href="/live-score"
                  className="px-4 py-2 rounded-xl text-sm font-bold text-foreground/80 hover:text-foreground hover:bg-foreground/5 transition-all flex items-center gap-2"
                >
                  <Radio className="w-4 h-4 text-red-500" />
                  <span>Live Arena</span>
                </Link>
              </nav>

              {/* Right Action CTAs */}
              <div className="flex items-center gap-2.5 shrink-0">
                {isAuthenticated ? (
                  <Link
                    href="/home"
                    className="flex items-center gap-1.5 bg-primary text-black text-xs sm:text-sm font-black px-4 py-2 rounded-xl hover:scale-105 active:scale-95 transition-all shadow-md whitespace-nowrap shrink-0"
                    style={{ boxShadow: '0 4px 16px var(--athlon-primary-glow)' }}
                  >
                    <span>Go to App</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    className="flex items-center gap-1.5 bg-primary text-black text-xs sm:text-sm font-black px-4 py-2 rounded-xl hover:scale-105 active:scale-95 transition-all shadow-md whitespace-nowrap shrink-0"
                    style={{ boxShadow: '0 4px 16px var(--athlon-primary-glow)' }}
                  >
                    <span>Get Started</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </Link>
                )}
              </div>
            </div>
          </header>
        )}

        {/* Full-Width Subscription Discovery Hero Banner */}
        <section
          className="relative w-full border-b overflow-hidden"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          {/* Ambient Lighting & Radar Glow */}
          <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
            <div className="absolute top-0 right-1/4 w-[500px] h-[300px] bg-primary/10 rounded-full blur-[110px]" />
            <div className="absolute bottom-0 left-1/4 w-[450px] h-[260px] bg-emerald-500/10 rounded-full blur-[100px]" />
            <div
              className="absolute inset-0 opacity-[0.02]"
              style={{
                backgroundImage: `linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)`,
                backgroundSize: '40px 40px',
              }}
            />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 py-10 lg:py-14 space-y-8">
            <div className="text-center max-w-3xl mx-auto space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest bg-primary/10 border border-primary/25 text-primary">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Enterprise Sports Infrastructure • Transparent Pricing</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-foreground leading-[1.15] uppercase">
                {activeOrgType === 'ORGANIZER' ? (
                  <>
                    Tournament Organizer &{' '}
                    <span className="bg-gradient-to-r from-primary via-emerald-400 to-amber-400 bg-clip-text text-transparent">
                      Live Auction Packs
                    </span>
                  </>
                ) : activeOrgType === 'ACADEMY' ? (
                  <>
                    Academy & Coaching{' '}
                    <span className="bg-gradient-to-r from-primary via-emerald-400 to-amber-400 bg-clip-text text-transparent">
                      Management Plans
                    </span>
                  </>
                ) : activeOrgType === 'CLUB' ? (
                  <>
                    Club & Team{' '}
                    <span className="bg-gradient-to-r from-primary via-emerald-400 to-amber-400 bg-clip-text text-transparent">
                      Squad Operations
                    </span>
                  </>
                ) : activeOrgType === 'COACH' ? (
                  <>
                    Coach & Trainer{' '}
                    <span className="bg-gradient-to-r from-primary via-emerald-400 to-amber-400 bg-clip-text text-transparent">
                      Pro Membership
                    </span>
                  </>
                ) : activeOrgType === 'COMMUNITY' ? (
                  <>
                    Sports Community &{' '}
                    <span className="bg-gradient-to-r from-primary via-emerald-400 to-amber-400 bg-clip-text text-transparent">
                      Society Portal
                    </span>
                  </>
                ) : (
                  <>
                    Venue Management &{' '}
                    <span className="bg-gradient-to-r from-primary via-emerald-400 to-amber-400 bg-clip-text text-transparent">
                      Premium ERP Plans
                    </span>
                  </>
                )}
              </h1>

              <p className="text-sm sm:text-base text-foreground/75 max-w-2xl mx-auto leading-relaxed">
                {activeOrgType === 'ORGANIZER'
                  ? 'Publish single or multi-stage tournaments with credits, activate live player auction consoles, stream OBS score overlays, and manage team championships.'
                  : activeOrgType === 'ACADEMY'
                    ? 'Scale your sports coaching academy, manage student rosters, schedule multi-coach batches, automate monthly fee collections, and track athlete performance across campuses.'
                    : activeOrgType === 'CLUB'
                      ? 'Streamline club rosters, team tryouts, match fees, equipment inventory, and player performance tracking.'
                      : activeOrgType === 'COACH'
                        ? 'Manage your private training clients, workout programs, session bookings, and track progress over time.'
                        : activeOrgType === 'COMMUNITY'
                          ? 'Build an active local sports community, schedule friendly weekend matches, and track leaderboard standings.'
                          : 'Scale your sports arenas, turf facilities, and court complexes with real-time slot grids, dynamic pricing, customer CRM, and prepaid player passes.'}
              </p>

              {/* Monthly vs Annual Billing Switcher */}
              <div className="pt-2">
                <div
                  className="inline-flex items-center justify-center p-1.5 rounded-2xl border shadow-lg"
                  style={{
                    backgroundColor: 'var(--athlon-surface)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <button
                    onClick={() => setBillingCycle('monthly')}
                    className={`px-6 py-2 rounded-xl text-xs sm:text-sm font-black transition-all ${billingCycle === 'monthly'
                        ? 'bg-primary text-black shadow-md scale-[1.02]'
                        : 'text-foreground/70 hover:text-foreground hover:bg-white/5'
                      }`}
                  >
                    Monthly Billing
                  </button>
                  <button
                    onClick={() => setBillingCycle('yearly')}
                    className={`px-6 py-2 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition-all ${billingCycle === 'yearly'
                        ? 'bg-primary text-black shadow-md scale-[1.02]'
                        : 'text-foreground/70 hover:text-foreground hover:bg-white/5'
                      }`}
                  >
                    <span>Annual Billing</span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-md ${billingCycle === 'yearly'
                          ? 'bg-black/20 text-black'
                          : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        }`}
                    >
                      Save ~20%
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* 4 Value Proposition Highlight Cards */}
            {(pendingRequests.length > 0 || recentRejectedRequests.length > 0) && (
              <div className="max-w-4xl mx-auto space-y-3 pt-1">
                {pendingRequests.map((req) => (
                  <div
                    key={req.requestUuid}
                    className="rounded-2xl border border-amber-500/35 bg-amber-500/10 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                        <Clock className="w-5 h-5 animate-pulse" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                            Waiting for Admin Approval
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/30 text-[10px] font-extrabold uppercase text-amber-700 dark:text-amber-300">
                            Pending Verification
                          </span>
                        </div>
                        <h4 className="text-sm font-black text-foreground mt-0.5">
                          {req.planName || req.planCode || 'Selected Plan'}
                          {req.organizationName ? ` — ${req.organizationName}` : ''}
                        </h4>
                        <p className="text-xs text-foreground/65 mt-0.5">
                          {req.billingPeriodMonths === 12 ? 'Annual Plan' : 'Monthly / Event Plan'}
                          {req.amount != null && Number(req.amount) > 0
                            ? ` · ₹${Number(req.amount).toLocaleString('en-IN')}`
                            : ''}
                          {' · '}Sent to Admin for verification. Your plan will activate automatically once approved.
                        </p>
                      </div>
                    </div>
                  </div>
                ))}

                {recentRejectedRequests.map((req) => (
                  <div
                    key={req.requestUuid}
                    className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-5 py-3.5 flex items-start gap-3 shadow-sm"
                  >
                    <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-black text-foreground">
                        {req.planName || req.planCode || 'Subscription Request'} Rejected
                      </h4>
                      {req.rejectionReason && (
                        <p className="text-xs text-rose-600 dark:text-rose-300 mt-0.5">
                          Reason: {req.rejectionReason}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl mx-auto pt-2">
              <div
                className="p-4 rounded-2xl border flex items-center gap-3.5 shadow-xs"
                style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-foreground/50 tracking-wider">Pricing</span>
                  <div className="text-xs font-black text-foreground">Zero Hidden Fees</div>
                </div>
              </div>

              <div
                className="p-4 rounded-2xl border flex items-center gap-3.5 shadow-xs"
                style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-foreground/50 tracking-wider">Modules</span>
                  <div className="text-xs font-black text-foreground">All Modules Included</div>
                </div>
              </div>

              <div
                className="p-4 rounded-2xl border flex items-center gap-3.5 shadow-xs"
                style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400 shrink-0">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-foreground/50 tracking-wider">Activation</span>
                  <div className="text-xs font-black text-foreground">Instant Go-Live</div>
                </div>
              </div>

              <div
                className="p-4 rounded-2xl border flex items-center gap-3.5 shadow-xs"
                style={{ backgroundColor: 'var(--athlon-surface)', borderColor: 'var(--athlon-border)' }}
              >
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/25 flex items-center justify-center text-blue-400 shrink-0">
                  <Headphones className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold uppercase text-foreground/50 tracking-wider">Assistance</span>
                  <div className="text-xs font-black text-foreground">24/7 Dedicated Ops</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content Area */}
        <main className="max-w-7xl mx-auto px-6 lg:px-8 py-10 space-y-12">
          {/* Vertical / Module Selector Dock (Responsive Grid, Never Clipped) */}
          <div
            className="p-2 rounded-2xl border shadow-sm"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className={`grid gap-2 ${dynamicCategories.length <= 4
                ? 'grid-cols-2 md:grid-cols-4'
                : dynamicCategories.length <= 6
                  ? 'grid-cols-2 md:grid-cols-3 xl:grid-cols-6'
                  : 'grid-cols-2 md:grid-cols-4 xl:grid-cols-8'
              }`}>
              {dynamicCategories.map((cat) => {
                const isSelected = activeOrgType === cat.id;
                const IconComponent = cat.icon;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveOrgType(cat.id as OrgCategory)}
                    className={`flex items-center justify-center gap-2 px-3.5 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer border ${isSelected
                        ? 'bg-primary text-black border-primary font-black shadow-md shadow-primary/20 scale-[1.01]'
                        : 'border-transparent text-foreground/75 hover:text-foreground hover:bg-white/5'
                      }`}
                  >
                    <IconComponent
                      className={`w-4 h-4 shrink-0 ${isSelected ? 'text-black' : 'text-primary'
                        }`}
                    />
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Creation Paused Info Banner */}
          {activeModuleConfig && !activeModuleConfig.allowWorkspaceCreation && activeModuleConfig.status !== 'COMING_SOON' && (
            <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex items-center gap-3 text-xs text-amber-200">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="flex-1">
                {activeModuleConfig.maintenanceMessage || 'New workspace creation is temporarily paused for this vertical. Plan details are shown for informational reference.'}
              </span>
            </div>
          )}

          {/* Desktop Cards Grid */}
          {isLoadingPlans && !backendPlans[activeOrgType] ? (
            <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={`skel-d-${i}`}
                  className="rounded-[28px] p-6 border animate-pulse space-y-4"
                  style={{
                    backgroundColor: 'var(--athlon-card)',
                    borderColor: 'var(--athlon-border)',
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-surface" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-4 bg-surface rounded-md w-1/2" />
                      <div className="h-3 bg-surface rounded-md w-1/3" />
                    </div>
                  </div>
                  <div className="h-3 bg-surface rounded-md w-full" />
                  <div className="h-8 bg-surface rounded-xl w-2/5 my-2" />
                  <div className="h-8 bg-surface rounded-xl w-full" />
                  <div className="h-10 bg-surface rounded-xl w-full mt-4" />
                </div>
              ))}
            </div>
          ) : currentPlans.length === 0 || activeModuleConfig?.status === 'COMING_SOON' ? (
            <div className="w-full rounded-[28px] border border-amber-500/30 bg-card p-12 text-center space-y-5 shadow-xl relative overflow-hidden">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-3xl">
                🚀
              </div>
              <div className="space-y-2 max-w-xl mx-auto">
                <span className="inline-block text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  Coming Soon • Early Access
                </span>
                <h3 className="text-2xl font-black text-foreground">
                  {activeModuleConfig?.displayName || 'Module Engine'}
                </h3>
                <p className="text-sm text-text-secondary leading-relaxed">
                  {activeModuleConfig?.description || 'Tailored features and operational toolsets are currently being crafted for this vertical.'}
                </p>
              </div>
              {activeModuleConfig?.maintenanceMessage && (
                <div className="max-w-lg mx-auto p-3.5 rounded-xl bg-surface border border-border text-xs text-text-muted">
                  {activeModuleConfig.maintenanceMessage}
                </div>
              )}
              {activeModuleConfig?.targetLaunchDate && (
                <p className="text-xs font-mono text-primary font-bold">
                  Target Launch: {new Date(activeModuleConfig.targetLaunchDate).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                </p>
              )}
              <div className="pt-2">
                <button
                  onClick={() => {
                    setModuleNoticeModal({
                      isOpen: true,
                      title: `${activeModuleConfig?.displayName || 'Module'} Waitlist`,
                      description: 'Thank you for your interest! You have been prioritized for early access invitations.',
                      badge: 'WAITLIST REGISTERED',
                      isComingSoon: true,
                    });
                  }}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-500/25 active:scale-95 transition-all cursor-pointer"
                >
                  Request Early Beta Invite
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {currentPlans.map((plan) => {
                const id = plan.id.toUpperCase();
                const name = plan.name.toUpperCase();
                const isPopular = plan.isPopular || id.includes('PRO') || name.includes('PRO');
                const isAuction = id.includes('AUCTION') || name.includes('AUCTION');
                const isBusiness = id.includes('BUSINESS') || id.includes('ELITE') || name.includes('BUSINESS') || name.includes('ELITE');
                const isEnterprise = id.includes('ENTERPRISE') || name.includes('ENTERPRISE');
                const isStarter = id.includes('STARTER') || name.includes('STARTER');

                // Determine Tier Personality & Aesthetics
                let IconComponent = Zap;
                let tagText = 'Standard Tier';
                let tagClass = 'bg-surface border border-foreground/10 text-foreground/70';
                let iconBoxClass = 'bg-surface text-foreground/70 border border-foreground/15';
                let cardBorderClass = 'border-border/80 hover:border-foreground/30';
                let glowGradient = 'from-white/[0.04] via-transparent to-transparent';
                let ctaButtonClass = 'bg-surface border border-foreground/15 text-foreground hover:bg-foreground hover:text-background';

                if (isAuction) {
                  IconComponent = Gavel;
                  tagText = 'Special Pass';
                  tagClass = 'bg-amber-500/15 text-amber-500 dark:text-amber-400 border border-amber-500/30';
                  iconBoxClass = 'bg-amber-500/10 text-amber-500 border border-amber-500/25';
                  cardBorderClass = 'border-amber-500/35 hover:border-amber-500/60 shadow-amber-500/5';
                  glowGradient = 'from-amber-500/15 via-transparent to-transparent';
                  ctaButtonClass = 'bg-amber-500 text-black font-black hover:brightness-105 shadow-md shadow-amber-500/20';
                } else if (isPopular) {
                  IconComponent = Crown;
                  tagText = '★ Flagship Tier';
                  tagClass = 'bg-primary text-black font-black shadow-xs';
                  iconBoxClass = 'bg-primary text-black font-black shadow-md shadow-primary/30';
                  cardBorderClass = 'border-primary ring-1 ring-primary/40 shadow-xl shadow-primary/10';
                  glowGradient = 'from-primary/20 via-primary/5 to-transparent';
                  ctaButtonClass = 'bg-primary text-black font-black hover:scale-[1.02] shadow-md shadow-primary/30';
                } else if (isBusiness) {
                  IconComponent = Trophy;
                  tagText = 'High Volume';
                  tagClass = 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30';
                  iconBoxClass = 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/25';
                  cardBorderClass = 'border-emerald-500/35 hover:border-emerald-500/60';
                  glowGradient = 'from-emerald-500/15 via-transparent to-transparent';
                  ctaButtonClass = 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 dark:text-emerald-400 hover:bg-emerald-500 hover:text-black font-black';
                } else if (isEnterprise) {
                  IconComponent = Sparkles;
                  tagText = 'Custom SLA';
                  tagClass = 'bg-purple-500/15 text-purple-500 dark:text-purple-400 border border-purple-500/30';
                  iconBoxClass = 'bg-purple-500/10 text-purple-500 border border-purple-500/25';
                  cardBorderClass = 'border-purple-500/35 hover:border-purple-500/60';
                  glowGradient = 'from-purple-500/15 via-transparent to-transparent';
                  ctaButtonClass = 'bg-purple-500/15 border border-purple-500/30 text-purple-500 dark:text-purple-400 hover:bg-purple-500 hover:text-white font-black';
                } else if (isStarter) {
                  IconComponent = Ticket;
                  tagText = 'Starter';
                  tagClass = 'bg-blue-500/15 text-blue-500 dark:text-blue-400 border border-blue-500/30';
                  iconBoxClass = 'bg-blue-500/10 text-blue-500 border border-blue-500/25';
                  cardBorderClass = 'border-blue-500/35 hover:border-blue-500/60';
                  glowGradient = 'from-blue-500/15 via-transparent to-transparent';
                  ctaButtonClass = 'bg-blue-500/10 border border-blue-500/25 text-blue-500 dark:text-blue-400 hover:bg-blue-500 hover:text-white font-black';
                }

                const price = plan.isSingleEvent
                  ? plan.monthlyPrice
                  : billingCycle === 'yearly'
                    ? plan.yearlyPrice
                    : plan.monthlyPrice;

                return (
                  <div
                    key={plan.id}
                    className={`w-full relative rounded-[28px] p-5 lg:p-6 flex flex-col justify-between transition-all duration-300 border overflow-hidden bg-card hover:shadow-xl hover:-translate-y-1 ${cardBorderClass}`}
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                    }}
                  >
                    {/* Top Ambient Specular Aura */}
                    <div
                      className={`absolute top-0 inset-x-0 h-32 bg-gradient-to-b ${glowGradient} pointer-events-none rounded-t-[28px]`}
                    />

                    <div className="space-y-4 relative z-10">
                      {/* 1. Header: Icon + Name + Tag */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 shadow-xs ${iconBoxClass}`}>
                            <IconComponent className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-black text-foreground uppercase tracking-tight truncate leading-none">
                              {plan.name}
                            </h3>
                            <span className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${tagClass}`}>
                              {tagText}
                            </span>
                          </div>
                        </div>

                        {plan.commissionRate !== undefined && (
                          <span className="text-[10px] font-black text-primary bg-primary/10 border border-primary/25 px-2 py-0.5 rounded-full shrink-0">
                            {plan.commissionRate}% comm
                          </span>
                        )}
                      </div>

                      {/* Description */}
                      <p className="text-xs text-foreground/60 leading-relaxed min-h-[32px] line-clamp-2">
                        {plan.description}
                      </p>

                      {/* 2. Price Section */}
                      <div
                        className="py-3 border-y space-y-0.5"
                        style={{ borderColor: 'var(--athlon-border)' }}
                      >
                        {plan.id === 'VENUE_ENTERPRISE' || plan.id === 'ACADEMY_ENTERPRISE' ? (
                          <div>
                            <div className="text-2xl lg:text-3xl font-black text-primary font-mono tracking-tight">Custom</div>
                            <div className="text-[10px] text-foreground/50 font-medium mt-0.5">Tailored enterprise contract</div>
                          </div>
                        ) : plan.monthlyPrice === 0 ? (
                          <div>
                            <div className="text-2xl lg:text-3xl font-black text-foreground font-mono tracking-tight">₹0</div>
                            <div className="text-[10px] text-foreground/50 font-medium mt-0.5">Free forever trial tier</div>
                          </div>
                        ) : (
                          <div>
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                              <span className="text-2xl lg:text-3xl font-black text-foreground font-mono tracking-tight">
                                ₹{price.toLocaleString('en-IN')}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-surface border border-foreground/10 text-foreground/60">
                                {plan.isSingleEvent
                                  ? '/ event'
                                  : billingCycle === 'yearly'
                                    ? '/ year'
                                    : '/ month'}
                              </span>
                            </div>
                            {billingCycle === 'yearly' && !plan.isSingleEvent && (
                              <div className="text-[10px] text-emerald-500 font-extrabold mt-1 flex items-center gap-1">
                                <Sparkles className="w-3 h-3 shrink-0" />
                                <span>Save ₹{((plan.monthlyPrice * 12) - plan.yearlyPrice).toLocaleString('en-IN')}/yr</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* 3. Quotas Preview Micro-Pills */}
                      {plan.quotas && plan.quotas.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {plan.quotas.slice(0, 3).map((q, idx) => (
                            <div
                              key={idx}
                              className="px-2.5 py-1 rounded-lg border text-[10px] font-bold bg-surface/60 flex items-center gap-1 text-foreground/80"
                              style={{ borderColor: 'var(--athlon-border)' }}
                            >
                              <span className="text-foreground/40 text-[9px] uppercase">{q.label}:</span>
                              <span className="font-mono font-black text-foreground">{q.value}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* 4. Top Capabilities Preview */}
                      <div className="space-y-1.5 text-xs text-foreground/75 pt-1">
                        {plan.highlightFeatures.slice(0, 2).map((f, idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <div className="w-3.5 h-3.5 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shrink-0">
                              <Check className="w-2 h-2 stroke-[3]" />
                            </div>
                            <span className="truncate text-[11px] font-medium">{f}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* 5. Action Row: Choose CTA + Details Button */}
                    <div className="pt-4 mt-2 border-t flex items-center gap-2 relative z-10" style={{ borderColor: 'var(--athlon-border)' }}>
                      {getPendingRequestForPlan(plan) ? (
                        <div className="flex-1 py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 bg-amber-500/15 border border-amber-500/35 text-amber-600 dark:text-amber-400">
                          <Clock className="w-3.5 h-3.5 animate-pulse shrink-0" />
                          <span>Waiting for Approval</span>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleSelectPlan(plan)}
                          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-95 ${ctaButtonClass}`}
                        >
                          <span>
                            {plan.id === 'VENUE_ENTERPRISE' || plan.id === 'ACADEMY_ENTERPRISE'
                              ? 'Contact Sales'
                              : plan.monthlyPrice === 0
                                ? 'Get Started'
                                : 'Choose Plan'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      )}

                      <button
                        onClick={() => setPlanDetailsModal(plan)}
                        className="px-3.5 py-2.5 rounded-xl text-xs font-bold border hover:border-primary/50 text-foreground/80 hover:text-foreground bg-surface/60 hover:bg-surface transition-all flex items-center gap-1.5 active:scale-95 shrink-0 cursor-pointer"
                        style={{ borderColor: 'var(--athlon-border)' }}
                        title="View Full Plan Details & Capabilities"
                      >
                        <Eye className="w-3.5 h-3.5 text-primary" />
                        <span>Details</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Enterprise Concierge Banner */}
          <div
            className="p-8 rounded-[28px] border flex flex-col md:flex-row items-center justify-between gap-6"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-black uppercase tracking-wider">
                <Crown className="w-3.5 h-3.5" />
                <span>Multi-Facility Franchise &amp; State Associations</span>
              </div>
              <h3 className="text-xl lg:text-2xl font-black text-foreground tracking-tight uppercase">
                Need a Custom Enterprise Contract?
              </h3>
              <p className="text-xs sm:text-sm text-foreground/70 leading-relaxed">
                Tailored SLA guarantees, dedicated account managers, custom ERP data migration, and on-premise hardware integrations for multi-city sports facilities.
              </p>
            </div>

            <a
              href="mailto:enterprise@athlonsports.in?subject=Athlon%20Enterprise%20Inquiry"
              className="px-6 py-3 rounded-2xl bg-primary text-black font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg hover:scale-105 active:scale-95 transition-all whitespace-nowrap shrink-0"
            >
              <span>Talk to Enterprise Sales</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          {/* Feature Comparison Matrix */}
          <div
            className="border rounded-[28px] p-6 lg:p-8 shadow-sm"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-foreground uppercase tracking-tight">
                  Feature &amp; Quota Matrix
                </h2>
                <p className="text-xs sm:text-sm text-foreground/60 mt-1">
                  Comprehensive entitlement breakdown across all operational tiers.
                </p>
              </div>
              <button
                onClick={() => setShowComparison(!showComparison)}
                className="px-4 py-2 border text-xs font-bold text-foreground rounded-xl transition flex items-center gap-2 hover:bg-white/5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--athlon-surface)',
                  borderColor: 'var(--athlon-border)',
                }}
              >
                <span>{showComparison ? 'Collapse Matrix' : 'Expand Full Matrix'}</span>
                {showComparison ? (
                  <ChevronUp className="w-4 h-4 text-primary" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-foreground/50" />
                )}
              </button>
            </div>

            {showComparison && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-foreground">
                  {activeOrgType === 'ORGANIZER' ? (
                    <>
                      <thead
                        className="text-[11px] uppercase tracking-wider text-foreground/60 border-b"
                        style={{
                          backgroundColor: 'var(--athlon-surface)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        <tr>
                          <th className="py-3 px-4">Feature / Entitlement</th>
                          <th className="py-3 px-3 text-center">Free Trial</th>
                          <th className="py-3 px-3 text-center">Starter Pass</th>
                          <th className="py-3 px-3 text-center bg-primary/10 text-primary font-black">Professional</th>
                          <th className="py-3 px-3 text-center">Business</th>
                          <th className="py-3 px-3 text-center">Auction Add-on</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y font-medium" style={{ borderColor: 'var(--athlon-border)' }}>
                        <tr className="bg-surface/50 text-foreground font-bold">
                          <td colSpan={6} className="py-2.5 px-4 text-primary uppercase text-[10px] tracking-wider font-black">
                            Tournament Publication Credits &amp; Validity
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Publication Credits</td>
                          <td className="py-2.5 px-3 text-center font-bold">1 Trial</td>
                          <td className="py-2.5 px-3 text-center font-bold">1 Credit</td>
                          <td className="py-2.5 px-3 text-center font-black text-primary bg-primary/5">5 Credits</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">15 Credits</td>
                          <td className="py-2.5 px-3 text-center text-foreground/40">—</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Live Auction Activations</td>
                          <td className="py-2.5 px-3 text-center text-foreground/40">No</td>
                          <td className="py-2.5 px-3 text-center text-foreground/40">No</td>
                          <td className="py-2.5 px-3 text-center font-black text-amber-500 bg-primary/5">Eligible (₹499)</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">2 Included Free</td>
                          <td className="py-2.5 px-3 text-center font-bold text-amber-500">1 Event Pass</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Max Participants / Event</td>
                          <td className="py-2.5 px-3 text-center">32</td>
                          <td className="py-2.5 px-3 text-center font-bold">128</td>
                          <td className="py-2.5 px-3 text-center font-black text-primary bg-primary/5">512</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">1,500</td>
                          <td className="py-2.5 px-3 text-center font-bold">Pool Limits</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Max Categories</td>
                          <td className="py-2.5 px-3 text-center">2</td>
                          <td className="py-2.5 px-3 text-center font-bold">8</td>
                          <td className="py-2.5 px-3 text-center font-black text-primary bg-primary/5">30</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">75</td>
                          <td className="py-2.5 px-3 text-center font-bold">All Sets</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Courts &amp; Officials Staff</td>
                          <td className="py-2.5 px-3 text-center">2 Courts / 2 Staff</td>
                          <td className="py-2.5 px-3 text-center font-bold">5 Courts / 5 Staff</td>
                          <td className="py-2.5 px-3 text-center font-black text-primary bg-primary/5">20 Courts / 20 Staff</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">60 Courts / 60 Staff</td>
                          <td className="py-2.5 px-3 text-center font-bold">Auction Control</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Team Championship &amp; Bidding</td>
                          <td className="py-2.5 px-3 text-center text-foreground/40">—</td>
                          <td className="py-2.5 px-3 text-center text-foreground/40">—</td>
                          <td className="py-2.5 px-3 text-center font-black text-primary bg-primary/5">Tie Rubber Scoring</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">Full Suite + Squads</td>
                          <td className="py-2.5 px-3 text-center font-bold text-amber-500">Live Auction Console</td>
                        </tr>
                      </tbody>
                    </>
                  ) : activeOrgType === 'ACADEMY' ? (
                    <>
                      <thead
                        className="text-[11px] uppercase tracking-wider text-foreground/60 border-b"
                        style={{
                          backgroundColor: 'var(--athlon-surface)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        <tr>
                          <th className="py-3 px-4">Feature / Entitlement</th>
                          <th className="py-3 px-3 text-center">Grassroots Free</th>
                          <th className="py-3 px-3 text-center">Starter</th>
                          <th className="py-3 px-3 text-center bg-primary/10 text-primary font-black">Professional</th>
                          <th className="py-3 px-3 text-center">Elite</th>
                          <th className="py-3 px-3 text-center">Enterprise</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y font-medium" style={{ borderColor: 'var(--athlon-border)' }}>
                        <tr className="bg-surface/50 text-foreground font-bold">
                          <td colSpan={6} className="py-2.5 px-4 text-primary uppercase text-[10px] tracking-wider font-black">
                            Trainee Capacity &amp; Infrastructure Limits
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Max Enrolled Trainees</td>
                          <td className="py-2.5 px-3 text-center font-bold">15</td>
                          <td className="py-2.5 px-3 text-center font-bold">60</td>
                          <td className="py-2.5 px-3 text-center font-black text-primary bg-primary/5">250</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">750</td>
                          <td className="py-2.5 px-3 text-center font-bold text-primary">Unlimited</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Coach Staff Logins</td>
                          <td className="py-2.5 px-3 text-center">1</td>
                          <td className="py-2.5 px-3 text-center font-bold">3</td>
                          <td className="py-2.5 px-3 text-center font-black text-primary bg-primary/5">10</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">30</td>
                          <td className="py-2.5 px-3 text-center font-bold text-primary">Unlimited</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Campus Centres / Branches</td>
                          <td className="py-2.5 px-3 text-center">1</td>
                          <td className="py-2.5 px-3 text-center font-bold">1</td>
                          <td className="py-2.5 px-3 text-center font-black text-primary bg-primary/5">3</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">10</td>
                          <td className="py-2.5 px-3 text-center font-bold text-primary">Unlimited</td>
                        </tr>
                        <tr className="bg-surface/50 text-foreground font-bold">
                          <td colSpan={6} className="py-2.5 px-4 text-primary uppercase text-[10px] tracking-wider font-black">
                            Operations, Admissions &amp; Fee Management
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Online Admissions &amp; Registration</td>
                          <td className="py-2.5 px-3 text-center text-foreground/40">—</td>
                          <td className="py-2.5 px-3 text-center font-bold text-foreground">Standard Form</td>
                          <td className="py-2.5 px-3 text-center font-black text-primary bg-primary/5">Custom Application</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">Full Portal</td>
                          <td className="py-2.5 px-3 text-center font-bold text-primary">Custom KYC</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Fee Reminders &amp; Auto-Debit</td>
                          <td className="py-2.5 px-3 text-center text-foreground/40">Cash Receipts</td>
                          <td className="py-2.5 px-3 text-center font-bold text-foreground">WhatsApp Reminders</td>
                          <td className="py-2.5 px-3 text-center font-black text-primary bg-primary/5">Auto-Debit Links</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">Central Treasury</td>
                          <td className="py-2.5 px-3 text-center font-bold text-primary">ERP / Tally Sync</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Coach Payroll &amp; Session Logs</td>
                          <td className="py-2.5 px-3 text-center text-foreground/40">—</td>
                          <td className="py-2.5 px-3 text-center text-foreground/40">—</td>
                          <td className="py-2.5 px-3 text-center font-black text-primary bg-primary/5">Payroll &amp; Check-ins</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">Geo-fenced Shifts</td>
                          <td className="py-2.5 px-3 text-center font-bold text-primary">HRMS Integration</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Performance &amp; Video Reviews</td>
                          <td className="py-2.5 px-3 text-center text-foreground/40">—</td>
                          <td className="py-2.5 px-3 text-center font-bold text-foreground">Report Cards</td>
                          <td className="py-2.5 px-3 text-center font-black text-primary bg-primary/5">Video &amp; Benchmarks</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">Full Analytics Suite</td>
                          <td className="py-2.5 px-3 text-center font-bold text-primary">Custom Metrics</td>
                        </tr>
                      </tbody>
                    </>
                  ) : (
                    <>
                      <thead
                        className="text-[11px] uppercase tracking-wider text-foreground/60 border-b"
                        style={{
                          backgroundColor: 'var(--athlon-surface)',
                          borderColor: 'var(--athlon-border)',
                        }}
                      >
                        <tr>
                          <th className="py-3 px-4">Feature / Entitlement</th>
                          <th className="py-3 px-3 text-center">Free</th>
                          <th className="py-3 px-3 text-center">Starter</th>
                          <th className="py-3 px-3 text-center bg-primary/10 text-primary font-black">Professional</th>
                          <th className="py-3 px-3 text-center">Business</th>
                          <th className="py-3 px-3 text-center">Enterprise</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y font-medium" style={{ borderColor: 'var(--athlon-border)' }}>
                        <tr className="bg-surface/50 text-foreground font-bold">
                          <td colSpan={6} className="py-2.5 px-4 text-primary uppercase text-[10px] tracking-wider font-black">
                            Resource Quotas &amp; Marketplace
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Max Facilities / Courts</td>
                          <td className="py-2.5 px-3 text-center">1</td>
                          <td className="py-2.5 px-3 text-center font-bold text-foreground">3</td>
                          <td className="py-2.5 px-3 text-center font-black text-primary bg-primary/5">10</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">25</td>
                          <td className="py-2.5 px-3 text-center font-bold text-primary">Unlimited</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Staff Logins (incl. Owner)</td>
                          <td className="py-2.5 px-3 text-center">1</td>
                          <td className="py-2.5 px-3 text-center">2</td>
                          <td className="py-2.5 px-3 text-center font-black text-primary bg-primary/5">5</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">15</td>
                          <td className="py-2.5 px-3 text-center font-bold text-primary">Custom</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-4">Marketplace Booking Commission</td>
                          <td className="py-2.5 px-3 text-center">8.0%</td>
                          <td className="py-2.5 px-3 text-center">6.0%</td>
                          <td className="py-2.5 px-3 text-center font-black text-primary bg-primary/5">4.5%</td>
                          <td className="py-2.5 px-3 text-center font-bold text-emerald-500">3.5%</td>
                          <td className="py-2.5 px-3 text-center font-bold text-primary">2.0%</td>
                        </tr>
                      </tbody>
                    </>
                  )}
                </table>
              </div>
            )}
          </div>

          {/* Frequently Asked Questions */}
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-black text-foreground uppercase tracking-tight">
                Frequently Asked Questions
              </h2>
              <p className="text-xs text-foreground/60">
                Clear answers regarding limits, commissions, billing, and cancellations.
              </p>
            </div>

            <div className="space-y-3">
              {activeFaqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={idx}
                    className="border rounded-2xl overflow-hidden transition-all shadow-xs"
                    style={{
                      backgroundColor: 'var(--athlon-card)',
                      borderColor: 'var(--athlon-border)',
                    }}
                  >
                    <button
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full p-4 sm:p-5 text-left font-bold text-sm text-foreground flex justify-between items-center gap-3 hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <span>{faq.question}</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-primary shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-foreground/40 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div
                        className="px-4 pb-4 sm:px-5 sm:pb-5 text-xs text-foreground/70 leading-relaxed border-t pt-3"
                        style={{ borderColor: 'var(--athlon-border)' }}
                      >
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </main>

        {/* Desktop Branded Footer */}
        <footer
          className="mt-20 border-t pt-12 pb-10 text-xs"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-8 space-y-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-black">
                  <Crown className="w-4 h-4" />
                </div>
                <span className="font-black text-foreground text-sm tracking-wide">ATHLON SUBSCRIPTION SUITE</span>
              </div>

              <div className="flex items-center gap-8 text-foreground/60 font-medium">
                <Link href="/" className="hover:text-primary transition-colors">Home</Link>
                <Link href="/venues" className="hover:text-primary transition-colors">Venues</Link>
                <Link href="/academies" className="hover:text-primary transition-colors">Academies</Link>
                <Link href="/tournaments" className="hover:text-primary transition-colors">Tournaments</Link>
                <Link href="/live-score" className="hover:text-primary transition-colors">Live Scoring</Link>
                <Link href="/login" className="hover:text-primary transition-colors">Portal Login</Link>
              </div>
            </div>

            <div className="border-t pt-6 flex items-center justify-between text-foreground/40 text-[11px]" style={{ borderColor: 'var(--athlon-border)' }}>
              <p>© 2026 Athlon Sports Platform. All rights reserved.</p>
              <p>Transparent SaaS pricing for modern sports infrastructure.</p>
            </div>
          </div>
        </footer>
      </div>

      {/* Plan Details Modal Dialog */}
      {planDetailsModal && (() => {
        const code = (planDetailsModal.id || '').toUpperCase();
        const isPro = planDetailsModal.isPopular || code.includes('PRO');
        const isAuction = code.includes('AUCTION');
        const isEnterprise = code.includes('ENTERPRISE');
        const isBusiness = code.includes('BUSINESS');
        const isFree = planDetailsModal.monthlyPrice === 0;

        const accentBar = isPro
          ? 'bg-primary'
          : isAuction
            ? 'bg-amber-500'
            : isEnterprise
              ? 'bg-violet-600'
              : isBusiness
                ? 'bg-emerald-600'
                : isFree
                  ? 'bg-sky-500'
                  : 'bg-primary';

        const iconBg = isPro
          ? 'bg-primary text-primary-foreground shadow-primary/30'
          : isAuction
            ? 'bg-amber-500 text-black shadow-amber-500/30'
            : isEnterprise
              ? 'bg-violet-600 text-white shadow-violet-500/30'
              : isBusiness
                ? 'bg-emerald-600 text-white shadow-emerald-500/30'
                : isFree
                  ? 'bg-sky-500 text-white shadow-sky-500/30'
                  : 'bg-primary text-primary-foreground shadow-primary/30';

        const glowOrb = isPro
          ? 'bg-primary'
          : isAuction
            ? 'bg-amber-500'
            : isEnterprise
              ? 'bg-violet-500'
              : isBusiness
                ? 'bg-emerald-500'
                : isFree
                  ? 'bg-sky-500'
                  : 'bg-primary';

        const ctaBg = isAuction
          ? 'bg-amber-500 text-black shadow-amber-500/25'
          : isEnterprise
            ? 'bg-violet-600 text-white shadow-violet-500/25'
            : isBusiness
              ? 'bg-emerald-600 text-white shadow-emerald-500/25'
              : 'bg-primary text-primary-foreground shadow-primary/25';

        const TierIcon = isPro
          ? Crown
          : isAuction
            ? Gavel
            : isEnterprise
              ? Sparkles
              : isBusiness
                ? ShieldCheck
                : isFree
                  ? Star
                  : Zap;

        const modalPrice = planDetailsModal.isSingleEvent
          ? planDetailsModal.monthlyPrice
          : billingCycle === 'yearly'
            ? planDetailsModal.yearlyPrice
            : planDetailsModal.monthlyPrice;

        const modalUnit = planDetailsModal.isSingleEvent
          ? 'One-Time'
          : billingCycle === 'yearly'
            ? '/ year'
            : '/ month';

        const savingsAmount =
          !planDetailsModal.isSingleEvent && billingCycle === 'yearly' && planDetailsModal.monthlyPrice > 0
            ? Math.max(0, planDetailsModal.monthlyPrice * 12 - planDetailsModal.yearlyPrice)
            : 0;

        return (
          <div
            className="fixed inset-0 z-50 bg-black/65 dark:bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
            onClick={() => setPlanDetailsModal(null)}
          >
            <div
              className="w-full sm:max-w-md rounded-[28px] border border-border bg-card text-foreground overflow-hidden max-h-[86vh] flex flex-col shadow-[0_24px_70px_-15px_rgba(0,0,0,0.55)] relative"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Top Tier Accent Bar */}
              <div className={`h-1.5 w-full shrink-0 ${accentBar}`} />

              {/* Header Section (Theme-Native Light & Dark) */}
              <div className="relative px-5 pt-4 pb-4 border-b border-border/70 shrink-0 overflow-hidden">
                <div className={`absolute -top-12 -right-12 w-36 h-36 rounded-full blur-3xl opacity-15 dark:opacity-20 pointer-events-none ${glowOrb}`} />

                {/* Mobile Drag Handle */}
                <div className="w-10 h-1 rounded-full bg-border mx-auto mb-3.5 sm:hidden" />

                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-lg ${iconBg}`}>
                      <TierIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-black tracking-tight text-foreground truncate">
                          {planDetailsModal.name}
                        </h3>
                        {isPro && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-primary/15 text-primary border border-primary/25">
                            Popular
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-medium text-text-muted mt-0.5">
                        {planDetailsModal.isSingleEvent ? 'No month limit · Pay once' : 'Full workspace access'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="Close details"
                    onClick={() => setPlanDetailsModal(null)}
                    className="w-8 h-8 rounded-full border border-border bg-surface hover:bg-surface-hover flex items-center justify-center text-text-muted hover:text-foreground active:scale-95 transition-all shrink-0 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Clean Price Row */}
                <div className="relative z-10 mt-4 rounded-2xl bg-surface/90 dark:bg-white/[0.04] border border-border/70 px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-black font-mono tracking-tight text-foreground">
                      {modalPrice === 0 ? '₹0' : `₹${modalPrice.toLocaleString('en-IN')}`}
                    </span>
                    <span className="text-xs font-bold text-text-muted">
                      {modalPrice === 0 ? 'Free' : modalUnit}
                    </span>
                  </div>

                  {planDetailsModal.isSingleEvent ? (
                    <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                      No Expiry
                    </span>
                  ) : savingsAmount > 0 ? (
                    <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                      Save ₹{savingsAmount.toLocaleString('en-IN')}
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-card border border-border text-text-muted">
                      {modalPrice === 0 ? 'Free Forever' : 'Monthly Billing'}
                    </span>
                  )}
                </div>
              </div>

              {/* Scrollable Content */}
              <div className="px-5 py-4 space-y-4 overflow-y-auto">
                {/* 2-Column Capacity Tiles */}
                {planDetailsModal.quotas && planDetailsModal.quotas.length > 0 && (
                  <div className="grid grid-cols-2 gap-2.5">
                    {planDetailsModal.quotas.map((q, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl bg-surface/75 dark:bg-white/[0.03] border border-border/70 px-3.5 py-3 flex flex-col justify-center"
                      >
                        <span className="text-[9.5px] font-bold uppercase tracking-wider text-text-muted">
                          {q.label}
                        </span>
                        <span className="text-sm font-black text-foreground mt-0.5 truncate">
                          {q.value}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Grouped Clean Feature List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-0.5">
                    <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted">
                      Included in this plan
                    </h4>
                    <span className="text-[10px] font-bold text-text-muted">
                      {planDetailsModal.highlightFeatures.length} items
                    </span>
                  </div>

                  <div className="rounded-2xl bg-surface/60 dark:bg-white/[0.025] border border-border/70 divide-y divide-border/50 overflow-hidden">
                    {planDetailsModal.highlightFeatures.map((f, idx) => (
                      <div key={idx} className="px-3.5 py-2.5 flex items-center gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span className="text-xs font-medium text-foreground/90 leading-snug">{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="px-5 py-3.5 border-t border-border/70 bg-card flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setPlanDetailsModal(null)}
                  className="px-4 py-2.5 rounded-2xl border border-border bg-surface hover:bg-surface-hover text-xs font-bold text-foreground active:scale-95 transition-all cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const p = planDetailsModal;
                    setPlanDetailsModal(null);
                    handleSelectPlan(p);
                  }}
                  className={`flex-1 py-2.5 px-4 rounded-2xl font-black text-xs flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition-all cursor-pointer ${ctaBg}`}
                >
                  <span>
                    {planDetailsModal.monthlyPrice === 0
                      ? 'Start Free'
                      : `Choose ${planDetailsModal.name}`}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Upgrade / Subscription Modal (Responsive for Desktop & Mobile) */}
      {isUpgradeModalOpen && selectedPlanForUpgrade && (() => {
        const cleanPlanTitle = /plan$/i.test(selectedPlanForUpgrade.name.trim())
          ? selectedPlanForUpgrade.name.trim()
          : `${selectedPlanForUpgrade.name.trim()} Plan`;
        const isFreePlan =
          selectedPlanForUpgrade.monthlyPrice === 0 && selectedPlanForUpgrade.yearlyPrice === 0;
        const displayPrice = selectedPlanForUpgrade.isSingleEvent
          ? selectedPlanForUpgrade.monthlyPrice
          : billingCycle === 'yearly'
            ? selectedPlanForUpgrade.yearlyPrice
            : selectedPlanForUpgrade.monthlyPrice;
        const billingTermLabel = selectedPlanForUpgrade.isSingleEvent
          ? 'One-Time / Event'
          : billingCycle === 'yearly'
            ? 'Yearly'
            : 'Monthly';
        const priceSuffix = selectedPlanForUpgrade.isSingleEvent
          ? '/event'
          : billingCycle === 'yearly'
            ? '/yr'
            : '/mo';

        const orgTypeLabel =
          activeOrgType === 'COURT'
            ? 'Venue'
            : activeOrgType === 'ACADEMY'
              ? 'Academy'
              : activeOrgType === 'CLUB'
                ? 'Club'
                : activeOrgType === 'COACH'
                  ? 'Coach'
                  : activeOrgType === 'COMMUNITY'
                    ? 'Community'
                    : 'Tournament';

        const selectedOrgObj = matchingOrgs.find((o) => o.id === selectedOrgId) || matchingOrgs[0];
        const selectedOrgSub = selectedOrgId ? orgSubStatusMap[selectedOrgId] : undefined;

        const normalizePlanKey = (v?: string | null) =>
          String(v || '')
            .trim()
            .toLowerCase()
            .replace(/^(venue|academy|club|coach|community|tournament)[_\s-]+/i, '')
            .replace(/[\s_-]+plan$/i, '')
            .replace(/[^a-z0-9]/g, '');

        const targetIdKey = normalizePlanKey(selectedPlanForUpgrade.id);
        const targetNameKey = normalizePlanKey(selectedPlanForUpgrade.name);

        const matchesTargetPlan = (idOrCode?: string | null, name?: string | null) => {
          const codeKey = normalizePlanKey(idOrCode);
          const nameKey = normalizePlanKey(name);
          return Boolean(
            (codeKey && (codeKey === targetIdKey || codeKey === targetNameKey)) ||
            (nameKey && (nameKey === targetNameKey || nameKey === targetIdKey))
          );
        };

        const hasActiveSamePlan = Boolean(
          selectedOrgSub &&
          (matchesTargetPlan(selectedOrgSub.activePlanId, selectedOrgSub.activePlanName) ||
            matchesTargetPlan(selectedOrgSub.activePlanCode, selectedOrgSub.activePlanName))
        );
        const hasPendingSamePlan = Boolean(
          !hasActiveSamePlan &&
          selectedOrgSub?.pendingRequests?.some((r) => matchesTargetPlan(r.planCode, r.planName))
        );
        const isAlreadyOnSelectedPlan = hasActiveSamePlan || hasPendingSamePlan;

        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 dark:bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
            onClick={() => setIsUpgradeModalOpen(false)}
          >
            <div
              className="bg-card border border-border rounded-3xl w-full max-w-[390px] max-h-[90vh] overflow-y-auto shadow-2xl relative text-foreground animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-3 px-5 pt-5 pb-4 border-b border-border/70">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                    <Crown className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                        {isAlreadyOnSelectedPlan ? 'Active Subscription' : 'Plan Upgrade'}
                      </span>
                      <span className="text-text-muted text-[10px]">·</span>
                      <span className="text-[10px] font-bold text-text-muted">
                        {isFreePlan ? 'Free' : `₹${displayPrice.toLocaleString('en-IN')}${priceSuffix}`}
                      </span>
                    </div>
                    <h3 className="text-base font-black text-foreground tracking-tight truncate">
                      {cleanPlanTitle}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsUpgradeModalOpen(false)}
                  aria-label="Close upgrade modal"
                  className="w-8 h-8 rounded-full bg-surface hover:bg-surface-hover border border-border flex items-center justify-center text-text-muted hover:text-foreground transition shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {upgradeError && (
                  <div className="flex items-start gap-2.5 p-3 bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 text-xs font-medium rounded-2xl">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{upgradeError}</span>
                  </div>
                )}

                {upgradeSuccess ? (
                  <div className="py-4 text-center space-y-3">
                    {upgradeResultStatus === 'PENDING_APPROVAL' ? (
                      <>
                        <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-500 mx-auto flex items-center justify-center">
                          <Clock className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="text-base font-black text-foreground tracking-tight">
                            Approval Request Sent
                          </h4>
                          <p className="text-xs text-text-muted max-w-xs mx-auto leading-relaxed">
                            Your request for <span className="font-bold text-foreground">{cleanPlanTitle}</span> has been sent to Admin for verification.
                          </p>
                        </div>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                          <span>Waiting for Admin Approval</span>
                        </div>
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => setIsUpgradeModalOpen(false)}
                            className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition cursor-pointer"
                          >
                            Done
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 mx-auto flex items-center justify-center">
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <h4 className="text-base font-black text-foreground">Plan Activated!</h4>
                        <p className="text-xs text-text-muted">Redirecting to your workspace dashboard...</p>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Workspace Selector */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[10.5px] font-bold uppercase tracking-wider text-text-muted">
                          Select Workspace
                        </label>
                        {!isAlreadyOnSelectedPlan && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsUpgradeModalOpen(false);
                              router.push(`/setup-workspace?type=${activeOrgType}&plan=${selectedPlanForUpgrade.id}&billing=${billingCycle}`);
                            }}
                            className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            + New {orgTypeLabel}
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <select
                          value={selectedOrgId}
                          onChange={(e) => setSelectedOrgId(e.target.value)}
                          className="w-full pl-10 pr-9 py-2.5 bg-surface border border-border rounded-xl text-foreground text-sm font-semibold focus:outline-none focus:border-primary appearance-none cursor-pointer transition"
                        >
                          {matchingOrgs.map((org) => (
                            <option key={org.id} value={org.id} className="bg-card text-foreground">
                              {org.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    {/* Order Summary OR Already Subscribed Notice */}
                    {loadingOrgSubStatus ? (
                      <div className="rounded-2xl bg-surface/80 border border-border p-5 flex items-center justify-center gap-2 text-xs text-text-muted">
                        <Clock className="w-4 h-4 animate-spin text-primary" />
                        <span>Checking workspace plan...</span>
                      </div>
                    ) : isAlreadyOnSelectedPlan ? (
                      <div className="space-y-4">
                        <div className="rounded-2xl bg-surface/80 border border-border p-4 text-center space-y-2.5">
                          <div
                            className={`w-11 h-11 rounded-2xl mx-auto flex items-center justify-center border ${
                              hasActiveSamePlan
                                ? 'bg-emerald-500/12 border-emerald-500/25 text-emerald-600 dark:text-emerald-400'
                                : 'bg-amber-500/12 border-amber-500/25 text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {hasActiveSamePlan ? (
                              <CheckCircle2 className="w-5 h-5" />
                            ) : (
                              <Clock className="w-5 h-5" />
                            )}
                          </div>

                          <div className="space-y-1">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                hasActiveSamePlan
                                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
                                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'
                              }`}
                            >
                              {hasActiveSamePlan ? 'Plan Already Active' : 'Approval Pending'}
                            </span>
                            <p className="text-xs text-foreground font-bold pt-0.5">
                              {selectedOrgObj?.name || 'This workspace'} is already on {cleanPlanTitle}
                            </p>
                            <p className="text-[11px] text-text-muted leading-relaxed">
                              Create a new {orgTypeLabel.toLowerCase()} workspace to activate this plan separately.
                            </p>
                          </div>
                        </div>

                        {/* Stacked Full-Width Actions for Centered Dialog */}
                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={() => {
                              setIsUpgradeModalOpen(false);
                              router.push(`/setup-workspace?type=${activeOrgType}&plan=${selectedPlanForUpgrade.id}&billing=${billingCycle}`);
                            }}
                            className="w-full py-2.5 px-4 bg-primary hover:opacity-90 text-primary-foreground text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <span>Create New {orgTypeLabel} Workspace</span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsUpgradeModalOpen(false)}
                            className="w-full py-2 px-3 bg-surface hover:bg-surface-hover text-foreground/80 border border-border text-xs font-semibold rounded-xl transition cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* Order Summary Card */}
                        <div className="rounded-2xl bg-surface/80 border border-border p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                                Selected Plan
                              </p>
                              <p className="text-sm font-extrabold text-foreground truncate mt-0.5">
                                {cleanPlanTitle}
                              </p>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/20 text-[11px] font-bold text-primary shrink-0">
                              {billingTermLabel}
                            </span>
                          </div>

                          <div className="border-t border-border/80 pt-3 flex items-baseline justify-between gap-2">
                            <span className="text-xs font-semibold text-text-muted">Total Payable</span>
                            <div className="flex items-baseline gap-1">
                              <span className="text-xl font-black text-foreground font-mono">
                                {isFreePlan ? 'Free' : `₹${displayPrice.toLocaleString('en-IN')}`}
                              </span>
                              {!isFreePlan && (
                                <span className="text-[11px] font-semibold text-text-muted">
                                  {priceSuffix}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {!isFreePlan && (
                          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-surface border border-border/70 text-[11px] text-text-muted">
                            <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                            <span>Access unlocks once Admin approves your plan request.</span>
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div className="grid grid-cols-3 gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => setIsUpgradeModalOpen(false)}
                            className="col-span-1 py-2.5 px-3 bg-surface hover:bg-surface-hover text-foreground border border-border text-xs font-bold rounded-xl transition cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={submittingUpgrade}
                            onClick={handleConfirmUpgrade}
                            className="col-span-2 py-2.5 px-4 bg-primary hover:opacity-90 disabled:opacity-50 text-primary-foreground text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <span>
                              {submittingUpgrade
                                ? 'Submitting...'
                                : isFreePlan
                                  ? 'Activate Free Plan'
                                  : 'Submit for Approval'}
                            </span>
                            {!submittingUpgrade && <ArrowRight className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
      {/* Dynamic Module Notice / Early Access Modal */}
      {moduleNoticeModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="w-full max-w-md rounded-[28px] border p-6 sm:p-8 space-y-5 shadow-2xl relative"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <span className={`text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full ${moduleNoticeModal.isComingSoon ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                }`}>
                {moduleNoticeModal.badge}
              </span>
              <button
                onClick={() => setModuleNoticeModal((prev) => ({ ...prev, isOpen: false }))}
                className="w-7 h-7 rounded-full bg-surface border border-border flex items-center justify-center text-text-muted hover:text-foreground hover:bg-surface-hover transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-black text-foreground">
                {moduleNoticeModal.title}
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                {moduleNoticeModal.description}
              </p>
            </div>

            <button
              onClick={() => setModuleNoticeModal((prev) => ({ ...prev, isOpen: false }))}
              className="w-full py-3 rounded-xl bg-primary text-black font-black text-xs uppercase tracking-wider shadow-md hover:bg-primary-hover active:scale-95 transition-all cursor-pointer"
            >
              Understood
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
