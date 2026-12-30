'use client';

import React, { useState, useEffect, Suspense, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useWorkspaceStore, WorkspaceType, Organization } from '@/lib/store/useWorkspaceStore';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { useOrgModulesStore } from '@/lib/store/useOrgModulesStore';
import { OrganizationService } from '@/lib/api/organization';
import {
  Trophy,
  Users,
  Building2,
  MapPin,
  Check,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
  CreditCard,
  ShieldCheck,
  Lock,
  Zap,
  Calendar,
  GraduationCap,
  Info,
  Layers,
  ArrowRight,
  Clock,
  UserCheck,
  BadgeCheck,
  Flame,
  Globe,
  Ticket,
  Crown,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Shield
} from 'lucide-react';
import Link from 'next/link';

type BillingCycle = 'monthly' | 'yearly';

interface WorkspaceModule {
  id: string;
  type: WorkspaceType;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  isSingleEvent?: boolean;
  isTeamChampionship?: boolean;
  icon: any;
  colorScheme: {
    accent: string;
    text: string;
    bg: string;
    border: string;
    badgeBg: string;
    badgeText: string;
  };
  quotas: { label: string; value: string }[];
  features: string[];
  pricingOptions: {
    label: string;
    value: BillingCycle;
    price: number;
    formattedPrice: string;
    description: string;
    savingsBadge?: string;
  }[];
}

function buildModuleFromPlanOrType(planCode?: string | null, type?: WorkspaceType | null): WorkspaceModule {
  const pCode = (planCode || '').toUpperCase();
  const orgType = type || (pCode.startsWith('VENUE_') ? 'COURT' : (pCode.startsWith('TOUR_') || pCode.startsWith('TOURNAMENT_')) ? 'ORGANIZER' : pCode.startsWith('ACADEMY_') ? 'ACADEMY' : pCode.startsWith('CLUB_') ? 'CLUB' : pCode.startsWith('COACH_') ? 'COACH' : pCode.startsWith('COMMUNITY_') ? 'COMMUNITY' : 'COURT');

  if (pCode === 'VENUE_STARTER') {
    return {
      id: 'plan-venue-starter',
      type: 'COURT',
      title: 'Starter Venue License',
      subtitle: 'Dynamic Pricing & Recurring Series',
      description: 'Up to 3 facilities with peak/off-peak pricing and recurring academy bookings.',
      badge: 'SMALL CLUBS',
      icon: MapPin,
      colorScheme: {
        accent: 'from-cyan-500 to-blue-600',
        text: 'text-cyan-400',
        bg: 'bg-cyan-500/10',
        border: 'border-cyan-500/30',
        badgeBg: 'bg-cyan-500/15',
        badgeText: 'text-cyan-300 font-bold',
      },
      quotas: [
        { label: 'Courts', value: '3 Units' },
        { label: 'Staff', value: '2 Logins' },
        { label: 'Commission', value: '6.0%' },
      ],
      features: [
        'Up to 3 Bookable Facilities',
        '2 Staff Logins (incl. Owner)',
        'Dynamic Peak & Weekend Tariffs',
        'Recurring Academy Series Reservations',
        'Automated Digital Invoices & Receipts',
        '6.0% Marketplace Commission Rate',
      ],
      pricingOptions: [
        { label: 'Monthly License Plan', value: 'monthly', price: 499, formattedPrice: '₹499', description: 'Billed monthly with flexible cancellation' },
        { label: 'Annual License Plan', value: 'yearly', price: 4999, formattedPrice: '₹4,999', description: 'Billed annually (~20% savings)', savingsBadge: 'Save ₹989' },
      ],
    };
  }

  if (pCode === 'VENUE_PROFESSIONAL') {
    return {
      id: 'plan-venue-professional',
      type: 'COURT',
      title: 'Professional Venue License',
      subtitle: 'Complete ERP, CRM & Prepaid Wallets',
      description: 'Customer loyalty tracking, prepaid play passes, POS billing & 10 facilities.',
      badge: 'MOST POPULAR',
      icon: MapPin,
      colorScheme: {
        accent: 'from-indigo-500 to-emerald-400',
        text: 'text-indigo-400',
        bg: 'bg-indigo-500/10',
        border: 'border-indigo-500/40',
        badgeBg: 'bg-gradient-to-r from-indigo-500 to-emerald-400',
        badgeText: 'text-black font-black',
      },
      quotas: [
        { label: 'Courts', value: '10 Units' },
        { label: 'Staff', value: '5 Logins' },
        { label: 'Commission', value: '4.5%' },
      ],
      features: [
        'Up to 10 Bookable Facilities',
        '5 Staff Logins (Owner + Managers + Reception)',
        'Customer CRM & VIP Spend Tracking',
        'Prepaid Play Passes & Membership Wallets',
        'POS Counter Sales & Equipment Rentals',
        'Expense Tracking & Audit Statements',
        'Reduced 4.5% Marketplace Commission',
      ],
      pricingOptions: [
        { label: 'Monthly License Plan', value: 'monthly', price: 999, formattedPrice: '₹999', description: 'Billed monthly with flexible cancellation' },
        { label: 'Annual License Plan', value: 'yearly', price: 9999, formattedPrice: '₹9,999', description: 'Billed annually (~20% savings)', savingsBadge: 'Save ₹1,989' },
      ],
    };
  }

  if (pCode === 'VENUE_BUSINESS') {
    return {
      id: 'plan-venue-business',
      type: 'COURT',
      title: 'Business Venue License',
      subtitle: 'Multi-Branch Operations & 25 Facilities',
      description: 'Up to 3 branches, 25 facilities, staff shift rosters & 3.5% commission.',
      badge: 'MULTI-BRANCH',
      icon: MapPin,
      colorScheme: {
        accent: 'from-emerald-500 to-teal-500',
        text: 'text-emerald-400',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/40',
        badgeBg: 'bg-emerald-500/20',
        badgeText: 'text-emerald-300 font-bold',
      },
      quotas: [
        { label: 'Courts', value: '25 Units' },
        { label: 'Staff', value: '15 Logins' },
        { label: 'Commission', value: '3.5%' },
      ],
      features: [
        'Multi-Branch Unified Switcher',
        'Up to 25 Bookable Facilities Across 3 Venues',
        '15 Staff Logins with Shift Rosters & Payroll',
        'Priority Marketplace Search Discovery',
        'Full Customer CRM & Prepaid Wallets',
        'Reduced 3.5% Marketplace Commission',
      ],
      pricingOptions: [
        { label: 'Monthly License Plan', value: 'monthly', price: 2499, formattedPrice: '₹2,499', description: 'Billed monthly' },
        { label: 'Annual License Plan', value: 'yearly', price: 24999, formattedPrice: '₹24,999', description: 'Billed annually (~20% savings)', savingsBadge: 'Save ₹4,989' },
      ],
    };
  }

  if (pCode === 'VENUE_ENTERPRISE') {
    return {
      id: 'plan-venue-enterprise',
      type: 'COURT',
      title: 'Enterprise Venue License',
      subtitle: 'Franchise Chains & Sports Stadiums',
      description: 'Unlimited facilities, custom integrations, lowest 2.0% commission & dedicated SLA.',
      badge: 'STADIUM SLA',
      icon: MapPin,
      colorScheme: {
        accent: 'from-purple-500 to-pink-500',
        text: 'text-purple-400',
        bg: 'bg-purple-500/10',
        border: 'border-purple-500/40',
        badgeBg: 'bg-purple-500/20',
        badgeText: 'text-purple-300 font-bold',
      },
      quotas: [
        { label: 'Courts', value: 'Unlimited' },
        { label: 'Staff', value: 'Custom' },
        { label: 'Commission', value: '2.0%' },
      ],
      features: [
        'Unlimited Bookable Facilities & Turfs',
        'Custom Role-Based Staff Matrix',
        'Dedicated Account Manager & Phone SLA',
        'Lowest 2.0% Marketplace Commission',
        'Direct API Webhooks & Financial Sync',
      ],
      pricingOptions: [
        { label: 'Custom Enterprise Contract', value: 'yearly', price: 0, formattedPrice: 'Custom', description: 'Tailored enterprise contract' },
      ],
    };
  }

  if (pCode === 'ACADEMY_STARTER' || (orgType === 'ACADEMY' && (pCode === '' || pCode === 'ACADEMY_FREE'))) {
    return {
      id: 'plan-academy-starter',
      type: 'ACADEMY',
      title: 'Starter Plan',
      subtitle: 'Single Sport · Up to 50 Students & 1 Centre',
      description: 'Single sport academy with up to 50 students, 1 centre, and full access to all modules.',
      badge: '50 STUDENTS · 1 CENTRE',
      icon: GraduationCap,
      colorScheme: {
        accent: 'from-blue-500 to-cyan-500',
        text: 'text-blue-400',
        bg: 'bg-blue-500/10',
        border: 'border-blue-500/30',
        badgeBg: 'bg-blue-500/15',
        badgeText: 'text-blue-300 font-bold',
      },
      quotas: [
        { label: 'Sports', value: 'Single Sport' },
        { label: 'Students', value: 'Max 50' },
        { label: 'Centres', value: '1 Centre' },
      ],
      features: [
        'Single Sport Academy Management',
        'Maximum 50 Active Students',
        '1 Centre / Campus',
        'Full Access to All Academy Modules',
        'Online Admissions, Attendance & Fee Tracking',
      ],
      pricingOptions: [
        { label: 'Monthly Plan', value: 'monthly', price: 499, formattedPrice: '₹499 / Month', description: 'Billed monthly' },
        { label: 'Annual Plan', value: 'yearly', price: 4999, formattedPrice: '₹4,999 / Year', description: 'Billed annually (~17% savings)', savingsBadge: 'Save ₹989' },
      ],
    };
  }

  if (pCode === 'ACADEMY_PRO') {
    return {
      id: 'plan-academy-pro',
      type: 'ACADEMY',
      title: 'Pro Plan',
      subtitle: 'Single Sport · Up to 150 Students & 2 Centres',
      description: 'Single sport academy with up to 150 students, 2 centres, and full access to all modules.',
      badge: 'MOST POPULAR',
      icon: GraduationCap,
      colorScheme: {
        accent: 'from-indigo-500 to-purple-500',
        text: 'text-indigo-400',
        bg: 'bg-indigo-500/10',
        border: 'border-indigo-500/40',
        badgeBg: 'bg-gradient-to-r from-indigo-500 to-purple-500',
        badgeText: 'text-white font-bold',
      },
      quotas: [
        { label: 'Sports', value: 'Single Sport' },
        { label: 'Students', value: 'Max 150' },
        { label: 'Centres', value: '2 Centres' },
      ],
      features: [
        'Single Sport Academy Management',
        'Maximum 150 Active Students',
        '2 Centres / Campuses',
        'Full Access to All Academy Modules',
        'Coach Payroll, Skill Benchmarks & Fee Tracking',
      ],
      pricingOptions: [
        { label: 'Monthly Plan', value: 'monthly', price: 999, formattedPrice: '₹999 / Month', description: 'Billed monthly' },
        { label: 'Annual Plan', value: 'yearly', price: 9999, formattedPrice: '₹9,999 / Year', description: 'Billed annually (~17% savings)', savingsBadge: 'Save ₹1,989' },
      ],
    };
  }

  if (pCode === 'ACADEMY_BUSINESS') {
    return {
      id: 'plan-academy-business',
      type: 'ACADEMY',
      title: 'Business Plan',
      subtitle: 'Single Sport · Up to 250 Students & 5 Centres',
      description: 'Single sport academy with up to 250 students, up to 5 centres, and full access to all modules.',
      badge: '250 STUDENTS · 5 CENTRES',
      icon: GraduationCap,
      colorScheme: {
        accent: 'from-emerald-500 to-teal-500',
        text: 'text-emerald-400',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/40',
        badgeBg: 'bg-emerald-500/20',
        badgeText: 'text-emerald-300 font-bold',
      },
      quotas: [
        { label: 'Sports', value: 'Single Sport' },
        { label: 'Students', value: 'Max 250' },
        { label: 'Centres', value: 'Max 5 Centres' },
      ],
      features: [
        'Single Sport Academy Management',
        'Maximum 250 Active Students',
        'Up to 5 Centres / Campuses',
        'Full Access to All Academy Modules',
        'Centralized Financials, Attendance & Reports',
      ],
      pricingOptions: [
        { label: 'Monthly Plan', value: 'monthly', price: 1499, formattedPrice: '₹1,499 / Month', description: 'Billed monthly' },
        { label: 'Annual Plan', value: 'yearly', price: 14999, formattedPrice: '₹14,999 / Year', description: 'Billed annually (~17% savings)', savingsBadge: 'Save ₹2,989' },
      ],
    };
  }

  if (pCode === 'ACADEMY_ENTERPRISE') {
    return {
      id: 'plan-academy-enterprise',
      type: 'ACADEMY',
      title: 'Enterprise Plan',
      subtitle: 'Single Sport · Unlimited Students & Centres',
      description: 'Single sport academy with unlimited students, unlimited centres, and full access to all modules.',
      badge: 'UNLIMITED',
      icon: GraduationCap,
      colorScheme: {
        accent: 'from-purple-500 to-pink-500',
        text: 'text-purple-400',
        bg: 'bg-purple-500/10',
        border: 'border-purple-500/40',
        badgeBg: 'bg-purple-500/20',
        badgeText: 'text-purple-300 font-bold',
      },
      quotas: [
        { label: 'Sports', value: 'Single Sport' },
        { label: 'Students', value: 'Unlimited' },
        { label: 'Centres', value: 'Unlimited' },
      ],
      features: [
        'Single Sport Academy Management',
        'Unlimited Active Students',
        'Unlimited Centres / Campuses',
        'Full Access to All Academy Modules',
      ],
      pricingOptions: [
        { label: 'Monthly Plan', value: 'monthly', price: 2499, formattedPrice: '₹2,499 / Month', description: 'Billed monthly' },
        { label: 'Annual Plan', value: 'yearly', price: 24999, formattedPrice: '₹24,999 / Year', description: 'Billed annually (~17% savings)', savingsBadge: 'Save ₹4,989' },
      ],
    };
  }

  if (pCode === 'TOURNAMENT_PRO') {
    return {
      id: 'plan-tournament-pro',
      type: 'ORGANIZER',
      title: 'Pro Plan',
      subtitle: 'Single Sport · 1 Tournament or Championship + Auction',
      description: 'Host 1 tournament or team championship with live player auction, full access to all modules, and no month limit.',
      badge: '1 EVENT + AUCTION',
      icon: Trophy,
      isSingleEvent: true,
      colorScheme: {
        accent: 'from-emerald-500 to-teal-500',
        text: 'text-emerald-400',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/40',
        badgeBg: 'bg-gradient-to-r from-indigo-500 to-emerald-400',
        badgeText: 'text-slate-950 font-black',
      },
      quotas: [
        { label: 'Sport', value: 'Single Sport' },
        { label: 'Event', value: '1 + Auction' },
        { label: 'Validity', value: 'No Limit' },
      ],
      features: [
        'Single Sport · 1 Tournament or Team Championship',
        'Live Player Auction & Bidding Console Included',
        'Full Access to All Tournament & Championship Modules',
        'Unlimited Players, Categories, Courts & Officials',
        'No Month Limit / No Expiry',
      ],
      pricingOptions: [
        { label: 'Pro Plan (One-Time)', value: 'monthly', price: 999, formattedPrice: '₹999', description: 'One-time pass — no month limit' },
        { label: 'Pro Plan (One-Time)', value: 'yearly', price: 999, formattedPrice: '₹999', description: 'One-time pass — no month limit' },
      ],
    };
  }

  if (pCode === 'TOURNAMENT_AUCTION' || pCode === 'TOURNAMENT_AUCTION_PASS' || pCode === 'LIVE_AUCTION_PASS' || pCode === 'AUCTION_PASS_PLAN' || pCode.includes('AUCTION')) {
    return {
      id: 'plan-tournament-auction',
      type: 'ORGANIZER',
      title: 'Auction Plan',
      subtitle: 'Single Sport · Standalone Player Auction Module',
      description: 'Dedicated standalone player auction module for any single-sport match — team purses, live bidding console, and squad rosters with no month limit.',
      badge: 'AUCTION ONLY',
      icon: Trophy,
      isSingleEvent: true,
      colorScheme: {
        accent: 'from-amber-500 to-orange-500',
        text: 'text-amber-400',
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/40',
        badgeBg: 'bg-amber-500/20',
        badgeText: 'text-amber-300 font-bold',
      },
      quotas: [
        { label: 'Sport', value: 'Single Sport' },
        { label: 'Module', value: 'Player Auction' },
        { label: 'Validity', value: 'No Limit' },
      ],
      features: [
        'Dedicated Standalone Player Auction Module Only',
        'Single Sport Match Team Purses & Live Bidding Console',
        'Bulk Player Import, Sold / Unsold Tracking & Undo Bid',
        'Squad Rosters & One-Click CSV Export',
        'No Month Limit / No Expiry',
      ],
      pricingOptions: [
        { label: 'Auction Plan (One-Time)', value: 'monthly', price: 499, formattedPrice: '₹499', description: 'One-time pass — no month limit' },
        { label: 'Auction Plan (One-Time)', value: 'yearly', price: 499, formattedPrice: '₹499', description: 'One-time pass — no month limit' },
      ],
    };
  }

  if (pCode === 'TOURNAMENT_STARTER' || orgType === 'ORGANIZER') {
    return {
      id: 'plan-tournament-starter',
      type: 'ORGANIZER',
      title: 'Starter Plan',
      subtitle: 'Single Sport · 1 Complete Tournament · All Modules',
      description: 'Host 1 complete single-sport tournament with full access to all modules and no month limit.',
      badge: '1 TOURNAMENT',
      icon: Trophy,
      isSingleEvent: true,
      colorScheme: {
        accent: 'from-cyan-500 to-blue-500',
        text: 'text-cyan-400',
        bg: 'bg-cyan-500/10',
        border: 'border-cyan-500/30',
        badgeBg: 'bg-cyan-500/15',
        badgeText: 'text-cyan-300 font-bold',
      },
      quotas: [
        { label: 'Sport', value: 'Single Sport' },
        { label: 'Event', value: '1 Tournament' },
        { label: 'Validity', value: 'No Limit' },
      ],
      features: [
        'Single Sport · 1 Complete Tournament Publication',
        'Full Access to All Tournament Modules',
        'Online Registrations, Draws, Live Scoring & Finances',
        'Unlimited Participants, Categories, Courts & Officials',
        'No Month Limit / No Expiry',
      ],
      pricingOptions: [
        { label: 'Starter Plan (One-Time)', value: 'monthly', price: 499, formattedPrice: '₹499', description: 'One-time pass — no month limit' },
        { label: 'Starter Plan (One-Time)', value: 'yearly', price: 499, formattedPrice: '₹499', description: 'One-time pass — no month limit' },
      ],
    };
  }

  if (pCode.startsWith('CLUB') || orgType === 'CLUB') {
    return {
      id: 'plan-club-plan',
      type: 'CLUB',
      title: 'Club Plan',
      subtitle: 'Single Sport · All Club Modules',
      description: 'Single sport club management with full access to all modules — members, attendance, matches, leaderboards, finances & inventory.',
      badge: 'SINGLE SPORT • ALL MODULES',
      icon: Users,
      colorScheme: {
        accent: 'from-emerald-500 to-teal-500',
        text: 'text-emerald-400',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/40',
        badgeBg: 'bg-gradient-to-r from-emerald-500 to-teal-400',
        badgeText: 'text-slate-950 font-black',
      },
      quotas: [
        { label: 'Sports', value: 'Single Sport' },
        { label: 'Members', value: 'Unlimited' },
        { label: 'Modules', value: 'All Included' },
      ],
      features: [
        'Single Sport Club Management',
        'Full Access to All Club Modules',
        'Unlimited Members & Coordinators',
        'Court Batch & Slot Scheduling Calendar',
        'Member RSVP & Live Check-in Attendance',
        'Shared Kitty & Expense Splitter',
        'Member Fee Dues & Payment Tracking',
        'Intra-Club Match Scoring & Leaderboard',
        'Equipment Inventory & Feed Gallery',
      ],
      pricingOptions: [
        { label: 'Monthly Plan', value: 'monthly', price: 299, formattedPrice: '₹299 / Month', description: 'Billed monthly with full access to all club modules' },
        { label: 'Annual Plan', value: 'yearly', price: 2999, formattedPrice: '₹2,999 / Year', description: 'Billed annually (~17% savings)', savingsBadge: 'Save ₹589' },
      ],
    };
  }

  if (pCode === 'COACH_PRO') {
    return {
      id: 'plan-coach-pro',
      type: 'COACH',
      title: 'Pro Plan',
      subtitle: 'Single Sport · Unlimited Students & Rate Cards',
      description: 'Single sport coach plan with unlimited students, unlimited package rate cards, and full access to all modules.',
      badge: 'UNLIMITED STUDENTS',
      icon: UserCheck,
      colorScheme: {
        accent: 'from-orange-500 to-amber-500',
        text: 'text-orange-400',
        bg: 'bg-orange-500/10',
        border: 'border-orange-500/40',
        badgeBg: 'bg-gradient-to-r from-amber-500 to-orange-500',
        badgeText: 'text-slate-950 font-black',
      },
      quotas: [
        { label: 'Sports', value: 'Single Sport' },
        { label: 'Students', value: 'Unlimited' },
        { label: 'Rate Cards', value: 'Unlimited' },
      ],
      features: [
        'Single Sport Coach Workspace',
        'Unlimited Active Students',
        'Unlimited Package Rate Cards',
        'Full Access to All Coach Modules',
        'Calendar, Attendance, Fee Tracking & Drill Cards',
      ],
      pricingOptions: [
        { label: 'Monthly Plan', value: 'monthly', price: 999, formattedPrice: '₹999 / Month', description: 'Billed monthly with full access to all modules' },
        { label: 'Annual Plan', value: 'yearly', price: 9999, formattedPrice: '₹9,999 / Year', description: 'Billed annually (~17% savings)', savingsBadge: 'Save ₹1,989' },
      ],
    };
  }

  if (pCode.startsWith('COACH') || orgType === 'COACH') {
    return {
      id: 'plan-coach-starter',
      type: 'COACH',
      title: 'Starter Plan',
      subtitle: 'Single Sport · Up to 50 Students & 3 Rate Cards',
      description: 'Single sport coach plan with up to 50 students, 3 package rate cards, and full access to all modules.',
      badge: '50 STUDENTS · 3 RATE CARDS',
      icon: UserCheck,
      colorScheme: {
        accent: 'from-amber-500 to-orange-500',
        text: 'text-amber-400',
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/40',
        badgeBg: 'bg-amber-500/15',
        badgeText: 'text-amber-300 font-bold',
      },
      quotas: [
        { label: 'Sports', value: 'Single Sport' },
        { label: 'Students', value: 'Max 50' },
        { label: 'Rate Cards', value: '3 Cards' },
      ],
      features: [
        'Single Sport Coach Workspace',
        'Maximum 50 Active Students',
        '3 Package Rate Cards',
        'Full Access to All Coach Modules',
        'Calendar, Attendance, Fee Tracking & Drill Cards',
      ],
      pricingOptions: [
        { label: 'Monthly Plan', value: 'monthly', price: 299, formattedPrice: '₹299 / Month', description: 'Billed monthly with full access to all modules' },
        { label: 'Annual Plan', value: 'yearly', price: 2999, formattedPrice: '₹2,999 / Year', description: 'Billed annually (~17% savings)', savingsBadge: 'Save ₹589' },
      ],
    };
  }

  if (pCode === 'COMMUNITY_PRO') {
    return {
      id: 'plan-community-pro',
      type: 'COMMUNITY',
      title: 'Pro Plan',
      subtitle: 'Single Sport · Unlimited & 1 Tournament',
      description: 'Single sport community with unlimited members, sessions, matches & feeds, 1 tournament, and full access to all modules.',
      badge: 'ALL MODULES · 1 TOURNAMENT',
      icon: Users,
      colorScheme: {
        accent: 'from-indigo-500 to-purple-500',
        text: 'text-indigo-400',
        bg: 'bg-indigo-500/10',
        border: 'border-indigo-500/40',
        badgeBg: 'bg-gradient-to-r from-indigo-500 to-purple-600',
        badgeText: 'text-white font-black',
      },
      quotas: [
        { label: 'Sessions', value: 'Unlimited' },
        { label: 'Feeds', value: 'Unlimited' },
        { label: 'Tournament', value: '1 Included' },
      ],
      features: [
        'Single Sport Community',
        'Unlimited Members, Sessions, Matches & Feeds',
        '1 Community Tournament Included',
        'Full Access to All Modules',
      ],
      pricingOptions: [
        { label: 'Monthly Plan', value: 'monthly', price: 799, formattedPrice: '₹799 / Month', description: 'Billed monthly with full access to all modules' },
        { label: 'Annual Plan', value: 'yearly', price: 7999, formattedPrice: '₹7,999 / Year', description: 'Billed annually (~17% savings)', savingsBadge: 'Save ₹1,589' },
      ],
    };
  }

  if (pCode === 'COMMUNITY_STARTER') {
    return {
      id: 'plan-community-starter',
      type: 'COMMUNITY',
      title: 'Starter Plan',
      subtitle: 'Single Sport · 20 Sessions & 50 Feeds',
      description: 'Single sport community with unlimited members, up to 20 sessions, unlimited matches, 50 feeds, and all modules except Tournament.',
      badge: 'POPULAR · 50 FEEDS',
      icon: Users,
      colorScheme: {
        accent: 'from-blue-500 to-sky-500',
        text: 'text-blue-400',
        bg: 'bg-blue-500/10',
        border: 'border-blue-500/40',
        badgeBg: 'bg-gradient-to-r from-sky-500 to-blue-600',
        badgeText: 'text-white font-black',
      },
      quotas: [
        { label: 'Sessions', value: 'Max 20' },
        { label: 'Matches', value: 'Unlimited' },
        { label: 'Feeds', value: 'Max 50' },
      ],
      features: [
        'Single Sport Community',
        'Unlimited Members & Matches',
        'Maximum 20 Sessions & 50 Feed Posts',
        'All Modules Except Tournament',
      ],
      pricingOptions: [
        { label: 'Monthly Plan', value: 'monthly', price: 399, formattedPrice: '₹399 / Month', description: 'Billed monthly' },
        { label: 'Annual Plan', value: 'yearly', price: 3999, formattedPrice: '₹3,999 / Year', description: 'Billed annually (~17% savings)', savingsBadge: 'Save ₹789' },
      ],
    };
  }

  if (pCode.startsWith('COMMUNITY') || orgType === 'COMMUNITY') {
    return {
      id: 'plan-community-free',
      type: 'COMMUNITY',
      title: 'Free Plan',
      subtitle: 'Single Sport · Unlimited Members',
      description: 'Single sport community with unlimited members, up to 5 sessions, 20 matches, and all modules except Tournament & Feed.',
      badge: 'FOREVER FREE',
      icon: Users,
      colorScheme: {
        accent: 'from-sky-500 to-blue-500',
        text: 'text-sky-400',
        bg: 'bg-sky-500/10',
        border: 'border-sky-500/40',
        badgeBg: 'bg-sky-500/15',
        badgeText: 'text-sky-300 font-bold',
      },
      quotas: [
        { label: 'Members', value: 'Unlimited' },
        { label: 'Sessions', value: 'Max 5' },
        { label: 'Matches', value: 'Max 20' },
      ],
      features: [
        'Single Sport Community',
        'Unlimited Members & Coordinators',
        'Maximum 5 Sessions & 20 Matches',
        'All Modules Except Tournament & Feed',
      ],
      pricingOptions: [
        { label: 'Forever Free Plan', value: 'monthly', price: 0, formattedPrice: '₹0 / Month', description: 'No expiry date and no credit card required' },
        { label: 'Forever Free Plan (Annual)', value: 'yearly', price: 0, formattedPrice: '₹0 / Year', description: 'No expiry date and no credit card required' },
      ],
    };
  }

  // Default to VENUE_FREE for COURT / general
  return {
    id: 'plan-venue-free',
    type: orgType,
    title: 'Free Venue License',
    subtitle: 'Zero Setup Cost for Individual Courts',
    description: 'Basic public listing, 15-minute live calendar & walk-in recording.',
    badge: 'STARTER VENUE',
    icon: MapPin,
    colorScheme: {
      accent: 'from-slate-700 to-slate-900',
      text: 'text-slate-300',
      bg: 'bg-slate-800/40',
      border: 'border-slate-700',
      badgeBg: 'bg-slate-800',
      badgeText: 'text-slate-200 font-bold',
    },
    quotas: [
      { label: 'Courts', value: '1 Unit' },
      { label: 'Staff', value: '1 Login' },
      { label: 'Commission', value: '8.0%' },
    ],
    features: [
      '1 Bookable Court / Facility',
      '1 Staff Account (Owner Access)',
      '15-Minute Live Visual Calendar',
      '10-Minute Cart Concurrency Hold',
      'Front-Desk Walk-in Booking & Receipts',
      '8.0% Marketplace Booking Commission',
    ],
    pricingOptions: [
      { label: 'Free License', value: 'monthly', price: 0, formattedPrice: '₹0', description: 'Forever free listing on Athlon Marketplace' },
      { label: 'Annual License', value: 'yearly', price: 0, formattedPrice: '₹0', description: 'Forever free listing on Athlon Marketplace' },
    ],
  };
}

function generateSlug(text: string): string {
  const clean = text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'my-workspace';
}

function SetupWorkspaceForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const packageId = searchParams.get('packageId');
  const planParam = searchParams.get('plan') || searchParams.get('planCode');
  const typeParam = (searchParams.get('type') as WorkspaceType) || (planParam?.startsWith('VENUE_') ? 'COURT' : (planParam?.startsWith('TOURNAMENT_') || planParam?.startsWith('TOUR_')) ? 'ORGANIZER' : planParam?.startsWith('ACADEMY_') ? 'ACADEMY' : planParam?.startsWith('CLUB_') ? 'CLUB' : planParam?.startsWith('COACH_') ? 'COACH' : planParam?.startsWith('COMMUNITY_') ? 'COMMUNITY' : null);
  const initialBilling = (searchParams.get('billing') as BillingCycle) || 'monthly';

  const { addOrganization, setActiveWorkspace } = useWorkspaceStore();
  const { userEmail, userId, isAuthenticated } = useAuthStore();

  const [selectedModule, setSelectedModule] = useState<WorkspaceModule | null>(null);
  const [orgName, setOrgName] = useState('');
  const [selectedBilling, setSelectedBilling] = useState<BillingCycle>(initialBilling);
  const [isCreating, setIsCreating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isFeaturesOpen, setIsFeaturesOpen] = useState(false);

  const { fetchModules, getModule } = useOrgModulesStore();

  useEffect(() => {
    fetchModules();
  }, [fetchModules]);

  const moduleConfig = selectedModule ? getModule(selectedModule.type) : undefined;
  const isCreationBlocked = Boolean(
    moduleConfig && (!moduleConfig.isEnabled || !moduleConfig.allowWorkspaceCreation || moduleConfig.status === 'DISABLED' || moduleConfig.status === 'COMING_SOON')
  );

  useEffect(() => {
    if (!packageId && !planParam && !typeParam) {
      router.push('/home/subscription');
      return;
    }

    if (planParam || typeParam) {
      const mod = buildModuleFromPlanOrType(planParam, typeParam);
      setSelectedModule(mod);
      setSelectedBilling(initialBilling === 'yearly' ? 'yearly' : 'monthly');
      setIsLoading(false);
      return;
    }

    const fetchPackage = async () => {
      try {
        setIsLoading(true);
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050'}/api/identity/subscriptions/plans/venue`
        ).catch(() => null);
        const json = response ? await response.json() : null;
        const venuePlans = json?.data || [];
        const found = venuePlans.find((p: any) => p.planUuid === packageId || p.planCode === packageId) || venuePlans[0];
        const pkg = found ? {
          uuid: found.planUuid,
          name: found.name,
          description: found.description,
          price: found.monthlyPrice,
          features: JSON.stringify(Object.keys(found.features || {}).filter((k: string) => found.features[k])),
        } : null;

        if (pkg) {
          const nameLower = (pkg.name || '').toLowerCase();

          let type: WorkspaceType = 'PERSONAL';
          let icon = Trophy;
          let subtitle = 'Professional Sports Organization';
          let badge = 'ORGANIZATION';
          let isSingleEvent = false;
          let isTeamChampionship = false;
          let colorScheme = {
            accent: 'from-emerald-500 to-teal-600',
            text: 'text-primary',
            bg: 'bg-primary/10',
            border: 'border-primary/30',
            badgeBg: 'bg-primary/15',
            badgeText: 'text-primary font-bold',
          };
          let defaultFeatures = ['Instant Activation', 'Multi-Sport Engine', 'Real-time Cloud Sync'];
          let quotas = [
            { label: 'Cloud Sync', value: 'Live' },
            { label: 'Support', value: '24/7' },
            { label: 'License', value: 'Active' },
          ];

          if (nameLower.includes('auction') || nameLower.includes('championship')) {
            type = 'ORGANIZER';
            icon = Crown;
            subtitle = 'Franchise Mega-Event with Live Player Auctions';
            badge = 'MEGA AUCTION PASS';
            isSingleEvent = true;
            isTeamChampionship = true;
            colorScheme = {
              accent: 'from-amber-500 via-purple-500 to-pink-500',
              text: 'text-amber-500 dark:text-amber-300',
              bg: 'bg-amber-500/10 dark:bg-purple-500/10',
              border: 'border-amber-500/40 dark:border-purple-500/40',
              badgeBg: 'bg-gradient-to-r from-amber-500/20 to-purple-500/20',
              badgeText: 'text-amber-600 dark:text-amber-300 font-black',
            };
            quotas = [
              { label: 'Pass', value: '1 Mega Tie' },
              { label: 'Console', value: 'Live Auction' },
              { label: 'Overlays', value: 'YouTube 4K' },
            ];
            defaultFeatures = [
              '1 Complete Team Championship Event',
              'Real-Time Live Player Auction & Bidding Console',
              'Franchise Owner Purse & Squad Management',
              'Team vs Team Multi-Match Tie Lineup Matrix',
              'Live YouTube Auction Screen & Score Overlays',
            ];
          } else if (nameLower.includes('single')) {
            type = 'ORGANIZER';
            icon = Ticket;
            subtitle = 'Pay-Per-Event for Knockout & League Draws';
            badge = '1 TOURNAMENT PASS';
            isSingleEvent = true;
            colorScheme = {
              accent: 'from-cyan-500 to-blue-600',
              text: 'text-cyan-500 dark:text-cyan-400',
              bg: 'bg-cyan-500/10',
              border: 'border-cyan-500/30',
              badgeBg: 'bg-cyan-500/15',
              badgeText: 'text-cyan-600 dark:text-cyan-300 font-bold',
            };
            quotas = [
              { label: 'Event', value: '1 Pass' },
              { label: 'Draws', value: 'Unlimited' },
              { label: 'Console', value: 'Digital Umpire' },
            ];
            defaultFeatures = [
              '1 Complete Knockout / League Tournament',
              'Live YouTube Stream Score Overlay',
              'Automated Knockout & League Fixtures',
              'Digital Umpire Console for All Courts',
              'Fixtures & Player Bracket PDF Generator',
            ];
          } else if (nameLower.includes('organizer') || nameLower.includes('tournament')) {
            type = 'ORGANIZER';
            icon = Trophy;
            subtitle = 'Unlimited Knockout & League Tournaments / Month';
            badge = 'UNLIMITED MONTHLY';
            colorScheme = {
              accent: 'from-emerald-400 to-teal-500',
              text: 'text-emerald-500 dark:text-emerald-400',
              bg: 'bg-emerald-500/10',
              border: 'border-emerald-500/30',
              badgeBg: 'bg-emerald-500/15',
              badgeText: 'text-emerald-600 dark:text-emerald-300 font-bold',
            };
            quotas = [
              { label: 'Tournaments', value: 'Unlimited' },
              { label: 'Courts', value: 'Matrix' },
              { label: 'Stream', value: 'YouTube Live' },
            ];
            defaultFeatures = [
              'Unlimited Knockout & League Tournaments / Mo',
              'Live YouTube Stream Score Overlay',
              'Automated Knockout & League Fixtures',
              'Digital Umpire Console for All Courts',
              'Multi-Court Control Room & Schedule Matrix',
            ];
          } else if (nameLower.includes('coach') || nameLower.includes('trainer')) {
            type = 'COACH';
            icon = UserCheck;
            subtitle = 'Private Coaching, Trainee Roster & Rate Cards';
            badge = 'COACH & TRAINER';
            colorScheme = {
              accent: 'from-amber-500 to-orange-600',
              text: 'text-amber-500 dark:text-amber-400',
              bg: 'bg-amber-500/10',
              border: 'border-amber-500/30',
              badgeBg: 'bg-amber-500/15',
              badgeText: 'text-amber-600 dark:text-amber-300 font-bold',
            };
            quotas = [
              { label: 'Trainees', value: 'Roster' },
              { label: 'Check-in', value: 'Daily Queue' },
              { label: 'Payments', value: 'Direct UPI' },
            ];
            defaultFeatures = [
              'Single-Sport Profile & Credentials Showcase',
              'Trainee Enrolment & Skill Level Tracker',
              'Custom Coaching Packages & Rate Cards',
              'Daily Training Schedule & Check-in Queue',
              'Direct Fee Collection & Payment Receipts',
            ];
          } else if (nameLower.includes('academy')) {
            type = 'ACADEMY';
            icon = GraduationCap;
            subtitle = 'Academy & Student Management';
            badge = 'COACHING HUB';
            colorScheme = {
              accent: 'from-blue-500 to-cyan-500',
              text: 'text-blue-500 dark:text-blue-400',
              bg: 'bg-blue-500/10',
              border: 'border-blue-500/30',
              badgeBg: 'bg-blue-500/15',
              badgeText: 'text-blue-600 dark:text-blue-300 font-bold',
            };
            quotas = [
              { label: 'Students', value: 'Roster' },
              { label: 'Payroll', value: 'Coaches' },
              { label: 'Invoices', value: 'Auto Monthly' },
            ];
            defaultFeatures = [
              'Student Roster & Skill Assessment',
              'Automated Monthly Fee Invoicing',
              'Coach Batch Assignments & Payroll',
              'Attendance & Performance Reports',
            ];
          } else if (nameLower.includes('club')) {
            type = 'CLUB';
            icon = Building2;
            subtitle = 'Club Operations & Membership';
            badge = 'SPORTS CLUB';
            colorScheme = {
              accent: 'from-purple-500 to-indigo-500',
              text: 'text-purple-500 dark:text-purple-400',
              bg: 'bg-purple-500/10',
              border: 'border-purple-500/30',
              badgeBg: 'bg-purple-500/15',
              badgeText: 'text-purple-600 dark:text-purple-300 font-bold',
            };
            quotas = [
              { label: 'Members', value: 'Passports' },
              { label: 'Courts', value: 'Calendar' },
              { label: 'Finances', value: 'Audit Log' },
            ];
            defaultFeatures = [
              'Member Directory & Digital Pass',
              'Court & Facility Booking Calendar',
              'Internal Club Tournaments & Ladders',
              'Financial Accounts & Revenue Reports',
            ];
          } else if (nameLower.includes('court') || nameLower.includes('venue')) {
            type = 'COURT';
            icon = MapPin;
            subtitle = 'Sports Facility, Turf & Arena Operations Hub';
            badge = 'VENUE MANAGER';
            colorScheme = {
              accent: 'from-rose-500 to-pink-500',
              text: 'text-rose-500 dark:text-rose-400',
              bg: 'bg-rose-500/10',
              border: 'border-rose-500/30',
              badgeBg: 'bg-rose-500/15',
              badgeText: 'text-rose-600 dark:text-rose-300 font-bold',
            };
            quotas = [
              { label: 'Courts', value: '1 Unit' },
              { label: 'Staff', value: '1 Login' },
              { label: 'Commission', value: '8.0%' },
            ];
            defaultFeatures = [
              'Real-Time Visual Booking Grid & Slot Matrix',
              'Multi-Sport Facilities & Dynamic Peak Tiers',
              '10-Minute Cart Hold & Instant UPI Checkout',
              'Recurring Series with Conflict Detection',
              'Admin Maintenance Blocks & Revenue Analytics',
            ];
          }

          let parsedFeatures: string[] = [];
          try {
            parsedFeatures = JSON.parse(pkg.features);
          } catch (e) {
            parsedFeatures = defaultFeatures;
          }

          const baseMonthly = Number(pkg.price) || 0;
          const baseYearly = baseMonthly * 10;

          const pricingOptions = isTeamChampionship
            ? [
              {
                label: '1 Complete Team Championship Event Pass',
                value: 'monthly' as BillingCycle,
                price: baseMonthly,
                formattedPrice: `₹${baseMonthly.toLocaleString()}`,
                description: 'Includes live player auction console & multi-match tie scoring',
              },
            ]
            : isSingleEvent
              ? [
                {
                  label: '1 Complete Knockout / League Pass',
                  value: 'monthly' as BillingCycle,
                  price: baseMonthly,
                  formattedPrice: `₹${baseMonthly.toLocaleString()}`,
                  description: 'One-time event pass (No recurring monthly fee)',
                },
              ]
              : [
                {
                  label: 'Monthly License Plan',
                  value: 'monthly' as BillingCycle,
                  price: baseMonthly,
                  formattedPrice: `₹${baseMonthly.toLocaleString()}`,
                  description: 'Billed monthly with flexible cancellation',
                },
                {
                  label: 'Annual License Plan',
                  value: 'yearly' as BillingCycle,
                  price: baseYearly,
                  formattedPrice: `₹${baseYearly.toLocaleString()}`,
                  description: `Billed annually at ₹${Math.round(baseYearly / 12).toLocaleString()}/mo`,
                  savingsBadge: 'Save ~20% (2 Months Free)',
                },
              ];

          const mod: WorkspaceModule = {
            id: pkg.uuid,
            type,
            title: pkg.name,
            subtitle,
            description: pkg.description,
            badge,
            isSingleEvent,
            isTeamChampionship,
            icon,
            colorScheme,
            quotas,
            features: parsedFeatures.length > 0 ? parsedFeatures : defaultFeatures,
            pricingOptions,
          };

          setSelectedModule(mod);
          if (initialBilling === 'yearly' && !isSingleEvent) {
            setSelectedBilling('yearly');
          } else {
            setSelectedBilling('monthly');
          }
        } else {
          router.push('/home/subscription');
        }
      } catch (error) {
        console.error('Failed to fetch package:', error);
        router.push('/home/subscription');
      } finally {
        setIsLoading(false);
      }
    };

    fetchPackage();
  }, [packageId, planParam, typeParam, initialBilling, router]);

  const handleCreateWorkspace = async () => {
    if (!selectedModule || !orgName.trim() || isCreating || isCreationBlocked) return;
    setErrorMessage(null);

    if (isCreationBlocked) {
      setErrorMessage(
        moduleConfig?.maintenanceMessage ||
        (moduleConfig?.status === 'COMING_SOON'
          ? 'This organization vertical is launching soon and workspace creation is not yet open.'
          : 'Workspace creation for this organization vertical is temporarily paused.')
      );
      return;
    }

    if (!isAuthenticated || !userId) {
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }

    setIsCreating(true);

    try {
      const isRealUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(selectedModule.id);

      // Derive clean planCode (e.g. VENUE_FREE, VENUE_STARTER, VENUE_PRO)
      const derivedPlanCode = planParam || (selectedModule.id.startsWith('plan-')
        ? selectedModule.id.replace('plan-', '').toUpperCase().replace(/-/g, '_')
        : undefined);

      const orgRes = await OrganizationService.create({
        name: orgName.trim(),
        type: selectedModule.type,
        planCode: derivedPlanCode,
        planUuid: isRealUuid ? selectedModule.id : undefined,
        billingCycle: selectedBilling.toUpperCase(),
      });

      if (orgRes && orgRes.data && orgRes.data.uuid) {
        const newOrg: Organization = {
          id: orgRes.data.uuid,
          name: orgRes.data.name || orgName.trim(),
          type: (orgRes.data.type as WorkspaceType) || selectedModule.type,
        };

        addOrganization(newOrg);
        setActiveWorkspace(orgRes.data.uuid);
        router.push(`/org/${orgRes.data.uuid}/dashboard`);
      } else {
        throw new Error(orgRes?.message || 'Failed to create organization. Please try again.');
      }
    } catch (err: any) {
      console.error('API Create Organization failed:', err);
      const apiMsg = err?.data?.message || err?.message || 'Failed to create organization. Please ensure your account has active session credentials.';
      setErrorMessage(apiMsg);
    } finally {
      setIsCreating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin mb-3" />
        <h3 className="text-sm font-bold text-foreground">Preparing Workspace Configurator...</h3>
        <p className="text-[11px] text-text-muted mt-0.5">Retrieving licensed package permissions</p>
      </div>
    );
  }

  if (!selectedModule) return null;

  const currentPricing =
    selectedModule.pricingOptions.find((p) => p.value === selectedBilling) ||
    selectedModule.pricingOptions[0];

  const Icon = selectedModule.icon;
  const isFreePlan = currentPricing.price === 0;

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      {/* ── Background Ambient Glow ────────────────────────────────────────── */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-[650px] h-[350px] bg-primary/10 rounded-full blur-[120px] dark:bg-primary/15" />
        <div className="absolute top-[40%] -right-20 w-[400px] h-[400px] bg-emerald-500/5 rounded-full blur-[100px] dark:bg-emerald-500/10" />
      </div>

      {/* ========================================================================= */}
      {/* ── MOBILE VIEW (< md) ─────────────────────────────────────────────────── */}
      {/* Ultra-Tactile Athletic Arena Workspace Provisioning Engine               */}
      {/* ========================================================================= */}
      <div className="block md:hidden w-full max-w-lg mx-auto px-3.5 sm:px-4 pt-3 pb-44 space-y-3.5 relative z-10">

        {/* 1. Hero License Specular Glare Card */}
        <section
          className="relative w-full rounded-[26px] overflow-hidden border p-4.5 shadow-xl transition-all"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
            boxShadow: '0 12px 32px -6px var(--athlon-shadow, rgba(0, 0, 0, 0.25)), 0 0 0 1px var(--athlon-border)',
          }}
        >
          {/* Specular Glare Arc */}
          <div className="absolute inset-x-0 top-0 h-[40%] bg-gradient-to-b from-white/[0.12] dark:from-white/[0.04] via-transparent to-transparent pointer-events-none z-0" />

          {/* Header row */}
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 rounded-2xl ${selectedModule.colorScheme.bg} border ${selectedModule.colorScheme.border} flex items-center justify-center shrink-0 shadow-inner`}
              >
                <Icon className={`w-6 h-6 ${selectedModule.colorScheme.text}`} />
              </div>
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <span
                    className={`text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${selectedModule.colorScheme.badgeBg} ${selectedModule.colorScheme.badgeText} border ${selectedModule.colorScheme.border}`}
                  >
                    {selectedModule.badge}
                  </span>
                  <span className="text-[10px] font-bold text-text-muted">
                    {moduleConfig?.categoryLabel || moduleConfig?.displayName || (selectedModule.type === 'COURT' ? '🏟️ VENUE ERP' : selectedModule.type === 'ORGANIZER' ? '🏆 TOURNAMENTS' : selectedModule.type === 'ACADEMY' ? '🎓 ACADEMY' : selectedModule.type === 'CLUB' ? '👥 CLUB' : selectedModule.type === 'COMMUNITY' ? '👥 COMMUNITY' : '⚡ COACH')}
                  </span>
                </div>
                <h2 className="text-xl font-black text-foreground tracking-tight leading-tight">
                  {selectedModule.title}
                </h2>
              </div>
            </div>
          </div>

          <p className="text-[11.5px] text-text-secondary leading-relaxed mt-2.5 relative z-10 font-medium">
            {selectedModule.subtitle}
          </p>

          {/* Signature 3-Cell Glass Telemetry Strip */}
          {selectedModule.quotas && selectedModule.quotas.length > 0 && (
            <div
              className="grid grid-cols-3 divide-x rounded-2xl p-2.5 mt-3.5 border backdrop-blur-md relative z-10"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              {selectedModule.quotas.map((q, idx) => (
                <div key={idx} className={`flex flex-col items-center justify-center ${idx > 0 ? 'border-border' : ''}`}>
                  <span className="text-xs font-black text-foreground font-mono leading-none">
                    {q.value}
                  </span>
                  <span className="text-[8.5px] font-bold text-text-muted uppercase tracking-wider mt-1">
                    {q.label}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Collapsible Features Accordion */}
          <div className="mt-3.5 pt-3 border-t border-border/80 relative z-10">
            <button
              type="button"
              onClick={() => setIsFeaturesOpen(!isFeaturesOpen)}
              className="w-full flex items-center justify-between text-left py-1 text-xs font-bold text-text-muted hover:text-foreground transition-colors"
            >
              <span className="flex items-center gap-1.5 text-primary text-[11px] font-black uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Included Features ({selectedModule.features.length})</span>
              </span>
              <span className="flex items-center gap-1 text-[11px] text-text-muted">
                <span>{isFeaturesOpen ? 'Collapse' : 'View all'}</span>
                {isFeaturesOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </span>
            </button>

            {isFeaturesOpen ? (
              <div className="space-y-2 pt-2.5">
                {selectedModule.features.map((feat, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-[11px] text-foreground/90 font-medium">
                    <div className="w-3.5 h-3.5 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                    <span className="leading-snug">{feat}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-1.5 pt-1.5">
                {selectedModule.features.slice(0, 2).map((feat, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-[11px] text-text-secondary font-medium truncate">
                    <div className="w-3 h-3 rounded-full bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                      <Check className="w-2 h-2 stroke-[3]" />
                    </div>
                    <span className="truncate">{feat}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 2. Step 1: Workspace Name Card */}
        <section
          className="rounded-2xl border p-4 shadow-sm relative overflow-hidden transition-all"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <label className="text-[11px] font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full bg-primary/15 text-primary flex items-center justify-center text-[9px] font-mono font-black">
                1
              </span>
              <span>Organization / Venue Name</span>
              <span className="text-rose-500">*</span>
            </label>
            <span className="text-[10px] font-mono text-text-muted">
              {orgName.length}/50
            </span>
          </div>

          <div className="relative mt-1">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none">
              <Building2 className="w-4 h-4 text-primary" />
            </div>
            <input
              type="text"
              maxLength={50}
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder={
                selectedModule.type === 'COURT'
                  ? 'e.g. PlayZone Badminton Arena'
                  : selectedModule.type === 'ORGANIZER'
                    ? 'e.g. South India Championship 2026'
                    : selectedModule.type === 'ACADEMY'
                      ? 'e.g. Apex Smashers Academy'
                      : 'e.g. Downtown Sports Club'
              }
              className="w-full pl-10 pr-3 py-3 bg-surface border border-border rounded-xl text-sm font-bold text-foreground placeholder:text-text-muted/50 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
              autoFocus
            />
          </div>

          {/* Real-time Domain Slug Preview */}
          {orgName.trim() && (
            <div
              className="mt-3 p-2.5 rounded-xl border flex items-center justify-between gap-2"
              style={{
                backgroundColor: 'var(--athlon-surface)',
                borderColor: 'var(--athlon-border)',
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Globe className="w-3.5 h-3.5 text-primary shrink-0" />
                <div className="text-[11px] truncate">
                  <span className="text-text-muted">athlon.sport/org/</span>
                  <strong className="text-primary font-black font-mono">
                    {generateSlug(orgName)}
                  </strong>
                </div>
              </div>
              <span className="px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-400 shrink-0">
                Live URL
              </span>
            </div>
          )}
        </section>

        {/* 3. Step 2: Billing Term Selector (if multiple options available) */}
        {selectedModule.pricingOptions.length > 1 && !selectedModule.isSingleEvent && (
          <section
            className="rounded-2xl border p-4 shadow-sm relative overflow-hidden transition-all"
            style={{
              backgroundColor: 'var(--athlon-card)',
              borderColor: 'var(--athlon-border)',
            }}
          >
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-[11px] font-black uppercase tracking-wider text-foreground flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-primary/15 text-primary flex items-center justify-center text-[9px] font-mono font-black">
                  2
                </span>
                <span>Select License Term</span>
              </label>
              <span className="text-[10px] font-bold text-text-muted">
                Flexible Cancel
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {selectedModule.pricingOptions.map((opt) => {
                const isSelected = selectedBilling === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSelectedBilling(opt.value)}
                    className={`p-3 rounded-xl border-2 text-left relative flex flex-col justify-between transition-all active:scale-[0.98] ${isSelected
                      ? 'border-primary bg-primary/10 shadow-sm ring-1 ring-primary/30'
                      : 'border-border bg-surface'
                      }`}
                  >
                    {opt.savingsBadge && (
                      <div className="absolute top-2 right-2">
                        <span className="px-1.5 py-0.2 rounded text-[8px] font-black uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                          Save ~20%
                        </span>
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <div
                          className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${isSelected
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-card'
                            }`}
                        >
                          {isSelected && <Check className="w-2 h-2 stroke-[3]" />}
                        </div>
                        <span className="text-xs font-extrabold text-foreground capitalize">
                          {opt.value}
                        </span>
                      </div>
                      <div className="text-base font-black text-foreground font-mono mt-1">
                        {opt.formattedPrice}
                        <span className="text-[9.5px] font-bold text-text-muted font-sans ml-1">
                          /{opt.value === 'yearly' ? 'yr' : 'mo'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. Root Workspace Administrator Pod */}
        <div
          className="rounded-2xl border p-3 flex items-center gap-3"
          style={{
            backgroundColor: 'var(--athlon-surface)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <UserCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-[9px] font-bold text-text-muted uppercase tracking-wider block">
              Root Workspace Administrator
            </span>
            <span className="text-xs font-bold text-foreground truncate block">
              {userEmail || `User #${userId || 'Primary'}`}
            </span>
          </div>
          <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-[9px] font-black uppercase tracking-wider shrink-0">
            Authenticated
          </span>
        </div>

        {/* 5. Mobile Order Summary Strip */}
        <div
          className="rounded-2xl border p-3.5 space-y-2 text-xs"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          <div className="flex justify-between text-text-secondary text-[11px]">
            <span>License Subscription</span>
            <span className="font-bold text-foreground">{currentPricing.formattedPrice}</span>
          </div>
          <div className="flex justify-between text-text-secondary text-[11px]">
            <span>Instant Workspace Activation</span>
            <span className="font-bold text-emerald-500">FREE (₹0)</span>
          </div>
          <div className="flex justify-between text-text-secondary text-[11px]">
            <span>Applicable Taxes & GST</span>
            <span className="text-text-muted">Included</span>
          </div>
          <div className="pt-2 border-t border-border flex items-center justify-between text-xs font-black text-foreground">
            <span>Total Due Today:</span>
            <span className="text-lg font-mono text-primary font-black">
              {currentPricing.formattedPrice}
            </span>
          </div>
        </div>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Module Lifecycle / Maintenance Warning */}
        {isCreationBlocked && (
          <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-200 space-y-1.5 shadow-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <h4 className="font-bold text-xs text-foreground">
                {moduleConfig?.status === 'COMING_SOON'
                  ? `${moduleConfig.displayName} Launching Soon`
                  : 'Workspace Onboarding Paused'}
              </h4>
            </div>
            <p className="text-[11px] text-text-secondary leading-relaxed">
              {moduleConfig?.maintenanceMessage ||
                (moduleConfig?.status === 'COMING_SOON'
                  ? 'This vertical is currently in development. Self-service workspace creation will open with general availability.'
                  : 'Workspace creation for this module is temporarily paused by platform administrators.')}
            </p>
            {moduleConfig?.targetLaunchDate && (
              <p className="text-[10px] font-mono text-primary font-bold">
                Target Launch: {new Date(moduleConfig.targetLaunchDate).toLocaleDateString()}
              </p>
            )}
          </div>
        )}

        {/* 6. Floating Elevated Sticky Launch Bar (Mobile Viewport) */}
        <div
          className="fixed inset-x-3.5 sm:inset-x-4 max-w-lg mx-auto z-40 p-3 sm:p-3.5 rounded-2xl border backdrop-blur-xl shadow-2xl transition-all"
          style={{
            backgroundColor: 'var(--athlon-card)',
            borderColor: 'var(--athlon-border)',
            boxShadow: '0 16px 36px -4px var(--athlon-shadow, rgba(0, 0, 0, 0.45)), 0 0 0 1px var(--athlon-border)',
            bottom: 'max(1.25rem, calc(env(safe-area-inset-bottom, 0px) + 0.85rem))',
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-[9px] font-bold text-text-muted uppercase tracking-wider block">
                Total Due Today
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-black text-foreground font-mono leading-none">
                  {currentPricing.formattedPrice}
                </span>
                <span className="text-[10px] font-bold text-text-muted">
                  {isFreePlan ? 'Forever Free' : `/${selectedBilling}`}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCreateWorkspace}
              disabled={!orgName.trim() || isCreating || isCreationBlocked}
              className="flex-1 max-w-[240px] py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-hover active:scale-[0.98] text-primary-foreground font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-primary/25 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {isCreating ? (
                <>
                  <span className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                  <span>Provisioning...</span>
                </>
              ) : isCreationBlocked ? (
                <span>{moduleConfig?.status === 'COMING_SOON' ? 'Waitlist Only' : 'Creation Paused'}</span>
              ) : (
                <>
                  <span>{isFreePlan ? 'Launch Free' : 'Confirm & Launch'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>

      </div>

      {/* ========================================================================= */}
      {/* ── DESKTOP VIEW (>= md) ───────────────────────────────────────────────── */}
      {/* High-Resolution 2-Column Responsive Configurator                          */}
      {/* ========================================================================= */}
      <div className="hidden md:block relative z-10 max-w-6xl mx-auto px-6 lg:px-8 py-8 sm:py-12">

        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4 mb-8">
          <Link
            href="/home/subscription"
            className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface border border-border hover:border-primary/40 text-sm font-semibold text-text-muted hover:text-foreground transition-all duration-200 shadow-sm"
          >
            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1 text-primary" />
            <span>Change Package</span>
          </Link>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface/80 backdrop-blur-md border border-border text-xs font-semibold text-text-secondary">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            <span>Secure 256-Bit SSL Activation</span>
          </div>
        </div>

        {/* Main Two-Column Container */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* Left Column: Module Summary (5 cols) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="bg-card rounded-[28px] border border-border p-6 sm:p-8 shadow-md relative overflow-hidden">

              {/* Background Glow Watermark */}
              <div className="absolute -bottom-8 -right-8 opacity-5 dark:opacity-10 pointer-events-none">
                <Icon className="w-64 h-64 text-foreground" />
              </div>

              {/* Module Header */}
              <div className="flex items-start gap-4 mb-6 relative z-10">
                <div
                  className={`w-14 h-14 rounded-2xl ${selectedModule.colorScheme.bg} border ${selectedModule.colorScheme.border} flex items-center justify-center shrink-0 shadow-inner`}
                >
                  <Icon className={`w-7 h-7 ${selectedModule.colorScheme.text}`} />
                </div>
                <div>
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md ${selectedModule.colorScheme.badgeBg} ${selectedModule.colorScheme.badgeText} border ${selectedModule.colorScheme.border} inline-block mb-1.5`}
                  >
                    {selectedModule.badge}
                  </span>
                  <h2 className="text-2xl font-black text-foreground tracking-tight leading-tight">
                    {selectedModule.title}
                  </h2>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-text-secondary leading-relaxed mb-5 relative z-10 font-medium">
                {selectedModule.description}
              </p>

              {/* Signature 3-Cell Glass Telemetry Strip */}
              {selectedModule.quotas && selectedModule.quotas.length > 0 && (
                <div className="grid grid-cols-3 divide-x rounded-2xl p-3 mb-6 border bg-surface/70 border-border backdrop-blur-md relative z-10">
                  {selectedModule.quotas.map((q, idx) => (
                    <div key={idx} className={`flex flex-col items-center justify-center ${idx > 0 ? 'border-border' : ''}`}>
                      <span className="text-sm font-black text-foreground font-mono leading-none">
                        {q.value}
                      </span>
                      <span className="text-[9px] font-bold text-text-muted uppercase tracking-wider mt-1">
                        {q.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Included Tools & Capabilities */}
              <div className="space-y-3 pt-6 border-t border-border relative z-10 mb-6">
                <h4 className="text-xs font-black uppercase tracking-wider text-text-muted">
                  Included In This Workspace:
                </h4>
                {selectedModule.features.map((feat, idx) => (
                  <div key={idx} className="flex items-start gap-3 text-xs text-foreground/90 font-semibold">
                    <div className="w-4 h-4 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                    <span>{feat}</span>
                  </div>
                ))}
              </div>

              {/* Security & Instant Deployment Pill */}
              <div className="p-4 rounded-2xl bg-surface border border-border text-xs text-text-muted flex items-start gap-3 relative z-10">
                <Zap className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-bold text-foreground block">Instant Provisioning</span>
                  <span>Your workspace URL and administration dashboard activate immediately upon checkout.</span>
                </div>
              </div>

            </div>

            {/* Account Owner Card */}
            <div className="bg-surface/80 rounded-2xl border border-border p-4 sm:p-5 flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold text-text-muted uppercase tracking-wider block">
                  Root Workspace Owner
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-foreground truncate block">
                  {userEmail || `User #${userId || 'Primary'}`}
                </span>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-black uppercase tracking-wider shrink-0">
                Active
              </span>
            </div>
          </div>

          {/* Right Column: Configuration & Checkout Form (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="bg-card rounded-[28px] border border-border p-6 sm:p-8 shadow-md">

              <div className="mb-8">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-primary/10 text-primary text-xs font-bold mb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Step-by-Step Provisioning</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
                  Configure Your Workspace
                </h1>
                <p className="text-xs sm:text-sm text-text-secondary mt-1">
                  Name your sports organization and confirm your license cycle.
                </p>
              </div>

              {errorMessage && (
                <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 dark:text-rose-400 flex items-start gap-3 text-xs sm:text-sm">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <span className="font-bold block mb-0.5">Workspace Setup Error</span>
                    <span>{errorMessage}</span>
                  </div>
                </div>
              )}

              {/* Field 1: Organization Name */}
              <div className="mb-8">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <label className="text-xs font-black uppercase tracking-wider text-foreground">
                    1. Organization / Workspace Name <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] font-bold text-text-muted">
                    {orgName.length}/50 chars
                  </span>
                </div>

                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted">
                    <Building2 className="w-5 h-5 text-primary" />
                  </div>
                  <input
                    type="text"
                    maxLength={50}
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder={
                      selectedModule.type === 'COURT'
                        ? 'e.g. PlayZone Badminton Arena'
                        : selectedModule.type === 'ORGANIZER'
                          ? 'e.g. South India Open Championship 2026'
                          : selectedModule.type === 'COACH'
                            ? 'e.g. Coach Dinesh Sports Performance'
                            : selectedModule.type === 'ACADEMY'
                              ? 'e.g. Apex Smashers Academy'
                              : selectedModule.type === 'CLUB'
                                ? 'e.g. Downtown Sports Club'
                                : 'e.g. PlayZone Arena'
                    }
                    className="w-full pl-12 pr-4 py-3.5 sm:py-4 bg-surface border border-border rounded-2xl text-sm sm:text-base font-bold text-foreground placeholder:text-text-muted/60 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                </div>

                {/* Real-time Preview Pill */}
                {orgName.trim() && (
                  <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface border border-border text-xs text-text-secondary">
                    <Globe className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="truncate">
                      Preview Dashboard URL: <strong className="text-foreground font-black font-mono">athlon.sport/org/{generateSlug(orgName)}</strong>
                    </span>
                  </div>
                )}
              </div>

              {/* Field 2: Select License Billing Cycle */}
              <div className="mb-8">
                <label className="text-xs font-black uppercase tracking-wider text-foreground mb-3 block">
                  2. Select License Plan
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {selectedModule.pricingOptions.map((option) => {
                    const isSelected = selectedBilling === option.value;
                    return (
                      <div
                        key={option.value}
                        onClick={() => setSelectedBilling(option.value)}
                        className={`p-4 sm:p-5 rounded-2xl border-2 cursor-pointer transition-all duration-200 flex flex-col justify-between relative overflow-hidden ${isSelected
                          ? 'border-primary bg-primary/10 shadow-md shadow-primary/10 ring-1 ring-primary/30'
                          : 'border-border bg-surface hover:bg-surface-hover hover:border-primary/40'
                          }`}
                      >
                        {option.savingsBadge && (
                          <div className="absolute top-3 right-3">
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider">
                              Save 20%
                            </span>
                          </div>
                        )}

                        <div className="mb-3">
                          <div className="flex items-center gap-2 mb-1">
                            <div
                              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${isSelected
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-card'
                                }`}
                            >
                              {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            </div>
                            <span className="font-extrabold text-sm text-foreground">
                              {option.label}
                            </span>
                          </div>
                          <p className="text-[11px] text-text-muted font-medium pl-6">
                            {option.description}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-border/80 flex items-baseline gap-1 pl-6">
                          <span className="text-2xl font-black text-foreground font-mono">
                            {option.formattedPrice}
                          </span>
                          <span className="text-[11px] font-bold text-text-muted">
                            {selectedModule.isSingleEvent
                              ? '/ event'
                              : option.value === 'yearly'
                                ? '/ year'
                                : '/ month'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Order Summary Breakdown Box */}
              <div className="p-5 rounded-2xl bg-surface border border-border mb-8 space-y-3">
                <div className="flex items-center justify-between text-xs text-text-secondary">
                  <span>
                    {selectedModule.title}{' '}
                    ({selectedModule.isSingleEvent ? '1 Event Pass' : selectedBilling === 'yearly' ? 'Annual Plan' : 'Monthly Plan'})
                  </span>
                  <span className="font-bold text-foreground">{currentPricing.formattedPrice}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-text-secondary">
                  <span>Platform Setup & Instant Activation</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">FREE (₹0)</span>
                </div>
                <div className="flex items-center justify-between text-xs text-text-secondary">
                  <span>Applicable GST / Taxes</span>
                  <span className="font-bold text-text-muted">Included</span>
                </div>
                <div className="pt-3 border-t border-border flex items-center justify-between text-sm sm:text-base font-black text-foreground">
                  <span>Total Due Today</span>
                  <span className="text-xl sm:text-2xl text-primary font-black font-mono">
                    {currentPricing.formattedPrice}
                  </span>
                </div>
              </div>

              {/* Module Lifecycle / Maintenance Warning */}
              {isCreationBlocked && (
                <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-200 mb-6 space-y-1.5 shadow-sm">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                    <h4 className="font-bold text-xs text-foreground">
                      {moduleConfig?.status === 'COMING_SOON'
                        ? `${moduleConfig.displayName} Launching Soon`
                        : 'Workspace Onboarding Paused'}
                    </h4>
                  </div>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    {moduleConfig?.maintenanceMessage ||
                      (moduleConfig?.status === 'COMING_SOON'
                        ? 'This vertical is currently in development. Self-service workspace creation will open with general availability.'
                        : 'Workspace creation for this module is temporarily paused by platform administrators.')}
                  </p>
                  {moduleConfig?.targetLaunchDate && (
                    <p className="text-[11px] font-mono text-primary font-bold">
                      Target Launch: {new Date(moduleConfig.targetLaunchDate).toLocaleDateString()}
                    </p>
                  )}
                </div>
              )}

              {/* Submit & Launch Action */}
              <button
                onClick={handleCreateWorkspace}
                disabled={!orgName.trim() || isCreating || isCreationBlocked}
                className="w-full py-4 sm:py-5 px-6 rounded-2xl bg-gradient-to-r from-primary to-emerald-600 hover:from-primary-hover hover:to-emerald-500 text-primary-foreground text-sm sm:text-base font-black uppercase tracking-wider transition-all duration-200 shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/35 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-3"
              >
                {isCreating ? (
                  <>
                    <span className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                    <span>Provisioning Workspace...</span>
                  </>
                ) : isCreationBlocked ? (
                  <span>{moduleConfig?.status === 'COMING_SOON' ? 'Launching Soon (Waitlist Only)' : 'Workspace Onboarding Paused'}</span>
                ) : (
                  <>
                    <CreditCard className="w-5 h-5" />
                    <span>{isFreePlan ? 'Confirm & Launch Free Workspace' : 'Confirm & Launch Workspace'}</span>
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>

              <div className="mt-4 flex items-center justify-center gap-4 text-[11px] text-text-muted font-bold text-center">
                <span className="flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-primary" /> No Lock-in
                </span>
                <span>•</span>
                <span>Cancel Anytime</span>
                <span>•</span>
                <span>Instant Access</span>
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

export default function SetupWorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <span className="text-sm font-bold text-text-muted">Loading Workspace Setup...</span>
          </div>
        </div>
      }
    >
      <SetupWorkspaceForm />
    </Suspense>
  );
}
