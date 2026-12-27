'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  Trophy,
  Bell,
  User,
  LogOut,
  Radio,
  Layers,
  Building2,
  GraduationCap,
  ShoppingBag,
  ChevronDown,
  TicketCheck,
  ClipboardList,
  Settings,
  Plus,
  Briefcase,
  ArrowUpRight,
} from 'lucide-react';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { useWorkspaceStore } from '@/lib/store/useWorkspaceStore';
import { useAppModeStore } from '@/lib/store/useAppModeStore';
import { AthlonLogo } from '@/components/common/AthlonLogo';

export function ConsumerDesktopNavbar() {
  const pathname = usePathname() || '';
  const router = useRouter();
  const { logout } = useAuthStore();
  const { personalProfile, organizations, setActiveWorkspace } = useWorkspaceStore();
  const { marketActive, isConfigLoaded, fetchModuleConfig } = useAppModeStore();

  const [openMenu, setOpenMenu] = useState<'workspaces' | 'profile' | null>(null);
  const navDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchModuleConfig();
  }, [fetchModuleConfig]);

  useEffect(() => {
    setOpenMenu(null);
  }, [pathname]);

  useEffect(() => {
    if (!openMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (navDropdownRef.current && !navDropdownRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openMenu]);

  const topNavLinks = [
    { name: 'Home', href: '/home', icon: Home, match: (p: string) => p === '/home' },
    {
      name: 'Venues',
      href: '/venues',
      icon: Building2,
      match: (p: string) => p.startsWith('/venues') || p.startsWith('/home/venues'),
    },
    {
      name: 'Academies',
      href: '/academies',
      icon: GraduationCap,
      match: (p: string) => p.startsWith('/academies'),
    },
    {
      name: 'Tournaments',
      href: '/home/tournaments',
      icon: Trophy,
      match: (p: string) => p.startsWith('/home/tournaments') || p.startsWith('/tournaments'),
    },
    {
      name: 'Live Scores',
      href: '/home/live-score',
      icon: Radio,
      isLive: true,
      match: (p: string) => p.startsWith('/home/live-score') || p.startsWith('/live-score'),
    },
    ...(isConfigLoaded && marketActive
      ? [{ name: 'Store', href: '/market', icon: ShoppingBag, match: (p: string) => p.startsWith('/market') }]
      : []),
  ];

  const handleOpenWorkspace = (orgId: string) => {
    setOpenMenu(null);
    setActiveWorkspace(orgId);
    router.push(`/org/${orgId}/dashboard`);
  };

  return (
    <header className="hidden md:block sticky top-0 shrink-0 z-50 w-full border-b border-border/70 bg-background/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 h-[76px] flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link href="/home" className="flex items-center shrink-0">
          <AthlonLogo height={96} className="-my-2" />
        </Link>

        {/* Center Navigation Capsule */}
        <nav className="flex items-center gap-1 p-1 rounded-2xl bg-card/85 border border-border/80 shadow-xs">
          {topNavLinks.map((item) => {
            const Icon = item.icon;
            const active = item.match(pathname);
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`px-3.5 py-2 rounded-xl text-[13px] transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  active
                    ? 'bg-primary text-primary-foreground font-bold shadow-xs'
                    : 'text-foreground/75 hover:text-foreground hover:bg-surface font-semibold'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.name}</span>
                {item.isLive && !active && (
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Utility Cluster: Workspaces + Alerts + Profile Menu */}
        <div ref={navDropdownRef} className="flex items-center gap-2 shrink-0 relative">
          {/* Workspaces Dropdown (or Launch Workspace CTA) */}
          {organizations && organizations.length > 0 ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'workspaces' ? null : 'workspaces')}
                className={`h-10 px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  openMenu === 'workspaces'
                    ? 'bg-primary/12 border-primary/40 text-primary'
                    : 'bg-card border-border/80 text-foreground/85 hover:border-primary/40 hover:text-foreground'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5 text-primary" />
                <span>Workspaces</span>
                <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform ${openMenu === 'workspaces' ? 'rotate-180' : ''}`} />
              </button>

              {openMenu === 'workspaces' && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-card border border-border/80 shadow-xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                    Your Organization Workspaces
                  </div>
                  <div className="space-y-1 max-h-64 overflow-y-auto">
                    {organizations.map((org) => (
                      <button
                        key={org.id}
                        type="button"
                        onClick={() => handleOpenWorkspace(org.id)}
                        className="w-full px-2.5 py-2 rounded-xl text-left hover:bg-surface transition-colors flex items-center justify-between gap-2 group cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-foreground group-hover:text-primary truncate">
                            {org.name}
                          </div>
                          <div className="text-[10px] font-medium text-text-muted uppercase tracking-wide">
                            {org.type}
                          </div>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-text-muted group-hover:text-primary shrink-0" />
                      </button>
                    ))}
                  </div>
                  <div className="pt-1.5 mt-1.5 border-t border-border/70">
                    <Link
                      href="/setup-workspace"
                      onClick={() => setOpenMenu(null)}
                      className="w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-primary hover:bg-primary/10 transition-colors flex items-center gap-2"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Create New Workspace</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/setup-workspace"
              className="h-10 px-3.5 rounded-xl bg-card border border-border/80 hover:border-primary/40 text-xs font-semibold text-foreground/85 hover:text-primary inline-flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-primary" />
              <span>Create Workspace</span>
            </Link>
          )}

          {/* Notifications Bell */}
          <Link
            href="/home/notifications"
            title="Alerts & Notifications"
            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors ${
              pathname === '/home/notifications'
                ? 'bg-primary/12 border-primary/40 text-primary'
                : 'bg-card border-border/80 text-foreground/75 hover:text-foreground hover:border-primary/40'
            }`}
          >
            <Bell className="w-4 h-4" />
          </Link>

          {/* Profile Menu Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'profile' ? null : 'profile')}
              className={`h-10 pl-1.5 pr-3 rounded-xl border inline-flex items-center gap-2 transition-colors cursor-pointer ${
                openMenu === 'profile'
                  ? 'bg-primary/12 border-primary/40'
                  : 'bg-card border-border/80 hover:border-primary/40'
              }`}
            >
              <div className="w-7 h-7 rounded-lg overflow-hidden bg-surface flex items-center justify-center shrink-0">
                {personalProfile?.avatar ? (
                  <img
                    src={personalProfile.avatar}
                    alt={personalProfile.name || 'Profile'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs font-bold text-primary">
                    {(personalProfile?.name || 'A').charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <span className="text-xs font-semibold text-foreground max-w-[96px] truncate">
                {personalProfile?.name || 'Athlete'}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-text-muted transition-transform ${openMenu === 'profile' ? 'rotate-180' : ''}`} />
            </button>

            {openMenu === 'profile' && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-card border border-border/80 shadow-xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-2.5 py-2 border-b border-border/70 mb-1">
                  <div className="text-xs font-bold text-foreground truncate">
                    {personalProfile?.name || 'Athlete'}
                  </div>
                  <div className="text-[11px] text-text-muted">Personal Account</div>
                </div>

                <div className="space-y-0.5">
                  {[
                    { label: 'My Matches', href: '/home/matches', icon: Layers },
                    { label: 'My Bookings', href: '/home/bookings', icon: TicketCheck },
                    { label: 'Registered Events', href: '/home/registered', icon: ClipboardList },
                    { label: 'My Profile', href: '/profile', icon: User },
                    { label: 'Settings', href: '/settings', icon: Settings },
                  ].map((entry) => {
                    const EntryIcon = entry.icon;
                    return (
                      <Link
                        key={entry.href}
                        href={entry.href}
                        onClick={() => setOpenMenu(null)}
                        className={`w-full px-2.5 py-2 rounded-xl text-xs font-medium flex items-center gap-2.5 transition-colors ${
                          pathname === entry.href
                            ? 'bg-primary/12 text-primary font-semibold'
                            : 'text-foreground/80 hover:text-foreground hover:bg-surface'
                        }`}
                      >
                        <EntryIcon className="w-3.5 h-3.5 text-primary/80" />
                        <span>{entry.label}</span>
                      </Link>
                    );
                  })}
                </div>

                <div className="pt-1.5 mt-1.5 border-t border-border/70">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      logout();
                      window.location.href = '/';
                    }}
                    className="w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/10 transition-colors flex items-center gap-2.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
