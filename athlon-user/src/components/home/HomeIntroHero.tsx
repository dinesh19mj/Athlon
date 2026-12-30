'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Barlow_Condensed } from 'next/font/google';
import { motion, AnimatePresence } from 'framer-motion';
import WorkspaceHeroCard, { WorkspaceHeroCardProps } from './WorkspaceHeroCard';
import { Hero3DSportsShowcase, Hero3DSportScene } from '@/components/common/Hero3DSportsShowcase';
import { AthlonLogo } from '@/components/common/AthlonLogo';

const athleticDisplay = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['700', '800'],
  style: ['normal', 'italic'],
  display: 'swap',
});

export interface HomeIntroHeroProps extends Omit<WorkspaceHeroCardProps, 'isDesktop'> {
  backgroundVideo: string;
  onVideoComplete?: () => void;
  videoCompleted?: boolean;
  isDesktop?: boolean;
}

type HeroPlaybackState = 'VIDEO_PLAYING' | 'TRANSITIONING' | 'HERO_VISIBLE';

const SPORT_SCENES: {
  id: Hero3DSportScene;
  label: string;
  durationMs: number;
  headlineTop: string;
  headlineAccent: string;
  subtitle: string;
}[] = [
    {
      id: 'badminton',
      label: 'Badminton',
      durationMs: 15000,
      headlineTop: 'Smash Fast.',
      headlineAccent: 'Rule The Net.',
      subtitle: 'Crisp drops, fast rallies & doubles action.',
    },
    {
      id: 'cricket',
      label: 'Cricket',
      durationMs: 15000,
      headlineTop: 'Every Ball.',
      headlineAccent: 'Every Boundary.',
      subtitle: 'Step to the crease and own the over.',
    },
    {
      id: 'football',
      label: 'Football',
      durationMs: 13000,
      headlineTop: 'Pass. Press.',
      headlineAccent: 'Find The Net.',
      subtitle: 'Floodlit turf pace & five-a-side flair.',
    },
    {
      id: 'pickleball',
      label: 'Pickleball',
      durationMs: 10000,
      headlineTop: 'Dink Smart.',
      headlineAccent: 'Own The Kitchen.',
      subtitle: 'Quick volleys & razor-sharp doubles play.',
    },
    {
      id: 'volleyball',
      label: 'Volleyball',
      durationMs: 12000,
      headlineTop: 'Serve. Set.',
      headlineAccent: 'Spike To Win.',
      subtitle: 'High blocks, clean sets & relentless rallies.',
    },
  ];

export default function HomeIntroHero({
  backgroundVideo,
  activeRole,
  activeOrg,
  playerStats,
  playerTournamentCount,
  playerUpcomingMatchesCount,
  organizerStats,
  otherOrgStats,
  onVideoComplete,
  videoCompleted = false,
  isDesktop = false,
}: HomeIntroHeroProps) {
  // If the video has already completed for this page session, start directly at HERO_VISIBLE
  const [playbackState, setPlaybackState] = useState<HeroPlaybackState>(() => {
    return videoCompleted ? 'HERO_VISIBLE' : 'VIDEO_PLAYING';
  });

  // Mobile-only alternating showcase: 'CARD' <-> 'SPORTS_3D' after video finishes
  const [activeSlide, setActiveSlide] = useState<'CARD' | 'SPORTS_3D'>('CARD');
  const [sportIndex, setSportIndex] = useState<number>(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const transitionTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Ensure only the active viewport breakpoint mounts and decodes video
  const [screenMatches, setScreenMatches] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const checkMatch = () => {
      const isWide = window.innerWidth >= 768;
      setScreenMatches(isDesktop ? isWide : !isWide);
    };
    checkMatch();
    window.addEventListener('resize', checkMatch);
    return () => window.removeEventListener('resize', checkMatch);
  }, [isDesktop]);

  // Check prefers-reduced-motion and video availability on mount
  useEffect(() => {
    if (videoCompleted) {
      setPlaybackState('HERO_VISIBLE');
      return;
    }

    if (!backgroundVideo) {
      setPlaybackState('HERO_VISIBLE');
      onVideoComplete?.();
      return;
    }

    if (typeof window !== 'undefined') {
      const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (motionQuery.matches) {
        setPlaybackState('HERO_VISIBLE');
        onVideoComplete?.();
        return;
      }
    }
  }, [backgroundVideo, videoCompleted, onVideoComplete]);

  // Attempt video autoplay with graceful rejection handling
  useEffect(() => {
    if (playbackState !== 'VIDEO_PLAYING' || !screenMatches) return;

    const videoEl = videoRef.current;
    if (!videoEl) return;

    // Ensure audio remains muted per guidelines
    videoEl.muted = true;

    const playPromise = videoEl.play();
    if (playPromise !== undefined) {
      playPromise.catch((_error) => {
        // Autoplay policy prevented playback or video failed to start
        // Fail-closed to hero card immediately without leaving blank container
        setPlaybackState('HERO_VISIBLE');
        onVideoComplete?.();
      });
    }
  }, [playbackState, onVideoComplete, screenMatches]);

  // After intro video finishes on mobile, cycle cleanly: Hero Card (7s) -> 3D Sports Arena Card (10s) -> Hero Card
  useEffect(() => {
    if (isDesktop || playbackState !== 'HERO_VISIBLE' || !screenMatches) return;

    if (typeof window !== 'undefined') {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) return;
    }

    const durationMs = activeSlide === 'CARD' ? 7000 : SPORT_SCENES[sportIndex].durationMs;
    const timer = window.setTimeout(() => {
      if (activeSlide === 'CARD') {
        setActiveSlide('SPORTS_3D');
      } else {
        setActiveSlide('CARD');
        setSportIndex((prev) => (prev + 1) % SPORT_SCENES.length);
      }
    }, durationMs);

    return () => window.clearTimeout(timer);
  }, [isDesktop, playbackState, screenMatches, activeSlide, sportIndex]);

  // Trigger smooth transition when video finishes naturally
  const handleVideoEnded = () => {
    if (playbackState !== 'VIDEO_PLAYING') return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setPlaybackState('HERO_VISIBLE');
      onVideoComplete?.();
      return;
    }

    setPlaybackState('TRANSITIONING');

    transitionTimeoutRef.current = setTimeout(() => {
      setPlaybackState('HERO_VISIBLE');
      onVideoComplete?.();
    }, 300);
  };

  const handleVideoError = () => {
    setPlaybackState('HERO_VISIBLE');
    onVideoComplete?.();
  };

  useEffect(() => {
    return () => {
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current);
      }
    };
  }, []);

  const showVideo = playbackState === 'VIDEO_PLAYING' || playbackState === 'TRANSITIONING';
  const currentSport = SPORT_SCENES[sportIndex];
  const showing3DSports = !isDesktop && playbackState === 'HERO_VISIBLE' && activeSlide === 'SPORTS_3D';

  return (
    <div
      className={`relative w-full h-[185px] sm:h-[205px] ${isDesktop ? 'md:h-[225px]' : ''
        } rounded-[20px] overflow-hidden border shadow-md select-none`}
      style={{
        backgroundColor: 'var(--athlon-card)',
        borderColor: 'var(--athlon-border)',
      }}
    >
      {/* ─── 1 & 2. SMOOTH CROSS-FADE BETWEEN WORKSPACE HERO CARD & 3D SPORTS CARD ─── */}
      <AnimatePresence initial={false} mode="sync">
        {!showing3DSports ? (
          <motion.div
            key="workspace-hero-slide"
            initial={{ opacity: 0, scale: 0.98, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.985, y: -6 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 z-10 w-full h-full will-change-[transform,opacity]"
          >
            <WorkspaceHeroCard
              activeRole={activeRole}
              activeOrg={activeOrg}
              playerStats={playerStats}
              playerTournamentCount={playerTournamentCount}
              playerUpcomingMatchesCount={playerUpcomingMatchesCount}
              organizerStats={organizerStats}
              otherOrgStats={otherOrgStats}
              isDesktop={isDesktop}
            />
          </motion.div>
        ) : (
          <motion.div
            key={`sports-3d-slide-${currentSport.id}`}
            initial={{ opacity: 0, scale: 0.98, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.985, y: -6 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 z-10 w-full h-full overflow-hidden will-change-[transform,opacity]"
            style={{
              backgroundColor: 'var(--athlon-card)',
            }}
          >
            {/* Two-Column Card Body: Left Logo & Copy | Right Live 3D Court */}
            <div className="relative z-10 w-full h-full grid grid-cols-12 items-center px-4 py-3 gap-1">
              {/* Left Top Logo & Athletic Display Copy */}
              <div className="col-span-5 h-full flex flex-col justify-center gap-2.5 min-w-0 py-1">
                <div className="flex items-center justify-start overflow-visible">
                  <AthlonLogo height={90} className="-mt-8 -mb-3 -ml-5 max-w-none shrink-0" />
                </div>

                <div className="space-y-1.5 pl-0.5">
                  <p
                    className={`${athleticDisplay.className} text-[19px] sm:text-[22px] font-extrabold italic uppercase leading-[1.02] tracking-wide text-foreground`}
                  >
                    <span className="block whitespace-nowrap">{currentSport.headlineTop}</span>
                    <span className="block whitespace-nowrap text-primary">{currentSport.headlineAccent}</span>
                  </p>
                  <p className="text-[10.5px] font-medium leading-[1.35] text-text-secondary max-w-[155px]">
                    {currentSport.subtitle}
                  </p>
                </div>
              </div>

              {/* Right Live 3D Sports Court Animation */}
              <div className="col-span-7 h-full relative flex items-center justify-center overflow-hidden">
                <div className="w-full h-full flex items-center justify-center scale-[1.12] origin-center">
                  <Hero3DSportsShowcase
                    controlledSport={currentSport.id}
                    compact
                    hideSwitcher
                  />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── 3. VIDEO OVERLAY (Fills card 100% edge-to-edge with no inner framing) ─── */}
      {showVideo && (
        <div
          className={`absolute inset-0 z-20 w-full h-full flex items-center justify-center transform-gpu will-change-[opacity] transition-opacity duration-300 ease-out ${playbackState === 'TRANSITIONING'
            ? 'opacity-0 pointer-events-none'
            : 'opacity-100 pointer-events-auto'
            }`}
          style={{
            backgroundColor: 'var(--athlon-card)',
          }}
        >
          <video
            ref={videoRef}
            key={backgroundVideo}
            autoPlay
            muted
            playsInline
            preload="metadata"
            loop={false}
            onEnded={handleVideoEnded}
            onError={handleVideoError}
            className="w-full h-full object-cover"
          >
            <source src={backgroundVideo} type="video/mp4" />
          </video>
        </div>
      )}
    </div>
  );
}
