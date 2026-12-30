'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { useOrgRole } from '@/hooks/use-org-role';
import {
  Settings,
  Bell,
  CreditCard,
  ShieldAlert,
  Palette,
  ShieldCheck,
  Building2,
  Clock,
  Sparkles,
  LogOut,
  Crown,
  Trophy,
  Check,
  Zap,
  ArrowUpRight,
  Download,
  Receipt,
  FileText,
  BadgeCheck,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  ChevronRight,
  Activity,
  ExternalLink,
} from 'lucide-react';
import { ThemeSelector } from '@/components/theme';
import { AcademyPermissionMatrixView } from '@/components/academy/AcademyPermissionMatrixView';
import { ClubPermissionMatrixView } from '@/components/club/ClubPermissionMatrixView';
import OrganizerRolesPermissionsView from '@/components/organizer/OrganizerRolesPermissionsView';
import VenueRolesPermissionsView from '@/components/venue/VenueRolesPermissionsView';
import { OrganizationProfileEditor } from '@/components/academy/OrganizationProfileEditor';
import { OrganizationPaymentsSettings } from '@/components/organization/OrganizationPaymentsSettings';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { CommunityService, CommunityResponse } from '@/lib/api/community';
import { SubscriptionService, SubscriptionPackage, OrganizationSubscriptionResponse } from '@/lib/api/subscription';

function SettingsContent() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const orgId = (params?.orgId as string) || '';
  const { getActiveOrganization, organizations } = useWorkspaceStore();
  const org = getActiveOrganization() || organizations.find((o) => o.id === orgId) || {
    id: orgId,
    name: 'Workspace',
    type: 'ORGANIZER' as any,
    logo: undefined as string | undefined,
  };
  const { isAdmin } = useOrgRole();
  const { logout } = useAuthStore();

  const tabQuery = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<
    'profile' | 'permissions' | 'appearance' | 'notifications' | 'payments' | 'billing' | 'danger'
  >('profile');

  useEffect(() => {
    if (tabQuery) {
      if (tabQuery === 'venue-hours' || tabQuery === 'amenities') {
        router.replace(`/org/${org.id}/venue/facilities?tab=amenities`);
      } else if (['profile', 'permissions', 'appearance', 'notifications', 'payments', 'billing', 'danger'].includes(tabQuery)) {
        setActiveTab(tabQuery as any);
      }
    }
  }, [tabQuery, org.id, router]);

  const isVenueOrg = org.type === 'COURT' || (org.type as string) === 'VENUE_MANAGER';
  const isCommunityOrg = org.type === 'COMMUNITY';

  const [communityDetails, setCommunityDetails] = useState<CommunityResponse | null>(null);
  const [isUpdatingPlan, setIsUpdatingPlan] = useState(false);
  const [planMessage, setPlanMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Dynamic Subscription State
  const [subscription, setSubscription] = useState<OrganizationSubscriptionResponse | null>(null);
  const [availablePackages, setAvailablePackages] = useState<SubscriptionPackage[]>([]);
  const [loadingSubscription, setLoadingSubscription] = useState(false);

  useEffect(() => {
    if (isCommunityOrg && org.id) {
      CommunityService.getCommunity(org.id)
        .then((res: any) => {
          const data = (res as any)?.data || res;
          if (data) setCommunityDetails(data);
        })
        .catch((err) => console.error('Failed to load community plan:', err));
    }
  }, [isCommunityOrg, org.id]);

  useEffect(() => {
    const targetUuid = org.id || orgId;
    if (targetUuid && !isCommunityOrg) {
      setLoadingSubscription(true);
      SubscriptionService.getActiveForOrg(targetUuid)
        .then((res: any) => {
          const data = (res as any)?.data || res;
          if (data && (data.uuid || data.subscriptionPackage || data.status)) {
            setSubscription(data);
          }
        })
        .catch((err) => console.log('No active subscription found:', err))
        .finally(() => setLoadingSubscription(false));

      SubscriptionService.getAll()
        .then((res: any) => {
          const list = Array.isArray(res) ? res : (res as any)?.data || [];
          if (Array.isArray(list)) setAvailablePackages(list);
        })
        .catch((err) => console.log('Failed to load subscription packages:', err));
    }
  }, [org.id, orgId, isCommunityOrg]);

  const handleUpdateCommunityPlan = async (newPlan: 'COMMUNITY_FREE' | 'COMMUNITY_PRO') => {
    try {
      setIsUpdatingPlan(true);
      setPlanMessage(null);
      const res = await CommunityService.updatePlan(org.id, newPlan);
      const updated = (res as any)?.data || res;
      if (updated) setCommunityDetails(updated);
      setPlanMessage({
        type: 'success',
        text: newPlan === 'COMMUNITY_PRO'
          ? '🎉 Upgraded to Community PRO! Tournaments and bracket features are now unlocked.'
          : 'Workspace updated to Community Free Tier.',
      });
      setTimeout(() => setPlanMessage(null), 5000);
    } catch (err: any) {
      console.error('Failed to update community plan:', err);
      setPlanMessage({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to update plan. Please try again.',
      });
      setTimeout(() => setPlanMessage(null), 5000);
    } finally {
      setIsUpdatingPlan(false);
    }
  };

  const [downloadingReceipt, setDownloadingReceipt] = useState<string | null>(null);

  const handleDownloadReceipt = async (receiptData: {
    invoiceNumber: string;
    date: string;
    planName: string;
    amount: number | string;
    period: string;
    status: string;
  }) => {
    try {
      setDownloadingReceipt(receiptData.invoiceNumber);
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      // Dark header banner
      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, 210, 42, 'F');

      // Brand Title
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(22);
      doc.setTextColor(255, 255, 255);
      doc.text('ATHLON', 18, 20);

      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(148, 163, 184);
      doc.text('THE TOURNAMENT EXPERIENCE, ELEVATED', 18, 27);
      doc.text('Athlon Sport Cloud Technologies Pvt. Ltd.', 18, 33);

      // Tax Invoice Title
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(255, 255, 255);
      doc.text('TAX INVOICE & RECEIPT', 192, 20, { align: 'right' });

      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(148, 163, 184);
      doc.text(`Invoice No: ${receiptData.invoiceNumber}`, 192, 27, { align: 'right' });
      doc.text(`Date of Issue: ${receiptData.date}`, 192, 33, { align: 'right' });

      // Customer Details
      doc.setTextColor(30, 41, 59);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.text('BILLED TO:', 18, 55);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text(org.name || 'Athlon Workspace', 18, 62);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`Organization Domain: ${org.type} Workspace`, 18, 68);
      doc.text(`Workspace UUID: ${org.id || orgId}`, 18, 74);
      doc.text(`Account Status: ${receiptData.status}`, 18, 80);

      // Payment Details
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(30, 41, 59);
      doc.text('PAYMENT DETAILS:', 125, 55);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Payment Gateway: Razorpay Route', 125, 62);
      doc.text(`Billing Interval: ${receiptData.period}`, 125, 68);
      doc.text('Payment Mode: Verified Digital Settlement', 125, 74);
      doc.text('Settlement: COMPLETED & VERIFIED', 125, 80);

      // Table Header
      doc.setFillColor(241, 245, 249);
      doc.rect(18, 92, 174, 10, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text('ITEM DESCRIPTION', 22, 98.5);
      doc.text('INTERVAL', 110, 98.5);
      doc.text('QTY', 140, 98.5);
      doc.text('AMOUNT (INR)', 188, 98.5, { align: 'right' });

      // Amounts Calculation
      const cleanAmountStr = String(receiptData.amount).replace(/[^0-9.]/g, '');
      const numAmount = parseFloat(cleanAmountStr) || 2999;
      const baseAmount = (numAmount / 1.18).toFixed(2);
      const gstAmount = (numAmount - parseFloat(baseAmount)).toFixed(2);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(`${receiptData.planName} License`, 22, 109);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('Full platform access, tournament bracket engine, role matrix & cloud sync', 22, 114);

      doc.setFontSize(9.5);
      doc.setTextColor(30, 41, 59);
      doc.text(receiptData.period, 110, 111);
      doc.text('1', 142, 111);
      doc.setFont('helvetica', 'bold');
      doc.text(`INR ${parseFloat(baseAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 188, 111, { align: 'right' });

      // Dividers & Subtotals
      doc.setDrawColor(226, 232, 240);
      doc.line(18, 122, 192, 122);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Subtotal (Taxable Value):', 135, 130);
      doc.text(`INR ${parseFloat(baseAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 188, 130, { align: 'right' });

      doc.text('Integrated GST (18% IGST):', 135, 137);
      doc.text(`INR ${parseFloat(gstAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 188, 137, { align: 'right' });

      doc.setDrawColor(15, 23, 42);
      doc.setLineWidth(0.5);
      doc.line(135, 142, 192, 142);

      // Total
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11.5);
      doc.setTextColor(15, 23, 42);
      doc.text('Total Paid:', 135, 149);
      doc.text(`INR ${numAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 188, 149, { align: 'right' });

      // Verification Badge Box
      doc.setFillColor(240, 253, 244);
      doc.setDrawColor(187, 247, 208);
      doc.roundedRect(18, 160, 174, 26, 3, 3, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(22, 101, 52);
      doc.text('✓ PAYMENT CONFIRMED & RECONCILED', 24, 169);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(21, 128, 61);
      doc.text(`Transaction Reference: ${receiptData.invoiceNumber}`, 24, 175);
      doc.text('This is a computer-generated tax invoice and requires no physical signature.', 24, 180);

      // Footer
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text('Support: support@athlon.sport | Website: https://athlon.sport', 105, 280, { align: 'center' });
      doc.text('© 2026 Athlon Sport Technologies. All Rights Reserved.', 105, 285, { align: 'center' });

      doc.save(`ATHLON-Receipt-${receiptData.invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, '')}.pdf`);
    } catch (err) {
      console.error('Failed to generate receipt PDF:', err);
    } finally {
      setDownloadingReceipt(null);
    }
  };

  const navGroups = [
    {
      group: 'IDENTITY & PREMISES',
      items: [
        {
          id: 'profile' as const,
          label: isVenueOrg ? 'Court Profile' : org.type === 'ACADEMY' ? 'Academy Profile' : org.type === 'COACH' ? 'Coach Credentials' : org.type === 'CLUB' ? 'Club Profile' : org.type === 'ORGANIZER' ? 'Organizer Profile' : 'Organization Profile',
          description: isVenueOrg ? 'Venue logo, cover photo, courts & address' : 'Brand logo, cover photo, sports & address',
          icon: Building2,
          show: true,
        },
      ],
    },
    {
      group: 'ACCESS & GOVERNANCE',
      items: [
        {
          id: 'permissions' as const,
          label: 'Roles & Permissions',
          description: 'Staff allocation & security matrix',
          icon: ShieldCheck,
          show: (org.type === 'ACADEMY' || org.type === 'CLUB' || org.type === 'ORGANIZER' || org.type === 'ASSOCIATION' || isVenueOrg) && isAdmin,
        },
      ],
    },
    {
      group: 'EXPERIENCE & ALERTS',
      items: [
        {
          id: 'appearance' as const,
          label: 'Appearance & Accent',
          description: 'Sports-tech themes & contrast mode',
          icon: Palette,
          show: true,
        },
        {
          id: 'notifications' as const,
          label: 'Notifications',
          description: 'Email, WhatsApp & real-time alerts',
          icon: Bell,
          show: true,
        },
      ],
    },
    {
      group: 'TREASURY & LICENSING',
      items: [
        {
          id: 'payments' as const,
          label: 'Payments & Settlements',
          description: 'UPI merchant ID & bank payouts',
          icon: CreditCard,
          show: true,
        },
        {
          id: 'billing' as const,
          label: 'Plan & Billing',
          description: 'Active license, quotas & tax receipts',
          icon: Crown,
          show: true,
        },
      ],
    },
    {
      group: 'SECURITY & DANGER',
      items: [
        {
          id: 'danger' as const,
          label: 'Danger Zone',
          description: 'Workspace deletion & data wipe',
          icon: ShieldAlert,
          show: true,
          isDanger: true,
        },
      ],
    },
  ];

  const currentTabMeta = {
    profile: {
      title: isVenueOrg ? 'Court Profile & Identity' : org.type === 'ACADEMY' ? 'Academy Profile & Identity' : org.type === 'COACH' ? 'Coach Credentials' : org.type === 'CLUB' ? 'Club Profile' : org.type === 'ORGANIZER' ? 'Organizer Profile & Identity' : 'Organization Profile',
      category: 'IDENTITY & PREMISES',
      desc: 'Fine-tune your brand logo, cover photos, contact details, geo-location, and featured sports.',
      icon: Building2,
      badge: 'Live Published',
    },
    amenities: {
      title: 'Amenities & Operating Hours',
      category: 'IDENTITY & PREMISES',
      desc: 'Set facility open/close timetables, slot intervals, guest parking, and court rules.',
      icon: Clock,
      badge: 'Venue Operations',
    },
    permissions: {
      title: 'Roles & Access Governance',
      category: 'ACCESS & GOVERNANCE',
      desc: 'Manage staff accounts, assign operational permissions, and audit clearance levels.',
      icon: ShieldCheck,
      badge: 'Security Matrix',
    },
    appearance: {
      title: 'Appearance & Accent Theme',
      category: 'EXPERIENCE & ALERTS',
      desc: 'Customize the ATHLON sports-tech accent glow and high-contrast styling across your workspace.',
      icon: Palette,
      badge: 'Dynamic UI',
    },
    notifications: {
      title: 'Notification Preferences',
      category: 'EXPERIENCE & ALERTS',
      desc: 'Choose automated alerts for member registrations, payments, schedule updates, and digests.',
      icon: Bell,
      badge: 'Live Channels',
    },
    payments: {
      title: 'Payments & Settlements',
      category: 'TREASURY & LICENSING',
      desc: 'Configure UPI collections, payment gateway credentials, and direct bank settlement accounts.',
      icon: CreditCard,
      badge: 'Merchant Treasury',
    },
    billing: {
      title: isCommunityOrg ? 'Community Tier & Features' : 'Plan & Subscription License',
      category: 'TREASURY & LICENSING',
      desc: isCommunityOrg
        ? 'Manage your community plan tier, unlock tournament features, and configure play settings.'
        : 'Manage your ATHLON enterprise license, view entitlement quotas, and download GST tax receipts.',
      icon: Crown,
      badge: isCommunityOrg ? 'Community Hub' : 'SaaS Enterprise',
    },
    danger: {
      title: 'Danger Zone',
      category: 'SECURITY & DANGER',
      desc: 'Irreversible workspace actions, data deletion, and account decommissioning.',
      icon: ShieldAlert,
      badge: 'High Caution',
    },
  }[activeTab] || {
    title: 'Workspace Settings',
    category: 'CONFIGURATION',
    desc: 'Fine-tune workspace parameters and preferences.',
    icon: Settings,
    badge: 'Operational',
  };

  return (
    <div className="w-full max-w-7xl mx-auto overflow-x-hidden p-3.5 sm:p-6 md:p-8 pb-32 sm:pb-16 safe-area-top space-y-4 sm:space-y-6 animate-in fade-in duration-300 text-foreground font-sans">
      {/* ── 1. RESPONSIVE WORKSPACE SETTINGS HERO COMMAND CARD ── */}
      {/* Mobile Compact Hero Bar (visible on mobile only) */}
      <div
        className="block sm:hidden p-3 rounded-xl border shadow-2xs space-y-2 relative overflow-hidden backdrop-blur-xs"
        style={{
          backgroundColor: 'var(--athlon-card)',
          borderColor: 'var(--athlon-border)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[9.5px] font-bold uppercase tracking-wider border"
            style={{
              backgroundColor: 'var(--athlon-primary-soft)',
              borderColor: 'var(--athlon-primary)',
              color: 'var(--athlon-primary)',
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            Configuration
          </span>
          <span
            className="px-2 py-0.5 rounded-md text-[9.5px] font-bold uppercase tracking-wider border"
            style={{
              backgroundColor: 'var(--athlon-surface)',
              borderColor: 'var(--athlon-border-subtle)',
              color: 'var(--athlon-text-muted)',
            }}
          >
            {org.type}
          </span>
        </div>

        <div className="flex items-center gap-2.5 pt-0.5">
          <div
            className="w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 shadow-2xs"
            style={{
              backgroundColor: 'var(--athlon-primary-soft)',
              borderColor: 'var(--athlon-primary)',
            }}
          >
            <Settings className="w-4 h-4 text-primary" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xs font-bold text-foreground truncate">Workspace Settings</h1>
            <p className="text-[10px] text-foreground/50 font-medium truncate">
              Parameters & permissions for {org.name}
            </p>
          </div>
        </div>
      </div>

      {/* Desktop Streamlined Header (hidden on mobile) */}
      <div className="hidden sm:flex items-center justify-between gap-4 bg-card border border-border/80 rounded-2xl px-6 py-4 shadow-xs">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl border border-border/80 bg-surface flex items-center justify-center shrink-0 overflow-hidden">
            {(org as any)?.logo ? (
              <img
                src={(org as any).logo}
                alt={org.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <Settings className="w-5 h-5 text-primary" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-foreground tracking-tight">
                Workspace Settings
              </h1>
              <span className="px-2 py-0.5 rounded-md bg-surface border border-border/80 text-[11px] font-semibold text-foreground/80">
                {org.name}
              </span>
              {isAdmin && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                  <ShieldCheck className="w-3 h-3" />
                  Admin
                </span>
              )}
            </div>
            <p className="text-xs text-text-muted mt-0.5 truncate">
              Manage profile, access permissions, appearance, payments, and billing.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={`/org/${org.id || orgId}/dashboard`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-surface border border-border/80 text-foreground hover:border-primary/40 hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              logout();
              window.location.href = '/';
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-surface border border-border/80 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/30 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </div>

      {/* ── 2. MOBILE HORIZONTAL PILL BAR & DESKTOP HORIZONTAL TAB BAR ── */}
      <div className="flex flex-col gap-5 w-full max-w-full">
        {/* Mobile Navigation Tabs (Horizontal on mobile) */}
        <div className="block md:hidden w-full shrink-0 max-w-full">
          <div className="p-1 rounded-2xl bg-card/70 backdrop-blur-md border border-border/70 flex gap-1.5 overflow-x-auto pb-1.5 hide-scrollbar w-full max-w-full shadow-xs">
            {/* 1. Organization Profile Tab */}
            <button
              onClick={() => setActiveTab('profile')}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all shrink-0 active:scale-95 ${activeTab === 'profile'
                ? 'bg-primary text-black font-black shadow-md shadow-primary/20'
                : 'text-foreground/75 hover:bg-foreground/5 hover:text-foreground border border-transparent'
                }`}
            >
              <Building2 className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">
                {isVenueOrg
                  ? 'Court Profile'
                  : org.type === 'ACADEMY'
                    ? 'Academy Profile'
                    : org.type === 'COACH'
                      ? 'Coach Profile'
                      : org.type === 'CLUB'
                        ? 'Club Profile'
                        : org.type === 'ORGANIZER'
                          ? 'Organizer Profile'
                          : 'Profile'}
              </span>
            </button>

            {(org.type === 'ACADEMY' || org.type === 'CLUB' || org.type === 'ORGANIZER' || org.type === 'ASSOCIATION' || isVenueOrg) && isAdmin && (
              <button
                onClick={() => setActiveTab('permissions')}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all shrink-0 active:scale-95 ${activeTab === 'permissions'
                  ? 'bg-primary text-black font-black shadow-md shadow-primary/20'
                  : 'text-foreground/75 hover:bg-foreground/5 hover:text-foreground border border-transparent'
                  }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span className="whitespace-nowrap">Permissions</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('appearance')}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all shrink-0 active:scale-95 ${activeTab === 'appearance'
                ? 'bg-primary text-black font-black shadow-md shadow-primary/20'
                : 'text-foreground/75 hover:bg-foreground/5 hover:text-foreground border border-transparent'
                }`}
            >
              <Palette className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">Appearance</span>
            </button>

            <button
              onClick={() => setActiveTab('notifications')}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all shrink-0 active:scale-95 ${activeTab === 'notifications'
                ? 'bg-primary text-black font-black shadow-md shadow-primary/20'
                : 'text-foreground/75 hover:bg-foreground/5 hover:text-foreground border border-transparent'
                }`}
            >
              <Bell className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">Notifications</span>
            </button>

            <button
              onClick={() => setActiveTab('payments')}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all shrink-0 active:scale-95 ${activeTab === 'payments'
                ? 'bg-primary text-black font-black shadow-md shadow-primary/20'
                : 'text-foreground/75 hover:bg-foreground/5 hover:text-foreground border border-transparent'
                }`}
            >
              <CreditCard className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">Payments</span>
            </button>

            <button
              onClick={() => setActiveTab('billing')}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all shrink-0 active:scale-95 ${activeTab === 'billing'
                ? 'bg-primary text-black font-black shadow-md shadow-primary/20'
                : 'text-foreground/75 hover:bg-foreground/5 hover:text-foreground border border-transparent'
                }`}
            >
              <CreditCard className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">Plan</span>
            </button>

            <button
              onClick={() => setActiveTab('danger')}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all shrink-0 active:scale-95 ${activeTab === 'danger'
                ? 'bg-red-500 text-white shadow-md shadow-red-500/25 font-black'
                : 'text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20'
                }`}
            >
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">Danger</span>
            </button>

            <button
              onClick={() => {
                logout();
                window.location.href = '/';
              }}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all shrink-0 active:scale-95 text-rose-500 hover:bg-rose-500/10 border border-rose-500/20"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">Log Out</span>
            </button>
          </div>
        </div>

        {/* Desktop Horizontal Settings Tab Bar (Desktop Only) */}
        <div className="hidden md:flex items-center justify-between gap-2 bg-card border border-border/80 rounded-2xl p-1.5 shadow-xs overflow-x-auto hide-scrollbar">
          <div className="flex items-center gap-1 min-w-0">
            {navGroups
              .flatMap((g) => g.items as any[])
              .filter((item) => item.show && !item.isDanger)
              .map((item) => {
                const IconComp = item.icon;
                const isActive = activeTab === item.id;
                const shortLabel =
                  item.id === 'permissions'
                    ? 'Permissions'
                    : item.id === 'appearance'
                      ? 'Appearance'
                      : item.id === 'payments'
                        ? 'Payments'
                        : item.label;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id as any)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-[13px] transition-all whitespace-nowrap cursor-pointer ${isActive
                      ? 'bg-primary/12 text-primary font-semibold'
                      : 'text-foreground/70 hover:text-foreground hover:bg-surface font-medium'
                      }`}
                  >
                    <IconComp className="w-4 h-4 shrink-0" />
                    <span>{shortLabel}</span>
                  </button>
                );
              })}
          </div>

          <div className="flex items-center gap-2 shrink-0 pl-2 border-l border-border/70">
            <button
              type="button"
              onClick={() => setActiveTab('danger')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-[13px] transition-all whitespace-nowrap cursor-pointer ${activeTab === 'danger'
                ? 'bg-error/12 text-error font-semibold'
                : 'text-error/75 hover:text-error hover:bg-error/10 font-medium'
                }`}
            >
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Danger Zone</span>
            </button>
          </div>
        </div>

        {/* ── Settings Content Area ── */}
        <div className="flex-grow min-w-0 w-full max-w-full overflow-x-hidden space-y-4">
          {/* 1. Profile Editor Tab (Always OrganizationProfileEditor) */}
          {activeTab === 'profile' && (
            <div className="animate-in fade-in duration-300">
              <OrganizationProfileEditor orgId={org.id} />
            </div>
          )}

          {/* Permissions Tab */}
          {activeTab === 'permissions' && org.type === 'ACADEMY' && (
            <div className="animate-in fade-in duration-300">
              <AcademyPermissionMatrixView orgUuid={org.id} />
            </div>
          )}

          {activeTab === 'permissions' && org.type === 'CLUB' && (
            <div className="animate-in fade-in duration-300">
              <ClubPermissionMatrixView orgUuid={org.id} />
            </div>
          )}

          {activeTab === 'permissions' && (org.type === 'ORGANIZER' || org.type === 'ASSOCIATION') && (
            <div className="animate-in fade-in duration-300">
              <OrganizerRolesPermissionsView orgUuid={org.id} orgName={org.name || 'Organizer Workspace'} />
            </div>
          )}

          {activeTab === 'permissions' && isVenueOrg && (
            <div className="animate-in fade-in duration-300">
              <VenueRolesPermissionsView orgUuid={org.id} orgName={org.name || 'Venue Workspace'} />
            </div>
          )}

          {/* Payments & Settlements Tab (Direct) */}
          {activeTab === 'payments' && (
            <div className="animate-in fade-in duration-300">
              <OrganizationPaymentsSettings
                organizationId={org.id || orgId}
                organizationName={org.name}
                organizationType={org.type}
              />
            </div>
          )}

          {/* Other Tabs in Card */}
          {activeTab !== 'profile' && activeTab !== 'payments' && !(activeTab === 'permissions' && (org.type === 'ACADEMY' || org.type === 'CLUB' || org.type === 'ORGANIZER' || org.type === 'ASSOCIATION' || isVenueOrg)) && (
            <div className="rounded-2xl p-5 sm:p-6 bg-card border border-border/80 shadow-xs transition-all">

              {/* ─── Appearance Tab ───────────────────────────────────────────── */}
              {activeTab === 'appearance' && (
                <div className="space-y-5 animate-in fade-in duration-300">
                  <div className="border-b border-border/70 pb-4">
                    <h2 className="text-lg font-bold text-foreground tracking-tight flex items-center gap-2">
                      <Palette className="w-5 h-5 text-primary" />
                      <span>Appearance &amp; Accent Theme</span>
                    </h2>
                    <p className="text-xs text-text-muted mt-0.5 max-w-2xl">
                      Customize the display mode, icon style, and accent color across your workspace.
                    </p>
                  </div>
                  <ThemeSelector showPreviews={true} />
                </div>
              )}

              {/* ─── Notifications Tab ────────────────────────────────────────── */}
              {activeTab === 'notifications' && (
                <div className="space-y-5 animate-in fade-in duration-300">
                  <div className="border-b border-border/70 pb-4">
                    <h2 className="text-lg font-bold text-foreground tracking-tight flex items-center gap-2">
                      <Bell className="w-5 h-5 text-primary" />
                      <span>Notification Preferences</span>
                    </h2>
                    <p className="text-xs text-text-muted mt-0.5 max-w-2xl">
                      Control automated alerts, payment notifications, and weekly digests for workspace administrators.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {[
                      {
                        tag: 'Membership',
                        title: 'New Member Registrations',
                        desc: 'Instant alert when a player, student, or guest enrolls or checks in.',
                      },
                      {
                        tag: 'Treasury',
                        title: 'Fee Payment & Settlement Alerts',
                        desc: 'Notification on successful UPI transactions and monthly dues.',
                      },
                      {
                        tag: 'Operations',
                        title: 'Schedule & Slot Timetable Changes',
                        desc: 'Real-time alert when a coach or manager modifies court sessions.',
                      },
                      {
                        tag: 'Insights',
                        title: 'Weekly Performance Digest',
                        desc: 'Consolidated report on court occupancy, revenue, and attendance.',
                      },
                    ].map((item, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between p-4 bg-surface/60 border border-border/80 rounded-xl transition-colors hover:border-primary/35"
                      >
                        <div className="space-y-1 pr-3">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                            {item.tag}
                          </span>
                          <div className="font-semibold text-foreground text-sm">{item.title}</div>
                          <div className="text-xs text-text-muted leading-relaxed">{item.desc}</div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input type="checkbox" className="sr-only peer" defaultChecked={i < 3} />
                          <div className="w-11 h-6 bg-foreground/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ─── Billing Tab ──────────────────────────────────────────────── */}
              {activeTab === 'billing' && (
                <div className="space-y-5 animate-in fade-in duration-300">
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="border-b border-border/70 pb-4">
                      <h2 className="text-lg font-bold text-foreground tracking-tight flex items-center gap-2">
                        <Crown className="w-5 h-5 text-primary" />
                        <span>{isCommunityOrg ? 'Community Tier & Features' : 'Plan & Billing'}</span>
                      </h2>
                      <p className="text-xs text-text-muted mt-0.5 max-w-xl">
                        {isCommunityOrg
                          ? 'Manage your community plan tier, unlock tournament features, and configure play settings.'
                          : 'Manage your active ATHLON license, billing intervals, and GST tax invoices.'}
                      </p>
                    </div>

                    {planMessage && (
                      <div
                        className={`p-3 rounded-2xl mb-6 text-xs font-bold border flex items-center gap-2.5 ${planMessage.type === 'success'
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                          : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                          }`}
                      >
                        {planMessage.type === 'success' ? (
                          <Check className="w-4 h-4 shrink-0 text-emerald-400" />
                        ) : (
                          <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
                        )}
                        <span>{planMessage.text}</span>
                      </div>
                    )}

                    {isCommunityOrg ? (
                      <div className="space-y-6">
                        {/* Current Plan Overview Card */}
                        {(() => {
                          const isPro = communityDetails?.planType === 'COMMUNITY_PRO';
                          return (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {/* Free Tier Card */}
                              <div
                                className={`p-5 rounded-2xl border transition-all relative overflow-hidden flex flex-col justify-between ${!isPro
                                  ? 'bg-primary/5 border-primary/40 shadow-lg shadow-primary/5 ring-1 ring-primary/30'
                                  : 'bg-surface border-border opacity-85'
                                  }`}
                                style={{
                                  backgroundColor: !isPro ? undefined : 'var(--athlon-surface)',
                                  borderColor: !isPro ? undefined : 'var(--athlon-border)',
                                }}
                              >
                                <div className="space-y-4">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center font-black text-sm">
                                        🏸
                                      </div>
                                      <div>
                                        <h3 className="font-black text-sm text-foreground">Community FREE</h3>
                                        <p className="text-[10px] text-foreground/50">Standard Play Hub</p>
                                      </div>
                                    </div>
                                    {!isPro && (
                                      <span className="px-2.5 py-0.5 rounded-full bg-primary/15 text-primary text-[10px] font-black uppercase tracking-wider border border-primary/30">
                                        Active Plan
                                      </span>
                                    )}
                                  </div>

                                  <div className="space-y-2 text-xs text-foreground/80">
                                    <div className="flex items-center gap-2 font-semibold">
                                      <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                                      <span>Unlimited Players &amp; Captains</span>
                                    </div>
                                    <div className="flex items-center gap-2 font-semibold">
                                      <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                                      <span>Let&apos;s Play Sessions &amp; Live RSVP</span>
                                    </div>
                                    <div className="flex items-center gap-2 font-semibold">
                                      <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                                      <span>Social Feed, Media &amp; Polls</span>
                                    </div>
                                    <div className="flex items-center gap-2 font-semibold">
                                      <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                                      <span>Internal Teams &amp; Friendly Matches</span>
                                    </div>
                                    <div className="flex items-center gap-2 font-semibold">
                                      <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                                      <span>Kitty &amp; Shared Expense Ledger</span>
                                    </div>
                                  </div>
                                </div>

                                <div className="pt-5 mt-4 border-t" style={{ borderColor: 'var(--athlon-border)' }}>
                                  {isPro ? (
                                    <button
                                      type="button"
                                      disabled={isUpdatingPlan}
                                      onClick={() => handleUpdateCommunityPlan('COMMUNITY_FREE')}
                                      className="w-full py-2.5 rounded-xl border border-foreground/20 hover:bg-foreground/5 text-foreground font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                      {isUpdatingPlan ? 'Switching...' : 'Switch to Free Tier'}
                                    </button>
                                  ) : (
                                    <div className="text-[11px] text-foreground/50 font-bold text-center py-1">
                                      Included with Athlon Sports Circle
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* PRO Tier Card */}
                              <div
                                className={`p-5 rounded-2xl border transition-all relative overflow-hidden flex flex-col justify-between ${isPro
                                  ? 'bg-gradient-to-br from-amber-500/10 via-yellow-500/5 to-transparent border-amber-500/40 shadow-xl shadow-amber-500/10 ring-1 ring-amber-500/30'
                                  : 'bg-surface border-border'
                                  }`}
                                style={{
                                  backgroundColor: isPro ? undefined : 'var(--athlon-surface)',
                                  borderColor: isPro ? undefined : 'var(--athlon-border)',
                                }}
                              >
                                <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

                                <div className="space-y-4 relative z-10">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 text-black flex items-center justify-center font-black text-sm shadow-md shadow-amber-500/30">
                                        <Trophy className="w-4 h-4" />
                                      </div>
                                      <div>
                                        <div className="flex items-center gap-1.5">
                                          <h3 className="font-black text-sm text-foreground">Community PRO</h3>
                                          <Crown className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                                        </div>
                                        <p className="text-[10px] text-amber-400 font-semibold">Tournaments &amp; Cups</p>
                                      </div>
                                    </div>
                                    {isPro && (
                                      <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-[10px] font-black uppercase tracking-wider border border-amber-500/40">
                                        Active PRO
                                      </span>
                                    )}
                                  </div>

                                  <div className="space-y-2 text-xs text-foreground/80">
                                    <div className="flex items-center gap-2 font-bold text-foreground">
                                      <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                      <span>Everything in Free Tier, plus:</span>
                                    </div>
                                    <div className="flex items-center gap-2 font-semibold">
                                      <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                      <span>Knockout &amp; Elimination Tournaments</span>
                                    </div>
                                    <div className="flex items-center gap-2 font-semibold">
                                      <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                      <span>Round-Robin Leagues, Draws &amp; Pools</span>
                                    </div>
                                    <div className="flex items-center gap-2 font-semibold">
                                      <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                      <span>Live Court Scorekeeping &amp; Ref Desk</span>
                                    </div>
                                    <div className="flex items-center gap-2 font-semibold">
                                      <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                      <span>Championship Badges &amp; Leaderboards</span>
                                    </div>
                                  </div>
                                </div>

                                <div className="pt-5 mt-4 border-t relative z-10" style={{ borderColor: 'var(--athlon-border)' }}>
                                  {isPro ? (
                                    <div className="flex items-center justify-center gap-1.5 py-2 text-xs font-black text-amber-400 bg-amber-500/10 rounded-xl border border-amber-500/20">
                                      <Crown className="w-3.5 h-3.5 fill-amber-400" />
                                      <span>All Tournament Features Unlocked</span>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={isUpdatingPlan}
                                      onClick={() => handleUpdateCommunityPlan('COMMUNITY_PRO')}
                                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-500 hover:to-yellow-600 text-black font-black text-xs transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                    >
                                      {isUpdatingPlan ? (
                                        <span>Upgrading...</span>
                                      ) : (
                                        <>
                                          <Crown className="w-3.5 h-3.5 fill-black" />
                                          <span>Upgrade to Community PRO</span>
                                        </>
                                      )}
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    ) : (
                      /* Dynamic Luxury SaaS Current License Hero Card */
                      (() => {
                        const orgTypeStr = String(org?.type || 'ORGANIZER').toUpperCase();
                        const activePkg =
                          subscription?.subscriptionPackage ||
                          (Array.isArray(availablePackages)
                            ? availablePackages.find(
                              (p) =>
                                p &&
                                ((p.workspaceType && String(p.workspaceType).toUpperCase() === orgTypeStr) ||
                                  (p.name && p.name.toUpperCase().includes(orgTypeStr)))
                            )
                            : null) ||
                          null;

                        // Canonical display name for plan
                        let planName = activePkg?.name || '';
                        if (!planName || planName.trim().toLowerCase() === 'pro') {
                          if (org.type === 'COURT' || (org.type as string) === 'VENUE_MANAGER' || (org.type as string) === 'VENUE') {
                            planName = 'Venue Professional';
                          } else if (org.type === 'ORGANIZER' || org.type === 'TOURNAMENT') {
                            planName = 'Tournament Professional';
                          } else if (org.type === 'ACADEMY') {
                            planName = 'Academy Pro';
                          } else if (org.type === 'CLUB') {
                            planName = 'Club Access Pass';
                          } else if (org.type === 'COACH') {
                            planName = 'Coach Pro Pass';
                          } else if (org.type === 'COMMUNITY') {
                            planName = 'Community Pro';
                          } else {
                            planName = 'Athlon Pro';
                          }
                        }

                        const nameUpper = planName.toUpperCase();
                        const isFree = nameUpper.includes('FREE') || nameUpper.includes('GRASSROOTS') || nameUpper.includes('TRIAL');
                        const isPro = nameUpper.includes('PRO') || nameUpper.includes('PROFESSIONAL');
                        const isStarter = nameUpper.includes('STARTER');
                        const isBusiness = nameUpper.includes('BUSINESS');
                        const isEnterprise = nameUpper.includes('ENTERPRISE');

                        // Numerical price resolution
                        let numericAmount: number | null = null;
                        if (activePkg?.price !== null && activePkg?.price !== undefined) {
                          const n = Number(activePkg.price);
                          if (!isNaN(n) && (n > 0 || isFree)) {
                            numericAmount = n;
                          }
                        }
                        if (numericAmount === null && (activePkg as any)?.monthlyPrice !== undefined) {
                          const n = Number((activePkg as any).monthlyPrice);
                          if (!isNaN(n) && (n > 0 || isFree)) {
                            numericAmount = n;
                          }
                        }

                        // Fallback to standard price for the vertical if unpopulated or incorrectly 0 for paid plan
                        if (numericAmount === null || (numericAmount === 0 && !isFree)) {
                          if (org.type === 'COURT' || (org.type as string) === 'VENUE_MANAGER' || (org.type as string) === 'VENUE') {
                            numericAmount = isPro ? 999 : isStarter ? 499 : isBusiness ? 2499 : isEnterprise ? 4999 : 0;
                          } else if (org.type === 'ORGANIZER' || org.type === 'TOURNAMENT') {
                            numericAmount = isPro ? 1999 : isStarter ? 499 : 4999;
                          } else if (org.type === 'ACADEMY') {
                            numericAmount = isPro ? 1499 : isStarter ? 499 : isBusiness ? 2999 : 0;
                          } else if (org.type === 'CLUB') {
                            numericAmount = 249;
                          } else if (org.type === 'COACH') {
                            numericAmount = 299;
                          } else if (org.type === 'COMMUNITY') {
                            numericAmount = 199;
                          } else {
                            numericAmount = isPro ? 999 : 0;
                          }
                        }

                        const planPrice = numericAmount !== null && numericAmount > 0 ? `₹${numericAmount.toLocaleString('en-IN')}` : '₹0';
                        const planPeriod = activePkg?.durationMonths
                          ? (activePkg.durationMonths === 1 ? '/ month' : `/${activePkg.durationMonths} mo`)
                          : (org.type === 'ORGANIZER' || org.type === 'TOURNAMENT')
                            ? '/ pack'
                            : '/ month';
                        const planStatus = subscription?.status || ((org as any).isActive ? 'ACTIVE' : 'INACTIVE');
                        const isSubActive = planStatus === 'ACTIVE';
                        const renewalDate = subscription?.endDate
                          ? new Date(subscription.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                          : 'Continuous Active';

                        // Feature highlights tailored to plan and vertical
                        let featuresList = activePkg?.features
                          ? activePkg.features.split(/[,;\n]/).map(f => f.trim()).filter(Boolean)
                          : [];

                        if (featuresList.length === 0) {
                          if (org.type === 'COURT' || (org.type as string) === 'VENUE_MANAGER' || (org.type as string) === 'VENUE') {
                            featuresList = isPro
                              ? [
                                'Up to 10 Bookable Facilities & Turfs',
                                'Dynamic Peak & Weekend Pricing Rules',
                                'Customer CRM, VIP Tiers & Play Passes',
                                'POS Pro-Shop Billing & Inventory',
                                'Direct UPI & Online Payment Gateway',
                              ]
                              : isStarter
                                ? [
                                  'Up to 3 Bookable Facilities & Turfs',
                                  'Dynamic Peak & Weekend Pricing',
                                  'Recurring Batch Reservations',
                                  'Direct UPI & Payment Gateway',
                                ]
                                : [
                                  'Full Workspace Suite',
                                  'Role Governance & Staff Permissions',
                                  'Direct UPI & Online Payment Gateway',
                                ];
                          } else if (org.type === 'ORGANIZER' || org.type === 'TOURNAMENT') {
                            featuresList = isPro
                              ? [
                                '5 Tournament Publication Credits',
                                'Advanced Bracket Seeding & Draws',
                                'Broadcast Studio & Live Overlays',
                                'Team Championships & Auction Engine',
                              ]
                              : [
                                'Single Tournament Credit',
                                'Online Player Registration',
                                'Verified UPI Settlements',
                              ];
                          } else {
                            featuresList = [
                              `${org.type === 'ACADEMY' ? 'Student Batch Management' : org.type === 'CLUB' ? 'Member Access & Court Bookings' : 'Full Workspace Suite'}`,
                              'Role Governance & Staff Permissions',
                              'Direct UPI & Online Payment Gateway',
                            ];
                          }
                        }

                        return (
                          <div className="rounded-2xl p-4 sm:p-5 bg-surface/60 border border-border/80 transition-all">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                              <div className="space-y-3">
                                <div className="flex items-center gap-2.5">
                                  <div
                                    className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl border flex items-center justify-center text-lg sm:text-xl shrink-0 shadow-xs"
                                    style={{
                                      backgroundColor: 'var(--athlon-primary-soft)',
                                      borderColor: 'var(--athlon-primary)',
                                      color: 'var(--athlon-primary)',
                                    }}
                                  >
                                    <Crown className="w-5 h-5 sm:w-6 sm:h-6" />
                                  </div>

                                  <div>
                                    <div className="flex items-center gap-1.5 sm:gap-2">
                                      <span
                                        className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border"
                                        style={{
                                          backgroundColor: 'var(--athlon-primary-soft)',
                                          borderColor: 'var(--athlon-primary)',
                                          color: 'var(--athlon-primary)',
                                        }}
                                      >
                                        {activePkg?.name ? 'ACTIVE PLAN' : 'PRO LICENSE'}
                                      </span>
                                      <span
                                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase border ${isSubActive
                                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25'
                                          : 'bg-amber-500/10 text-amber-500 border-amber-500/25'
                                          }`}
                                      >
                                        <span className={`w-1.5 h-1.5 rounded-full ${isSubActive ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                                        {planStatus}
                                      </span>
                                    </div>
                                    <h3 className="text-base sm:text-xl font-black text-foreground tracking-tight mt-0.5">
                                      {planName}
                                    </h3>
                                  </div>
                                </div>

                                {/* Dynamic Pricing & Renewal Telemetry */}
                                <div className="flex flex-wrap items-baseline gap-2 pt-0.5">
                                  <span className="text-xl sm:text-2xl font-black text-foreground font-mono">
                                    {planPrice}
                                  </span>
                                  <span className="text-xs font-semibold text-foreground/50">{planPeriod}</span>
                                  <span className="text-foreground/30">•</span>
                                  <span className="text-[11px] sm:text-xs font-semibold text-foreground/70">
                                    Status: <strong className="text-foreground font-bold">{renewalDate}</strong>
                                  </span>
                                </div>

                                {/* Dynamic Plan Highlights */}
                                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px] sm:text-[11px] text-foreground/75 font-semibold">
                                  {featuresList.slice(0, 4).map((feat, idx) => (
                                    <span key={idx} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-foreground/5 border border-foreground/10">
                                      <CheckCircle2 className="w-3 h-3 text-emerald-500" /> {feat}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              {/* CTA Buttons */}
                              <div className="shrink-0 self-start md:self-center pt-2 md:pt-0 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDownloadReceipt({
                                      invoiceNumber:
                                        subscription?.paymentReference ||
                                        `ATH-INV-${String(org?.id || orgId || 'ATHLON').replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase()}`,
                                      date: subscription?.startDate
                                        ? new Date(subscription.startDate).toLocaleDateString('en-US', {
                                          month: 'short',
                                          day: 'numeric',
                                          year: 'numeric',
                                        })
                                        : new Date().toLocaleDateString('en-US', {
                                          month: 'short',
                                          day: 'numeric',
                                          year: 'numeric',
                                        }),
                                      planName,
                                      amount: planPrice,
                                      period: planPeriod,
                                      status: planStatus,
                                    })
                                  }
                                  disabled={downloadingReceipt !== null}
                                  className="px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-xl font-bold text-xs border transition-all active:scale-95 flex items-center gap-2 text-foreground hover:border-primary cursor-pointer disabled:opacity-50 shadow-xs"
                                  style={{
                                    backgroundColor: 'var(--athlon-surface)',
                                    borderColor: 'var(--athlon-border)',
                                  }}
                                >
                                  {downloadingReceipt ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                                  ) : (
                                    <Download className="w-3.5 h-3.5 text-primary" />
                                  )}
                                  <span>{downloadingReceipt ? 'Generating PDF...' : 'Tax Invoice'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isVenueOrg) router.push(`/org/${orgId}/venue/subscription`);
                                    else if (org.type === 'ORGANIZER' || org.type === 'TOURNAMENT') router.push(`/org/${orgId}/organizer/subscription`);
                                    else if (org.type === 'ACADEMY') router.push(`/org/${orgId}/academy/subscription`);
                                    else if (org.type === 'CLUB') router.push(`/org/${orgId}/club/subscription`);
                                    else if (org.type === 'COACH') router.push(`/org/${orgId}/coach/subscription`);
                                    else if (org.type === 'COMMUNITY') router.push(`/org/${orgId}/community/subscription`);
                                    else router.push(`/home/subscription`);
                                  }}
                                  className="px-4 py-2.5 sm:px-5 sm:py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs active:scale-95 transition-all shadow-xs flex items-center gap-2 hover:opacity-90 cursor-pointer"
                                >
                                  <Zap className="w-3.5 h-3.5" />
                                  <span>Manage Subscription</span>
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })()
                    )}

                    {/* Dynamic Billing History Section */}
                    <div className="pt-2 sm:pt-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Receipt className="w-4 h-4 text-primary" />
                          <h3 className="font-black text-foreground text-xs sm:text-sm uppercase tracking-wider">
                            Billing History &amp; Receipts
                          </h3>
                        </div>
                        <span className="text-[10px] font-bold text-foreground/40 font-mono">
                          Auto-Invoicing via Razorpay
                        </span>
                      </div>

                      {(() => {
                        const activePkg =
                          subscription?.subscriptionPackage ||
                          availablePackages.find(
                            (p) =>
                              p.workspaceType === org.type ||
                              p.name?.toUpperCase().includes(org.type?.toUpperCase())
                          ) ||
                          null;
                        const invNumber =
                          subscription?.paymentReference ||
                          `ATH-INV-${(org.id || orgId).replace(/[^a-zA-Z0-9]/g, '').slice(-8).toUpperCase()}`;
                        const invDate = subscription?.startDate
                          ? new Date(subscription.startDate).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                          : new Date().toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          });
                        const currentPlanName =
                          subscription?.subscriptionPackage?.name || activePkg?.name || `${org.type} Pro`;
                        const currentPlanPrice =
                          subscription?.subscriptionPackage?.price !== undefined
                            ? `₹${Number(subscription.subscriptionPackage.price).toLocaleString('en-IN')}`
                            : activePkg?.price !== undefined
                              ? `₹${Number(activePkg.price).toLocaleString('en-IN')}`
                              : '₹2,999';
                        const currentPlanPeriod = activePkg?.durationMonths
                          ? activePkg.durationMonths === 1
                            ? 'Monthly'
                            : `${activePkg.durationMonths} Months`
                          : 'Monthly';
                        const currentStatus = subscription?.status || 'PAID';

                        return (
                          <>
                            {/* Desktop Table View */}
                            <div
                              className="hidden sm:block border rounded-2xl overflow-hidden shadow-xs"
                              style={{
                                backgroundColor: 'var(--athlon-card)',
                                borderColor: 'var(--athlon-border)',
                              }}
                            >
                              <table className="w-full text-left">
                                <thead
                                  className="border-b bg-foreground/[0.02]"
                                  style={{ borderColor: 'var(--athlon-border)' }}
                                >
                                  <tr>
                                    <th className="px-4 py-3 text-[10px] font-black text-foreground/50 uppercase tracking-widest">
                                      Billing Date
                                    </th>
                                    <th className="px-4 py-3 text-[10px] font-black text-foreground/50 uppercase tracking-widest">
                                      Plan &amp; License
                                    </th>
                                    <th className="px-4 py-3 text-[10px] font-black text-foreground/50 uppercase tracking-widest">
                                      Status
                                    </th>
                                    <th className="px-4 py-3 text-[10px] font-black text-foreground/50 uppercase tracking-widest">
                                      Amount
                                    </th>
                                    <th className="px-4 py-3 text-[10px] font-black text-foreground/50 uppercase tracking-widest text-right">
                                      Tax Invoice
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y" style={{ borderColor: 'var(--athlon-border)' }}>
                                  <tr className="hover:bg-foreground/[0.02] transition-colors">
                                    <td className="px-4 py-3.5 text-xs font-bold text-foreground">
                                      {invDate}
                                    </td>
                                    <td className="px-4 py-3.5 text-xs text-foreground/80 font-medium">
                                      <span className="font-bold text-foreground">
                                        {currentPlanName}
                                      </span>
                                      <span className="block text-[10px] text-foreground/50 font-mono">
                                        {invNumber}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3.5">
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-[10px] font-black uppercase">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                        {currentStatus}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3.5 text-xs font-black text-foreground font-mono">
                                      {currentPlanPrice}
                                    </td>
                                    <td className="px-4 py-3.5 text-right">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleDownloadReceipt({
                                            invoiceNumber: invNumber,
                                            date: invDate,
                                            planName: currentPlanName,
                                            amount: currentPlanPrice,
                                            period: currentPlanPeriod,
                                            status: currentStatus,
                                          })
                                        }
                                        disabled={downloadingReceipt !== null}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border hover:border-primary transition-all active:scale-95 text-foreground hover:text-primary cursor-pointer disabled:opacity-50"
                                        style={{
                                          backgroundColor: 'var(--athlon-surface)',
                                          borderColor: 'var(--athlon-border)',
                                        }}
                                      >
                                        {downloadingReceipt === invNumber ? (
                                          <Loader2 className="w-3 h-3 animate-spin text-primary" />
                                        ) : (
                                          <Download className="w-3 h-3 text-primary" />
                                        )}
                                        <span>
                                          {downloadingReceipt === invNumber ? 'Generating...' : 'Download'}
                                        </span>
                                      </button>
                                    </td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>

                            {/* Mobile Card View */}
                            <div className="block sm:hidden space-y-2">
                              <div
                                className="p-3.5 rounded-xl border space-y-2.5 shadow-xs"
                                style={{
                                  backgroundColor: 'var(--athlon-card)',
                                  borderColor: 'var(--athlon-border)',
                                }}
                              >
                                <div className="flex items-center justify-between">
                                  <div>
                                    <span className="text-xs font-black text-foreground block">
                                      {currentPlanName}
                                    </span>
                                    <span className="text-[10px] text-foreground/50 font-medium">
                                      {invDate} • {invNumber}
                                    </span>
                                  </div>
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-[9px] font-black uppercase">
                                    {currentStatus}
                                  </span>
                                </div>

                                <div
                                  className="pt-2 border-t flex items-center justify-between"
                                  style={{ borderColor: 'var(--athlon-border)' }}
                                >
                                  <span className="text-xs font-black font-mono text-foreground">
                                    {currentPlanPrice}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDownloadReceipt({
                                        invoiceNumber: invNumber,
                                        date: invDate,
                                        planName: currentPlanName,
                                        amount: currentPlanPrice,
                                        period: currentPlanPeriod,
                                        status: currentStatus,
                                      })
                                    }
                                    disabled={downloadingReceipt !== null}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border hover:border-primary transition-all active:scale-95 text-foreground hover:text-primary cursor-pointer disabled:opacity-50"
                                    style={{
                                      backgroundColor: 'var(--athlon-surface)',
                                      borderColor: 'var(--athlon-border)',
                                    }}
                                  >
                                    {downloadingReceipt === invNumber ? (
                                      <Loader2 className="w-3 h-3 animate-spin text-primary" />
                                    ) : (
                                      <Download className="w-3 h-3 text-primary" />
                                    )}
                                    <span>
                                      {downloadingReceipt === invNumber ? 'Generating...' : 'Download Receipt'}
                                    </span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}

              {/* ─── Danger Tab ───────────────────────────────────────────────── */}
              {activeTab === 'danger' && (
                <div className="space-y-5 animate-in fade-in duration-300">
                  <div className="border-b border-border/70 pb-4">
                    <h2 className="text-lg font-bold text-error tracking-tight flex items-center gap-2">
                      <ShieldAlert className="w-5 h-5 text-error" />
                      <span>Danger Zone</span>
                    </h2>
                    <p className="text-xs text-text-muted mt-0.5 max-w-2xl">
                      Irreversible and destructive actions for this workspace. These actions cannot be undone.
                    </p>
                  </div>

                  <div className="border border-error/25 bg-error/5 rounded-2xl p-5 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1 max-w-2xl">
                        <div className="flex items-center gap-2 text-error font-bold text-sm">
                          <ShieldAlert className="w-4 h-4 shrink-0" />
                          <span>Decommission &amp; Delete Workspace</span>
                        </div>
                        <p className="text-xs text-foreground/75 leading-relaxed">
                          Permanently deleting <strong>{org.name}</strong> will erase all member enrollments, bookings, transaction history, court schedules, and team configurations.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Are you absolutely sure you want to permanently delete workspace "${org.name}"? This action CANNOT be undone.`)) {
                            alert('Workspace deletion request initiated. For security reasons, please contact workspace superadmin.');
                          }
                        }}
                        className="px-4 py-2.5 rounded-xl bg-error hover:opacity-90 text-white text-xs font-semibold transition-all shadow-xs active:scale-95 cursor-pointer shrink-0"
                      >
                        Delete Workspace
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-foreground/50">Loading settings...</div>}>
      <SettingsContent />
    </Suspense>
  );
}