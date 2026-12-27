'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/lib/store/useAuthStore';
import { usePracticeMatchStore } from '@/lib/store/usePracticeMatchStore';
import { FloatingBottomNav } from '@/components/navigation/FloatingBottomNav';
import { ConsumerDesktopNavbar } from '@/components/navigation/ConsumerDesktopNavbar';

export default function PersonalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isAuthenticated } = useAuthStore();
  const { records } = usePracticeMatchStore();

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeMatches = records.filter((r) => r.status === 'live');
  const hasLiveMatch = activeMatches.length > 0;

  // Dynamic destination URLs depending on whether the user is logged in
  const isAuth = mounted && isAuthenticated;
  const homeHref = isAuth ? '/home' : '/';
  const eventsHref = isAuth ? '/home/tournaments' : '/tournaments';
  const profileHref = isAuth ? '/profile' : '/login?redirect=/profile';

  const isHomeActive = isAuth ? pathname === '/home' : pathname === '/';
  const isEventsActive =
    pathname === eventsHref ||
    pathname.startsWith('/home/tournaments') ||
    pathname.startsWith('/home/team-championship') ||
    pathname.startsWith('/tournaments');
  const isProfileActive = pathname === '/profile';

  const hideBottomNav =
    (pathname.startsWith('/home/tournaments/') && pathname !== '/home/tournaments') ||
    (pathname.startsWith('/home/team-championship/') && pathname !== '/home/team-championship') ||
    (pathname.startsWith('/home/live-score/') && pathname !== '/home/live-score') ||
    (pathname.startsWith('/live-score/') && pathname !== '/live-score') ||
    pathname.startsWith('/setup-workspace');

  // Hide personal desktop top navbar on routes that already render their own full-page desktop navbar or onboarding wizard
  const hideDesktopTopNav =
    pathname === '/live-score' ||
    pathname.startsWith('/live-score/') ||
    (pathname.startsWith('/home/team-championship/') && pathname !== '/home/team-championship') ||
    pathname.startsWith('/setup-workspace');

  return (
    <div className="flex flex-col h-screen h-[100dvh] min-h-[100dvh] bg-background text-foreground overflow-hidden">
      {/* ══════════════════════════════════════════════════════════════════════
          DESKTOP CONSUMER TOP NAVBAR (No Sidebar for Normal Users)
         ══════════════════════════════════════════════════════════════════════ */}
      {isAuth && !hideDesktopTopNav && <ConsumerDesktopNavbar />}

      {/* Main Content Area */}
      <main className={`flex-1 overflow-y-auto overflow-x-hidden min-w-0 w-full max-w-full overscroll-y-contain overscroll-x-none bg-background md:pb-0 ${hideBottomNav ? 'pb-0' : 'pb-24'}`}>{children}</main>

      {/* Mobile Floating Pill Bottom Nav */}
      {!hideBottomNav && (
        <FloatingBottomNav
          zIndexClass="z-40"
          hasLiveMatch={hasLiveMatch}
          leftItems={[
            { label: 'Home', href: homeHref, iconType: 'home', active: isHomeActive },
            { label: 'Events', href: eventsHref, iconType: 'tournaments', active: isEventsActive },
          ]}
          rightItems={[
            {
              label: 'Live',
              href: isAuth ? '/home/live-score' : '/live-score',
              iconType: 'live-score',
              active: pathname.startsWith('/live-score') || pathname.startsWith('/home/live-score'),
              accent: 'live',
            },
            { label: 'Profile', href: profileHref, iconType: 'profile', active: isProfileActive },
          ]}
        />
      )}
    </div>
  );
}
