'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Barlow_Condensed } from 'next/font/google';
import { motion, AnimatePresence } from 'framer-motion';
import WorkspaceHeroCard, { WorkspaceHeroCardProps } from './WorkspaceHeroCard';
import { Hero3DSportsShowcase, Hero3DSportScene } from '@/components/common/Hero3DSportsShowcase';
import { AthlonLogo } from '@/components/common/AthlonLogo';
import { HeroSettingsDto } from '@/lib/api/heroBanner';

const athleticDisplay = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['700', '800'],
  style: ['normal', 'italic'],
  display: 'swap',
});

export interface FestivalHeroBanner {
  id?: string;
  imageUrl: string;
  title?: string;
  badgeLabel?: string | null;
  ctaUrl?: string | null;
  openInNewTab?: boolean;
  displaySeconds?: number;
  onImpression?: () => void;
  onClick?: () => void;
}

export interface HomeIntroHeroProps extends Omit<WorkspaceHeroCardProps, 'isDesktop'> {
  backgroundVideo: string;
  onVideoComplete?: () => void;
  videoCompleted?: boolean;
  isDesktop?: boolean;
  festivalBanner?: FestivalHeroBanner | null;
  heroBanners?: FestivalHeroBanner[];
  heroSettings?: HeroSettingsDto | null;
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
  festivalBanner = null,
  heroBanners = [],
  heroSettings = null,
}: HomeIntroHeroProps) {
  const allowIntroVideo = heroSettings ? heroSettings.showIntroVideo : true;
  const introVideoCapSec = heroSettings?.introVideoSeconds ?? 0;
  const allow3DSports = heroSettings ? heroSettings.show3DSportsAnimation : true;
  const sports3DMs = heroSettings?.sports3DSeconds
    ? Math.max(4, Math.min(30, heroSettings.sports3DSeconds)) * 1000
    : null;
  const allowAthlonCard = heroSettings ? heroSettings.showAthlonCard : true;
  const athlonCardMs = Math.max(3, Math.min(30, heroSettings?.athlonCardSeconds || 7)) * 1000;

  // If the video has already completed or is disabled by admin, start directly at HERO_VISIBLE
  const [playbackState, setPlaybackState] = useState<HeroPlaybackState>(() => {
    return videoCompleted || !allowIntroVideo ? 'HERO_VISIBLE' : 'VIDEO_PLAYING';
  });

  // Combine optional Festival Hero Banner + Admin Hero Banners into one clean ordered list
  const allBanners = React.useMemo(() => {
    const list: FestivalHeroBanner[] = [];
    if (festivalBanner?.imageUrl?.trim()) {
      list.push({ id: 'festival-banner', displaySeconds: 6, ...festivalBanner });
    }
    for (const b of heroBanners) {
      if (b?.imageUrl?.trim()) {
        list.push(b);
      }
    }
    return list;
  }, [festivalBanner, heroBanners]);

  // Alternating hero showcase: 'CARD' -> 'FESTIVAL_BANNER' (allBanners[0..N-1]) -> 'SPORTS_3D' (mobile)
  const [activeSlide, setActiveSlide] = useState<'CARD' | 'FESTIVAL_BANNER' | 'SPORTS_3D'>('CARD');
  const [bannerIndex, setBannerIndex] = useState<number>(0);
  const [sportIndex, setSportIndex] = useState<number>(0);
  const trackedImpressionsRef = useRef<Set<string>>(new Set());
  const hasFestivalBanner = allBanners.length > 0;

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

  // Check prefers-reduced-motion, admin toggle, and video availability on mount
  useEffect(() => {
    if (videoCompleted || !allowIntroVideo) {
      setPlaybackState('HERO_VISIBLE');
      onVideoComplete?.();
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

  // Optional admin cap on intro video playback duration (0 = play full video)
  useEffect(() => {
    if (playbackState !== 'VIDEO_PLAYING' || !screenMatches || !allowIntroVideo) return;
    if (introVideoCapSec <= 0) return;

    const timer = window.setTimeout(() => {
      setPlaybackState('TRANSITIONING');
      transitionTimeoutRef.current = setTimeout(() => {
        setPlaybackState('HERO_VISIBLE');
        onVideoComplete?.();
      }, 300);
    }, introVideoCapSec * 1000);

    return () => window.clearTimeout(timer);
  }, [playbackState, screenMatches, allowIntroVideo, introVideoCapSec, onVideoComplete]);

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

  const canShow3DSports = !isDesktop && allow3DSports;
  const canShowCard = allowAthlonCard || (!hasFestivalBanner && !canShow3DSports);

  // Keep activeSlide valid whenever admin toggles or banners change
  useEffect(() => {
    if (activeSlide === 'FESTIVAL_BANNER' && !hasFestivalBanner) {
      setActiveSlide(canShowCard ? 'CARD' : canShow3DSports ? 'SPORTS_3D' : 'CARD');
      setBannerIndex(0);
    } else if (activeSlide === 'SPORTS_3D' && !canShow3DSports) {
      setActiveSlide(canShowCard ? 'CARD' : hasFestivalBanner ? 'FESTIVAL_BANNER' : 'CARD');
    } else if (activeSlide === 'CARD' && !canShowCard) {
      setActiveSlide(hasFestivalBanner ? 'FESTIVAL_BANNER' : canShow3DSports ? 'SPORTS_3D' : 'CARD');
    } else if (bannerIndex >= allBanners.length && allBanners.length > 0) {
      setBannerIndex(0);
    }
  }, [hasFestivalBanner, canShow3DSports, canShowCard, activeSlide, bannerIndex, allBanners.length]);

  // Fire impression callback once per banner per mount when visible
  useEffect(() => {
    if (playbackState !== 'HERO_VISIBLE' || activeSlide !== 'FESTIVAL_BANNER') return;
    const current = allBanners[bannerIndex];
    if (current?.id && current.onImpression && !trackedImpressionsRef.current.has(current.id)) {
      trackedImpressionsRef.current.add(current.id);
      current.onImpression();
    }
  }, [playbackState, activeSlide, bannerIndex, allBanners]);

  const allBannersRef = useRef<FestivalHeroBanner[]>(allBanners);
  allBannersRef.current = allBanners;
  const allBannersKey = allBanners.map((b) => `${b.id || b.imageUrl}:${b.displaySeconds || 6}`).join('|');

  // After intro video finishes, cycle cleanly across only the enabled slides
  useEffect(() => {
    if (playbackState !== 'HERO_VISIBLE' || !screenMatches) return;
    const currentList = allBannersRef.current;
    const enabledCount = (canShowCard ? 1 : 0) + (currentList.length > 0 ? currentList.length : 0) + (canShow3DSports ? 1 : 0);
    if (enabledCount <= 1 && !canShow3DSports) return;

    if (typeof window !== 'undefined') {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) return;
    }

    const activeBanner = currentList[bannerIndex];
    const durationMs =
      activeSlide === 'CARD'
        ? athlonCardMs
        : activeSlide === 'FESTIVAL_BANNER'
          ? Math.max(3, activeBanner?.displaySeconds || 6) * 1000
          : sports3DMs ?? SPORT_SCENES[sportIndex].durationMs;

    const timer = window.setTimeout(() => {
      const latestBanners = allBannersRef.current;
      const latestHasBanners = latestBanners.length > 0;
      if (activeSlide === 'CARD') {
        if (latestHasBanners) {
          setBannerIndex(0);
          setActiveSlide('FESTIVAL_BANNER');
        } else if (canShow3DSports) {
          setActiveSlide('SPORTS_3D');
        }
      } else if (activeSlide === 'FESTIVAL_BANNER') {
        if (bannerIndex + 1 < latestBanners.length) {
          setBannerIndex((prev) => prev + 1);
        } else if (canShow3DSports) {
          setBannerIndex(0);
          setActiveSlide('SPORTS_3D');
        } else if (canShowCard) {
          setBannerIndex(0);
          setActiveSlide('CARD');
        } else {
          setBannerIndex(0);
        }
      } else {
        setSportIndex((prev) => (prev + 1) % SPORT_SCENES.length);
        if (canShowCard) {
          setActiveSlide('CARD');
        } else if (latestHasBanners) {
          setBannerIndex(0);
          setActiveSlide('FESTIVAL_BANNER');
        }
      }
    }, durationMs);

    return () => window.clearTimeout(timer);
  }, [isDesktop, playbackState, screenMatches, activeSlide, sportIndex, hasFestivalBanner, bannerIndex, allBannersKey, canShow3DSports, canShowCard, athlonCardMs, sports3DMs]);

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

  const showVideo = allowIntroVideo && (playbackState === 'VIDEO_PLAYING' || playbackState === 'TRANSITIONING');
  const currentSport = SPORT_SCENES[sportIndex];
  const currentBanner = allBanners[bannerIndex] || null;
  const showingFestivalBanner = playbackState === 'HERO_VISIBLE' && activeSlide === 'FESTIVAL_BANNER' && Boolean(currentBanner);
  const showing3DSports = canShow3DSports && playbackState === 'HERO_VISIBLE' && activeSlide === 'SPORTS_3D';

  return (
    <div
      className={`relative w-full h-[185px] sm:h-[205px] ${isDesktop ? 'md:h-[225px]' : ''
        } rounded-[20px] overflow-hidden border shadow-md select-none`}
      style={{
        backgroundColor: 'var(--athlon-card)',
        borderColor: 'var(--athlon-border)',
      }}
    >
      {/* ─── 1 & 2. SMOOTH CROSS-FADE BETWEEN WORKSPACE HERO CARD, HERO BANNERS & 3D SPORTS CARD ─── */}
      <AnimatePresence initial={false} mode="sync">
        {showingFestivalBanner && currentBanner ? (
          <motion.div
            key={`hero-banner-slide-${currentBanner.id || bannerIndex}`}
            initial={{ opacity: 0, scale: 0.98, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.985, y: -6 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 z-10 w-full h-full overflow-hidden will-change-[transform,opacity]"
          >
            {currentBanner.ctaUrl ? (
              currentBanner.openInNewTab || currentBanner.ctaUrl.startsWith('http') ? (
                <a
                  href={currentBanner.ctaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => currentBanner.onClick?.()}
                  className="block w-full h-full"
                >
                  <img
                    src={currentBanner.imageUrl}
                    alt={currentBanner.title || 'Hero Banner'}
                    className="w-full h-full object-cover"
                  />
                </a>
              ) : (
                <Link
                  href={currentBanner.ctaUrl}
                  onClick={() => currentBanner.onClick?.()}
                  className="block w-full h-full"
                >
                  <img
                    src={currentBanner.imageUrl}
                    alt={currentBanner.title || 'Hero Banner'}
                    className="w-full h-full object-cover"
                  />
                </Link>
              )
            ) : (
              <img
                src={currentBanner.imageUrl}
                alt={currentBanner.title || 'Hero Banner'}
                className="w-full h-full object-cover"
              />
            )}
            {currentBanner.badgeLabel && (
              <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/65 text-white text-[10px] font-bold backdrop-blur-sm pointer-events-none">
                {currentBanner.badgeLabel}
              </span>
            )}
          </motion.div>
        ) : !showing3DSports ? (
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
