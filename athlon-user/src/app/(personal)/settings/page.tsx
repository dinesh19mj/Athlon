'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowUpRight,
  FileText,
  Gift,
  Palette,
  Shield,
  User,
} from 'lucide-react';
import { ThemeSelector } from '@/components/theme';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { useAthlonTheme } from '@/hooks/use-athlon-theme';

export default function PersonalSettingsPage() {
  const { userEmail } = useAuthStore();
  const { theme, mode } = useAthlonTheme();
  const c = theme.colors;

  return (
    <div className="min-h-screen w-full bg-background text-foreground font-sans selection:bg-primary selection:text-black">
      {/* ══════════════════════════════════════════════════════════════════════
          1. MOBILE VIEW ONLY (< md) - PRESERVED UNTOUCHED
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="block md:hidden pb-24 overflow-y-auto">
        {/* Top Sticky Navbar */}
        <header
          className="sticky top-0 z-50 flex items-center justify-between px-4 sm:px-6 py-4 backdrop-blur-xl border-b"
          style={{
            backgroundColor: 'rgba(10, 15, 29, 0.85)',
            borderColor: 'var(--athlon-border)',
          }}
        >
          <div className="flex items-center gap-3">
            <Link
              href="/profile"
              className="p-2 -ml-2 text-foreground/70 hover:text-primary transition-colors rounded-xl hover:bg-white/5 active:scale-95"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-base sm:text-lg font-black uppercase tracking-wider text-foreground">
                Appearance &amp; Settings
              </h1>
              <span className="text-[10.5px] font-medium text-foreground/40 block -mt-0.5">
                Personal Design Studio
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full shadow-sm"
              style={{ backgroundColor: c.primary, boxShadow: `0 0 10px ${c.primaryGlow}` }}
            />
            <span className="text-xs font-bold text-foreground/70 hidden sm:inline">
              {theme.name}
            </span>
          </div>
        </header>

        {/* Main Single-Page Studio Content */}
        <main className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-6 animate-in fade-in duration-300">
          {/* Studio Subheading */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-foreground tracking-tight flex items-center gap-2.5">
                <Palette className="w-6 h-6 text-primary" /> Appearance Studio
              </h2>
              <p className="text-xs text-foreground/50 mt-0.5">
                Customize your accent color palette and 2D/3D graphics mode in real-time.
              </p>
            </div>
          </div>

          {/* Master Theme & Icon Mode Studio */}
          <ThemeSelector />

          {/* Account Info Pill */}
          <section
            className="rounded-[20px] p-4 border backdrop-blur-md flex items-center justify-between gap-3 shadow-sm"
            style={{
              backgroundColor: c.surface,
              borderColor: c.border,
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
                style={{ backgroundColor: c.card, borderColor: c.border }}
              >
                <User className="w-5 h-5 text-primary" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black text-foreground">Logged-in Account</div>
                <div className="text-[11px] text-foreground/50 truncate font-mono">
                  {userEmail || 'athlete@athlon.com'}
                </div>
              </div>
            </div>

            <span className="text-[9.5px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0">
              Active
            </span>
          </section>
        </main>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          2. DESKTOP VIEW ONLY (>= md) - CLEAN SETTINGS STUDIO (LINEAR / APPLE STYLE)
         ══════════════════════════════════════════════════════════════════════ */}
      <div className="hidden md:block min-h-screen pb-24 bg-background text-foreground">
        <div className="max-w-6xl mx-auto px-6 lg:px-10 pt-8">
          {/* Minimal Top Header */}
          <header className="pb-6 border-b border-border/70 flex items-center justify-between gap-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Settings</h1>
              <p className="text-xs text-text-muted mt-0.5">
                Customize your display mode, accent palette, and personal account preferences.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="h-9 px-3.5 rounded-xl border border-border/80 bg-card inline-flex items-center gap-2 text-xs font-semibold text-foreground">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: c.primary }}
                />
                <span>{theme.name}</span>
                <span className="text-text-muted font-normal">· {mode === 'light' ? 'Light' : 'Dark'}</span>
              </div>

              <Link
                href="/profile"
                className="h-9 px-3.5 rounded-xl border border-border/80 bg-card hover:border-primary/40 text-xs font-semibold text-foreground inline-flex items-center gap-1.5 transition-all"
              >
                <User className="w-3.5 h-3.5 text-primary" />
                <span>My Profile</span>
              </Link>
            </div>
          </header>

          {/* 2-Column Clean Settings Studio */}
          <div className="grid grid-cols-12 gap-10 pt-8 items-start">
            {/* Left Vertical Nav */}
            <aside className="col-span-3 sticky top-24 space-y-6">
              <nav className="space-y-1">
                <div className="px-3 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-text-muted">
                  Preferences
                </div>

                <div className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold bg-card text-foreground ring-1 ring-border/80 shadow-xs">
                  <Palette className="w-4 h-4 text-primary shrink-0" />
                  <span>Appearance</span>
                </div>

                <Link
                  href="/profile"
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium text-text-muted hover:text-foreground hover:bg-card/50 transition-all"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <User className="w-4 h-4 text-text-muted shrink-0" />
                    <span>Profile &amp; Account</span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>

                <Link
                  href="/referrals"
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium text-text-muted hover:text-foreground hover:bg-card/50 transition-all"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Gift className="w-4 h-4 text-text-muted shrink-0" />
                    <span>Referrals &amp; Credits</span>
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </nav>

              <nav className="space-y-1 pt-4 border-t border-border/60">
                <div className="px-3 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-text-muted">
                  Legal
                </div>

                <Link
                  href="/terms"
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium text-text-muted hover:text-foreground hover:bg-card/50 transition-all"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-text-muted shrink-0" />
                    <span>Terms &amp; Conditions</span>
                  </span>
                </Link>

                <Link
                  href="/privacy"
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] font-medium text-text-muted hover:text-foreground hover:bg-card/50 transition-all"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Shield className="w-4 h-4 text-text-muted shrink-0" />
                    <span>Privacy Policy</span>
                  </span>
                </Link>
              </nav>
            </aside>

            {/* Right Main Panel */}
            <main className="col-span-9 space-y-8 min-w-0">
              {/* Appearance Section */}
              <section className="space-y-3">
                <div>
                  <h2 className="text-sm font-bold text-foreground">Appearance</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Choose your display mode, icon graphics style, and workspace accent theme. Changes apply immediately.
                  </p>
                </div>

                <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-xs">
                  <ThemeSelector />
                </div>
              </section>

              {/* Account Section */}
              <section className="space-y-3">
                <div>
                  <h2 className="text-sm font-bold text-foreground">Account</h2>
                  <p className="text-xs text-text-muted mt-0.5">
                    Your active session and personal athlete profile details.
                  </p>
                </div>

                <div className="rounded-2xl border border-border/80 bg-card divide-y divide-border/60">
                  <div className="px-5 py-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground">Signed-in Account</div>
                      <div className="text-xs text-text-muted font-mono truncate mt-0.5">
                        {userEmail || 'athlete@athlon.com'}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-primary/10 text-primary border border-primary/25 shrink-0">
                      Active
                    </span>
                  </div>

                  <div className="px-5 py-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-foreground">Profile &amp; Workspaces</div>
                      <div className="text-xs text-text-muted mt-0.5">
                        Update your athlete bio, photo, contact info, and connected workspaces.
                      </div>
                    </div>
                    <Link
                      href="/profile"
                      className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 shrink-0"
                    >
                      <span>Manage profile</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </section>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
}
