'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export type Hero3DSportScene = 'badminton' | 'cricket' | 'football' | 'pickleball' | 'volleyball';

interface Hero3DSportsShowcaseProps {
  initialSport?: Hero3DSportScene;
  controlledSport?: Hero3DSportScene;
  onSportChange?: (scene: Hero3DSportScene) => void;
  compact?: boolean;
  hideSwitcher?: boolean;
  className?: string;
}

export function Hero3DSportsShowcase({
  initialSport = 'badminton',
  controlledSport,
  onSportChange,
  compact = false,
  hideSwitcher = false,
  className = '',
}: Hero3DSportsShowcaseProps) {
  // Always use the vivid realistic 3D court/stadium palette in both light and dark themes
  const isLight = true;
  const [internalSportScene, setInternalSportScene] = useState<Hero3DSportScene>(initialSport);
  const heroSportScene = controlledSport ?? internalSportScene;
  const setHeroSportScene = (scene: Hero3DSportScene) => {
    setInternalSportScene(scene);
    onSportChange?.(scene);
  };
  const [cricketBallIdx, setCricketBallIdx] = useState(0);
  const [footballPlayIdx, setFootballPlayIdx] = useState(0);
  const [volleyballRallyIdx, setVolleyballRallyIdx] = useState(0);

  // Advance the 6-ball (1-over) live cricket demonstration automatically when Cricket is active
  useEffect(() => {
    if (heroSportScene !== 'cricket') {
      setCricketBallIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setCricketBallIdx((prev) => (prev + 1) % 6);
    }, 3600);
    return () => clearInterval(timer);
  }, [heroSportScene]);

  // Advance the 4-play end-to-end football match demonstration when Football is active
  useEffect(() => {
    if (heroSportScene !== 'football') {
      setFootballPlayIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setFootballPlayIdx((prev) => (prev + 1) % 4);
    }, 4100);
    return () => clearInterval(timer);
  }, [heroSportScene]);

  // Advance the 4-rally 6v6 volleyball demonstration when Volleyball is active
  useEffect(() => {
    if (heroSportScene !== 'volleyball') {
      setVolleyballRallyIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setVolleyballRallyIdx((prev) => (prev + 1) % 4);
    }, 5600);
    return () => clearInterval(timer);
  }, [heroSportScene]);
                // Vertical 3D TV-broadcast perspective projection (far-to-near, zero sideways rotation)
                // w = horizontal width (left/right), l = vertical depth (-far to +near), z = height upward
                const vproj = (w: number, l: number, z = 0) => {
                  const p = 1 + l * 0.042;
                  return {
                    x: +(230 + w * 31 * p).toFixed(1),
                    y: +(188 + l * 15.5 * (1 + l * 0.015) - z * 28 * p).toFixed(1),
                  };
                };
                const pts = (arr: { x: number; y: number }[]) =>
                  arr.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
                const seg = (a: { x: number; y: number }, b: { x: number; y: number }) =>
                  `M ${a.x} ${a.y} L ${b.x} ${b.y}`;

                // Outer badminton mat plinth (7.5m wide x 14.8m long)
                const matTop = [vproj(-3.75, -7.4), vproj(3.75, -7.4), vproj(3.75, 7.4), vproj(-3.75, 7.4)];
                const matBot = [vproj(-3.75, -7.4, -0.35), vproj(3.75, -7.4, -0.35), vproj(3.75, 7.4, -0.35), vproj(-3.75, 7.4, -0.35)];
                const matShadow = [vproj(-3.75, -7.4, -0.78), vproj(3.75, -7.4, -0.78), vproj(3.75, 7.4, -0.78), vproj(-3.75, 7.4, -0.78)];

                // BWF Playing surface (6.1m wide x 13.4m long)
                const court = [vproj(-3.05, -6.7), vproj(3.05, -6.7), vproj(3.05, 6.7), vproj(-3.05, 6.7)];

                // Net posts & horizontal mesh across center (l = 0, w = -3.05..3.05, z = 0.76..1.55)
                const postLeftBot = vproj(-3.14, 0, 0);
                const postLeftTop = vproj(-3.14, 0, 1.58);
                const postRightBot = vproj(3.14, 0, 0);
                const postRightTop = vproj(3.14, 0, 1.58);

                const netQuad = [
                  vproj(-3.05, 0, 1.52),
                  vproj(3.05, 0, 1.52),
                  vproj(3.05, 0, 0.76),
                  vproj(-3.05, 0, 0.76),
                ];
                const netTapeQuad = [
                  vproj(-3.05, 0, 1.56),
                  vproj(3.05, 0, 1.56),
                  vproj(3.05, 0, 1.48),
                  vproj(-3.05, 0, 1.48),
                ];

                const netVerts = [-2.55, -2.04, -1.53, -1.02, -0.51, 0, 0.51, 1.02, 1.53, 2.04, 2.55];
                const netHoriz = [0.95, 1.14, 1.33];

                // 4-Player Doubles Badminton Rally with Realistic Parabolic Feather-Shuttle Physics
                const RALLY_DUR = 4.8;

                // Helper to sample a smooth parabolic shuttle arc with aerodynamic drag (faster off racket, softer drop)
                const buildShuttleArc = (
                  from: [number, number, number],
                  to: [number, number, number],
                  peakZ: number,
                  steps = 8
                ) => {
                  const arr: { x: number; y: number; sx: number; sy: number; z: number }[] = [];
                  for (let i = 0; i < steps; i++) {
                    const u = i / steps;
                    // Ease-out horizontal travel to mimic feather shuttle air drag
                    const h = 1 - Math.pow(1 - u, 1.38);
                    const w = from[0] + (to[0] - from[0]) * h;
                    const l = from[1] + (to[1] - from[1]) * h;
                    const baseZ = from[2] + (to[2] - from[2]) * u;
                    const arcZ = baseZ + 4 * u * (1 - u) * (peakZ - (from[2] + to[2]) * 0.5);
                    const pt = vproj(w, l, arcZ);
                    const sh = vproj(w, l, 0);
                    arr.push({ x: pt.x, y: pt.y, sx: sh.x, sy: sh.y, z: arcZ });
                  }
                  return arr;
                };

                // 4 realistic doubles contact points (w, l, z) matching each player's racket sweet-spot
                const cP1: [number, number, number] = [-1.05, -4.45, 1.52]; // P1 Far-Left overhead smash/clear
                const cP3: [number, number, number] = [1.5, 4.25, 1.32];    // P3 Near-Right forehand drive
                const cP2: [number, number, number] = [1.05, -4.1, 1.48];   // P2 Far-Right cross-court drop
                const cP4: [number, number, number] = [-0.95, 3.25, 1.22];  // P4 Near-Left high defensive lift

                const shot1 = buildShuttleArc(cP1, cP3, 3.9, 8);
                const shot2 = buildShuttleArc(cP3, cP2, 2.85, 8);
                const shot3 = buildShuttleArc(cP2, cP4, 3.05, 8);
                const shot4 = buildShuttleArc(cP4, cP1, 4.2, 8);

                const fullArc = [...shot1, ...shot2, ...shot3, ...shot4, shot1[0]];
                const fwdPts = fullArc.map((p) => ({ x: p.x, y: p.y }));
                const shadowPts = fullArc.map((p) => ({ x: p.sx, y: p.sy }));
                const shadowScale = fullArc.map((p) => +(Math.max(0.42, 1.02 - p.z * 0.14)).toFixed(2));
                const shadowOpacity = fullArc.map((p) => +(Math.max(0.18, 0.62 - p.z * 0.1)).toFixed(2));

                // Exact tangent angle (degrees) so the shuttlecock always flies cork-first along the curve
                const shuttleAngles = fullArc.map((p, idx) => {
                  const next = fullArc[Math.min(idx + 1, fullArc.length - 1)];
                  const prev = fullArc[Math.max(idx - 1, 0)];
                  const dx = idx === fullArc.length - 1 ? next.x - prev.x : next.x - p.x;
                  const dy = idx === fullArc.length - 1 ? next.y - prev.y : next.y - p.y;
                  return +(Math.atan2(dy, dx) * (180 / Math.PI)).toFixed(1);
                });

                // 4-Player court movement with split-steps & lunges synced to the 4 shots
                const p1Base = [
                  vproj(-1.32, -4.45), // t=0.00 hitting
                  vproj(-1.2, -3.95),  // t=0.12 recovery
                  vproj(-1.15, -3.75), // t=0.25 split-step
                  vproj(-1.35, -4.0),  // t=0.50 cover
                  vproj(-1.48, -4.65), // t=0.75 backing up for lift
                  vproj(-1.32, -4.45), // t=1.00 hitting
                ];
                const p2Base = [
                  vproj(1.12, -2.95),  // t=0.00 front cover
                  vproj(1.22, -3.35),  // t=0.25 anticipating drive
                  vproj(1.32, -4.1),   // t=0.50 hitting drop
                  vproj(1.15, -3.4),   // t=0.65 recovery
                  vproj(1.05, -2.9),   // t=0.75 net cover
                  vproj(1.12, -2.95),  // t=1.00
                ];
                const p3Base = [
                  vproj(1.12, 3.65),   // t=0.00 ready
                  vproj(1.28, 4.3),    // t=0.25 lunging to hit drive
                  vproj(1.1, 3.55),    // t=0.38 recovery
                  vproj(1.02, 3.15),   // t=0.50 cover
                  vproj(1.22, 3.95),   // t=0.75 back cover
                  vproj(1.12, 3.65),   // t=1.00
                ];
                const p4Base = [
                  vproj(-1.28, 4.25),  // t=0.00 back cover
                  vproj(-1.1, 3.55),   // t=0.25 shifting forward
                  vproj(-1.18, 3.75),  // t=0.50 reading drop
                  vproj(-1.22, 3.25),  // t=0.75 lunging to lift
                  vproj(-1.32, 3.95),  // t=0.88 recovery
                  vproj(-1.28, 4.25),  // t=1.00
                ];

                // Reusable 3D Animated Doubles Badminton Athlete SVG Renderer (with torso lean & crisp snap swing)
                const renderBadmintonPlayer = ({
                  keyName,
                  positions,
                  posTimes,
                  jerseyColor,
                  jerseyTrim,
                  shortsColor,
                  skinColor,
                  hairColor,
                  scale,
                  isFar,
                  racketSide,
                  swingAngles,
                  swingTimes,
                  torsoLean,
                  leanTimes,
                  hitPoint,
                  hitDelay,
                }: {
                  keyName: string;
                  positions: { x: number; y: number }[];
                  posTimes: number[];
                  jerseyColor: string;
                  jerseyTrim: string;
                  shortsColor: string;
                  skinColor: string;
                  hairColor: string;
                  scale: number;
                  isFar: boolean;
                  racketSide: 1 | -1;
                  swingAngles: number[];
                  swingTimes: number[];
                  torsoLean: number[];
                  leanTimes: number[];
                  hitPoint: { x: number; y: number };
                  hitDelay: number;
                }) => (
                  <g key={keyName}>
                    <motion.g
                      animate={{
                        x: positions.map((p) => p.x),
                        y: positions.map((p) => p.y),
                      }}
                      transition={{
                        duration: RALLY_DUR,
                        repeat: Infinity,
                        times: posTimes,
                        ease: 'easeInOut',
                      }}
                    >
                      <g transform={`scale(${scale})`}>
                        {/* Grounded Foot Shadow */}
                        <ellipse cx="0" cy="1.5" rx="10.5" ry="3.8" fill="rgba(6, 48, 38, 0.42)" />

                        {/* Athletic Split-Step & Lunge Bounce */}
                        <motion.g
                          animate={{ y: [0, -2.2, 0.6, -1.2, 0, -2.0, 0.6, -1.2, 0] }}
                          transition={{ duration: RALLY_DUR, repeat: Infinity, ease: 'easeInOut' }}
                        >
                          {/* Shoes */}
                          <ellipse cx="-4.4" cy="0" rx="3.1" ry="1.45" fill="#f8fafc" stroke="#0f172a" strokeWidth="0.6" />
                          <ellipse cx="4.4" cy="0.5" rx="3.1" ry="1.45" fill="#f8fafc" stroke="#0f172a" strokeWidth="0.6" />

                          {/* Legs (Athletic Knee Bend) */}
                          <path d="M -3.5 -9.5 Q -4.8 -5 -4.4 -0.6" stroke={skinColor} strokeWidth="2.8" strokeLinecap="round" fill="none" />
                          <path d="M 3.5 -9.5 Q 4.8 -5 4.4 -0.2" stroke={skinColor} strokeWidth="2.8" strokeLinecap="round" fill="none" />

                          {/* Athletic Shorts */}
                          <path
                            d="M -5.8 -14.5 L 5.8 -14.5 L 6.4 -8.2 L 1.1 -8.2 L 0 -10.5 L -1.1 -8.2 L -6.4 -8.2 Z"
                            fill={shortsColor}
                            stroke="#0f172a"
                            strokeWidth="0.55"
                            strokeLinejoin="round"
                          />

                          {/* Upper Body with Dynamic Swing Lean */}
                          <motion.g
                            style={{ transformOrigin: '0px -14px' }}
                            animate={{ rotate: torsoLean }}
                            transition={{
                              duration: RALLY_DUR,
                              repeat: Infinity,
                              times: leanTimes,
                              ease: 'easeInOut',
                            }}
                          >
                            {/* Jersey Torso */}
                            <path
                              d="M -6.8 -25.5 Q 0 -27 6.8 -25.5 L 5.8 -14 L -5.8 -14 Z"
                              fill={jerseyColor}
                              stroke="#0f172a"
                              strokeWidth="0.6"
                              strokeLinejoin="round"
                            />
                            {/* Jersey Accent Stripe */}
                            <path d="M -5.8 -21.5 L 5.8 -21.5" stroke={jerseyTrim} strokeWidth="1.6" strokeOpacity="0.9" />
                            {!isFar && (
                              <path d="M -1.5 -18.5 L 1.5 -18.5" stroke={jerseyTrim} strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.7" />
                            )}

                            {/* Balance Arm (Non-Racket Side) */}
                            <path
                              d={`M ${-racketSide * 6.2} -24.2 Q ${-racketSide * 10.5} -20.5 ${-racketSide * 9.5} -16.5`}
                              stroke={skinColor}
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              fill="none"
                            />

                            {/* Animated Racket Arm & Badminton Racket (Fast Snap Swing) */}
                            <motion.g
                              style={{ transformOrigin: `${racketSide * 6.2}px -24px` }}
                              animate={{ rotate: swingAngles }}
                              transition={{
                                duration: RALLY_DUR,
                                repeat: Infinity,
                                times: swingTimes,
                                ease: 'easeInOut',
                              }}
                            >
                              {/* Upper + Forearm */}
                              <path
                                d={`M ${racketSide * 6.2} -24 L ${racketSide * 10.5} -29.5`}
                                stroke={skinColor}
                                strokeWidth="2.5"
                                strokeLinecap="round"
                              />
                              {/* Racket Grip & Shaft */}
                              <line
                                x1={racketSide * 10.5}
                                y1="-29.5"
                                x2={racketSide * 15.5}
                                y2="-38.5"
                                stroke="#0f172a"
                                strokeWidth="1.25"
                                strokeLinecap="round"
                              />
                              {/* Oval Racket Head + Strings */}
                              <g transform={`translate(${racketSide * 17.5}, -42.5) rotate(${racketSide * 26})`}>
                                <ellipse
                                  cx="0"
                                  cy="0"
                                  rx="4.2"
                                  ry="5.6"
                                  fill="rgba(255,255,255,0.22)"
                                  stroke="#f8fafc"
                                  strokeWidth="1.15"
                                />
                                <line x1="-2.6" y1="-3.5" x2="-2.6" y2="3.5" stroke="#ffffff" strokeWidth="0.35" strokeOpacity="0.65" />
                                <line x1="0" y1="-5.2" x2="0" y2="5.2" stroke="#ffffff" strokeWidth="0.35" strokeOpacity="0.65" />
                                <line x1="2.6" y1="-3.5" x2="2.6" y2="3.5" stroke="#ffffff" strokeWidth="0.35" strokeOpacity="0.65" />
                                <line x1="-3.8" y1="-1.8" x2="3.8" y2="-1.8" stroke="#ffffff" strokeWidth="0.35" strokeOpacity="0.65" />
                                <line x1="-3.8" y1="1.8" x2="3.8" y2="1.8" stroke="#ffffff" strokeWidth="0.35" strokeOpacity="0.65" />
                              </g>
                            </motion.g>

                            {/* Head + Hair + Headband */}
                            <circle cx="0" cy="-30.5" r="4.6" fill={skinColor} stroke="#0f172a" strokeWidth="0.55" />
                            {isFar ? (
                              <>
                                <path d="M -4.4 -31.5 Q 0 -36.8 4.4 -31.5 Q 0 -33.2 -4.4 -31.5 Z" fill={hairColor} />
                                <path d="M -4.3 -31.2 Q 0 -32.4 4.3 -31.2" stroke={jerseyTrim} strokeWidth="1.1" fill="none" />
                              </>
                            ) : (
                              <>
                                <path d="M -4.5 -30.2 A 4.6 4.6 0 1 1 4.5 -30.2 Q 0 -28.5 -4.5 -30.2 Z" fill={hairColor} />
                                <path d="M -4.4 -30.8 Q 0 -32 4.4 -30.8" stroke={jerseyTrim} strokeWidth="1.2" fill="none" />
                              </>
                            )}
                          </motion.g>
                        </motion.g>
                      </g>
                    </motion.g>
                  </g>
                );

                return (
                  <div
                    className={`relative flex flex-col items-center justify-center select-none ${
                      compact ? 'w-full h-full' : '-mt-4 lg:-mt-6'
                    } ${className}`}
                  >
                    <div
                      className={`relative w-full flex items-center justify-center ${
                        compact ? 'h-full' : 'h-[355px] lg:h-[385px]'
                      }`}
                    >
                      {/* Soft Grounded Ambient Spotlight */}
                      {!compact && (
                        <div
                          className="absolute w-72 h-56 rounded-full blur-[85px] opacity-30 pointer-events-none"
                          style={{ backgroundColor: 'var(--athlon-primary-soft)' }}
                        />
                      )}

                      <AnimatePresence mode="wait">
                        {heroSportScene === 'badminton' ? (
                          <motion.div
                            key="badminton-3d"
                            initial={{ opacity: 0, y: 10, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.97 }}
                            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                            className="relative z-10 w-full max-w-[495px]"
                          >
                            <svg
                              viewBox="24 22 412 316"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                              className="w-full h-auto overflow-visible"
                            >
                              <defs>
                                <linearGradient id="bwfMatSurface" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor={isLight ? '#0f766e' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.92 : 0.1} />
                                  <stop offset="100%" stopColor={isLight ? '#115e59' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.96 : 0.18} />
                                </linearGradient>
                                <linearGradient id="bwfPlaySurface" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor={isLight ? '#10b981' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.95 : 0.18} />
                                  <stop offset="100%" stopColor={isLight ? '#059669' : 'var(--athlon-primary)'} stopOpacity={isLight ? 1 : 0.3} />
                                </linearGradient>
                                <linearGradient id="bwfFrontEdge" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor={isLight ? '#0d4a44' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.98 : 0.32} />
                                  <stop offset="100%" stopColor={isLight ? '#082f2c' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.98 : 0.08} />
                                </linearGradient>
                                <radialGradient id="shuttleHalo" cx="50%" cy="50%" r="50%">
                                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                                  <stop offset="45%" stopColor={isLight ? '#fef08a' : 'var(--athlon-primary)'} stopOpacity="0.65" />
                                  <stop offset="100%" stopColor={isLight ? '#fef08a' : 'var(--athlon-primary)'} stopOpacity="0" />
                                </radialGradient>
                                <filter id="courtSoftShadow" x="-15%" y="-15%" width="130%" height="130%">
                                  <feGaussianBlur stdDeviation="8" />
                                </filter>
                              </defs>

                              {/* Ground Drop Shadow beneath 3D Court Slab */}
                              <path
                                d={pts(matShadow)}
                                fill={isLight ? 'rgba(15, 23, 42, 0.24)' : 'rgba(0, 0, 0, 0.6)'}
                                filter="url(#courtSoftShadow)"
                              />

                              {/* 3D Extruded Front Edge of Court Slab */}
                              <path
                                d={`M ${matTop[3].x} ${matTop[3].y} L ${matTop[2].x} ${matTop[2].y} L ${matBot[2].x} ${matBot[2].y} L ${matBot[3].x} ${matBot[3].y} Z`}
                                fill="url(#bwfFrontEdge)"
                                stroke={isLight ? '#0f766e' : 'var(--athlon-primary)'}
                                strokeWidth="0.9"
                                strokeOpacity={isLight ? 0.6 : 0.4}
                              />

                              {/* Outer Run-Off Court Mat Surface */}
                              <path
                                d={pts(matTop)}
                                fill="url(#bwfMatSurface)"
                                stroke={isLight ? '#14b8a6' : 'var(--athlon-primary)'}
                                strokeWidth="1.2"
                                strokeOpacity={isLight ? 0.65 : 0.45}
                              />

                              {/* Inner BWF Playing Court Surface */}
                              <path
                                d={pts(court)}
                                fill="url(#bwfPlaySurface)"
                              />

                              {/* Official BWF Court Markings (Vertical Orientation) */}
                              <g stroke="#ffffff" strokeOpacity={isLight ? 0.96 : 0.9} strokeLinecap="round" strokeLinejoin="round">
                                {/* Outer Doubles Boundary */}
                                <motion.path
                                  d={pts(court)}
                                  strokeWidth="1.8"
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ duration: 0.9, ease: 'easeOut' }}
                                />
                                {/* Singles Sidelines (w = Â±2.59) */}
                                <motion.path
                                  d={seg(vproj(-2.59, -6.7), vproj(-2.59, 6.7))}
                                  strokeWidth="1.15"
                                  strokeOpacity="0.8"
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ duration: 0.75, delay: 0.12 }}
                                />
                                <motion.path
                                  d={seg(vproj(2.59, -6.7), vproj(2.59, 6.7))}
                                  strokeWidth="1.15"
                                  strokeOpacity="0.8"
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ duration: 0.75, delay: 0.12 }}
                                />
                                {/* Doubles Long Service Lines (l = Â±5.94) */}
                                <motion.path
                                  d={seg(vproj(-3.05, -5.94), vproj(3.05, -5.94))}
                                  strokeWidth="1.15"
                                  strokeOpacity="0.8"
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ duration: 0.65, delay: 0.2 }}
                                />
                                <motion.path
                                  d={seg(vproj(-3.05, 5.94), vproj(3.05, 5.94))}
                                  strokeWidth="1.15"
                                  strokeOpacity="0.8"
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ duration: 0.65, delay: 0.2 }}
                                />
                                {/* Short Service Lines (l = Â±1.98) */}
                                <motion.path
                                  d={seg(vproj(-3.05, -1.98), vproj(3.05, -1.98))}
                                  strokeWidth="1.35"
                                  strokeOpacity="0.9"
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ duration: 0.65, delay: 0.25 }}
                                />
                                <motion.path
                                  d={seg(vproj(-3.05, 1.98), vproj(3.05, 1.98))}
                                  strokeWidth="1.35"
                                  strokeOpacity="0.9"
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ duration: 0.65, delay: 0.25 }}
                                />
                                {/* Center Service Lines (short service line to baseline only) */}
                                <motion.path
                                  d={seg(vproj(0, -6.7), vproj(0, -1.98))}
                                  strokeWidth="1.25"
                                  strokeOpacity="0.85"
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ duration: 0.6, delay: 0.3 }}
                                />
                                <motion.path
                                  d={seg(vproj(0, 1.98), vproj(0, 6.7))}
                                  strokeWidth="1.25"
                                  strokeOpacity="0.85"
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ duration: 0.6, delay: 0.3 }}
                                />
                              </g>

                              {/* Floor Shadow Line directly beneath Net */}
                              <path
                                d={seg(vproj(-3.05, 0, 0), vproj(3.05, 0, 0))}
                                stroke="currentColor"
                                className="text-black/25 dark:text-black/50"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                              />

                              {/* Far Team Doubles Players (Rendered BEHIND the 3D Net) */}
                              {renderBadmintonPlayer({
                                keyName: 'bd-p1-far-left',
                                positions: p1Base,
                                posTimes: [0, 0.12, 0.25, 0.5, 0.75, 1],
                                jerseyColor: '#1d4ed8',
                                jerseyTrim: '#93c5fd',
                                shortsColor: '#0f172a',
                                skinColor: '#f1c29b',
                                hairColor: '#1e293b',
                                scale: 0.78,
                                isFar: true,
                                racketSide: 1,
                                swingAngles: [40, -46, 12, 6, 6, -32, 40],
                                swingTimes: [0, 0.045, 0.12, 0.25, 0.88, 0.96, 1],
                                torsoLean: [8, -7, 0, 0, -6, 8],
                                leanTimes: [0, 0.05, 0.14, 0.85, 0.95, 1],
                                hitPoint: shot1[0],
                                hitDelay: 0,
                              })}
                              {renderBadmintonPlayer({
                                keyName: 'bd-p2-far-right',
                                positions: p2Base,
                                posTimes: [0, 0.25, 0.5, 0.65, 0.75, 1],
                                jerseyColor: '#1d4ed8',
                                jerseyTrim: '#93c5fd',
                                shortsColor: '#0f172a',
                                skinColor: '#d99b6c',
                                hairColor: '#0f172a',
                                scale: 0.81,
                                isFar: true,
                                racketSide: -1,
                                swingAngles: [-8, -8, 30, -42, 10, -8, -8],
                                swingTimes: [0, 0.42, 0.47, 0.525, 0.61, 0.75, 1],
                                torsoLean: [0, 0, 6, -8, 0, 0],
                                leanTimes: [0, 0.42, 0.48, 0.53, 0.64, 1],
                                hitPoint: shot3[0],
                                hitDelay: RALLY_DUR * 0.5,
                              })}

                              {/* 3D Horizontal Badminton Net Assembly */}
                              <g>
                                <line
                                  x1={postLeftBot.x}
                                  y1={postLeftBot.y}
                                  x2={postLeftTop.x}
                                  y2={postLeftTop.y}
                                  stroke={isLight ? '#1e293b' : 'var(--athlon-primary)'}
                                  strokeWidth="2.8"
                                  strokeLinecap="round"
                                />
                                <path
                                  d={pts(netQuad)}
                                  fill={isLight ? '#0f172a' : 'var(--athlon-primary)'}
                                  fillOpacity={isLight ? 0.24 : 0.1}
                                  stroke={isLight ? '#334155' : 'var(--athlon-primary)'}
                                  strokeWidth="0.9"
                                  strokeOpacity={isLight ? 0.65 : 0.5}
                                />
                                {netVerts.map((wPos) => (
                                  <path
                                    key={`nv-${wPos}`}
                                    d={seg(vproj(wPos, 0, 0.76), vproj(wPos, 0, 1.5))}
                                    stroke={isLight ? '#ffffff' : 'var(--athlon-primary)'}
                                    strokeWidth="0.65"
                                    strokeOpacity={isLight ? 0.45 : 0.4}
                                  />
                                ))}
                                {netHoriz.map((zPos) => (
                                  <path
                                    key={`nh-${zPos}`}
                                    d={seg(vproj(-3.05, 0, zPos), vproj(3.05, 0, zPos))}
                                    stroke={isLight ? '#ffffff' : 'var(--athlon-primary)'}
                                    strokeWidth="0.65"
                                    strokeOpacity={isLight ? 0.45 : 0.4}
                                  />
                                ))}
                                <path
                                  d={pts(netTapeQuad)}
                                  fill="#ffffff"
                                  fillOpacity="0.96"
                                />
                                <line
                                  x1={postRightBot.x}
                                  y1={postRightBot.y}
                                  x2={postRightTop.x}
                                  y2={postRightTop.y}
                                  stroke={isLight ? '#1e293b' : 'var(--athlon-primary)'}
                                  strokeWidth="2.8"
                                  strokeLinecap="round"
                                />
                              </g>

                              {/* Near Team Doubles Players (Rendered IN FRONT OF the 3D Net) */}
                              {renderBadmintonPlayer({
                                keyName: 'bd-p4-near-left',
                                positions: p4Base,
                                posTimes: [0, 0.25, 0.5, 0.75, 0.88, 1],
                                jerseyColor: '#dc2626',
                                jerseyTrim: '#fca5a5',
                                shortsColor: '#1e293b',
                                skinColor: '#e8b48a',
                                hairColor: '#1c1917',
                                scale: 1.04,
                                isFar: false,
                                racketSide: 1,
                                swingAngles: [8, 8, -32, 44, -10, 8],
                                swingTimes: [0, 0.67, 0.72, 0.775, 0.86, 1],
                                torsoLean: [0, 0, -6, 8, 0, 0],
                                leanTimes: [0, 0.67, 0.73, 0.78, 0.88, 1],
                                hitPoint: shot4[0],
                                hitDelay: RALLY_DUR * 0.75,
                              })}
                              {renderBadmintonPlayer({
                                keyName: 'bd-p3-near-right',
                                positions: p3Base,
                                posTimes: [0, 0.25, 0.38, 0.5, 0.75, 1],
                                jerseyColor: '#dc2626',
                                jerseyTrim: '#fca5a5',
                                shortsColor: '#1e293b',
                                skinColor: '#f1c29b',
                                hairColor: '#0f172a',
                                scale: 1.08,
                                isFar: false,
                                racketSide: 1,
                                swingAngles: [8, 8, -34, 46, -12, 8, 8],
                                swingTimes: [0, 0.17, 0.22, 0.275, 0.36, 0.5, 1],
                                torsoLean: [0, 0, -7, 9, 0, 0],
                                leanTimes: [0, 0.17, 0.23, 0.28, 0.38, 1],
                                hitPoint: shot2[0],
                                hitDelay: RALLY_DUR * 0.25,
                              })}

                              {/* Realistic Feather Badminton Shuttlecock on Smooth Parabolic 4-Shot Rally */}
                              <motion.g
                                animate={{
                                  x: fwdPts.map((p) => p.x),
                                  y: fwdPts.map((p) => p.y),
                                  rotate: shuttleAngles,
                                }}
                                transition={{
                                  duration: RALLY_DUR,
                                  repeat: Infinity,
                                  ease: 'linear',
                                }}
                              >
                                <g transform="scale(0.66)">
                                  <circle r="11" fill="url(#shuttleHalo)" opacity="0.38" />
                                  {/* Conical White Feather Skirt (Scalloped Feather Tips) */}
                                  <path
                                    d="M 1.5 -2.6 L -9.8 -5.8 Q -11.4 -3.6 -10.2 -2.2 Q -11.8 0 -10.2 2.2 Q -11.4 3.6 -9.8 5.8 L 1.5 2.6 Z"
                                    fill="#ffffff"
                                    stroke="#334155"
                                    strokeWidth="0.65"
                                    strokeLinejoin="round"
                                  />
                                  {/* Individual Feather Quills Radiating from Cork */}
                                  <line x1="1" y1="-1.8" x2="-9.6" y2="-4.2" stroke="#94a3b8" strokeWidth="0.55" />
                                  <line x1="1" y1="-0.7" x2="-10.1" y2="-1.5" stroke="#94a3b8" strokeWidth="0.55" />
                                  <line x1="1" y1="0.7" x2="-10.1" y2="1.5" stroke="#94a3b8" strokeWidth="0.55" />
                                  <line x1="1" y1="1.8" x2="-9.6" y2="4.2" stroke="#94a3b8" strokeWidth="0.55" />
                                  {/* Classic Double Thread Stitching Bands */}
                                  <path d="M -2.2 -3.3 Q -1.6 0 -2.2 3.3" stroke="#cbd5e1" strokeWidth="0.65" fill="none" />
                                  <path d="M -5.4 -4.2 Q -4.8 0 -5.4 4.2" stroke="#cbd5e1" strokeWidth="0.65" fill="none" />
                                  {/* Cork Collar Band */}
                                  <path d="M 1.4 -2.7 Q 2.1 0 1.4 2.7" stroke="#dc2626" strokeWidth="1.25" strokeLinecap="round" fill="none" />
                                  {/* Rounded Cork Nose */}
                                  <path
                                    d="M 1.7 -2.65 C 4.9 -2.65, 5.4 -1.4, 5.4 0 C 5.4 1.4, 4.9 2.65, 1.7 2.65 Z"
                                    fill="#f8fafc"
                                    stroke="#334155"
                                    strokeWidth="0.55"
                                  />
                                  {/* Cork Specular Highlight */}
                                  <ellipse cx="3.4" cy="-0.9" rx="1.2" ry="0.6" fill="#ffffff" />
                                </g>
                              </motion.g>
                            </svg>
                          </motion.div>
                        ) : heroSportScene === 'cricket' ? (
                          <motion.div
                            key="cricket-3d"
                            initial={{ opacity: 0, y: 10, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.97 }}
                            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                            className="relative z-10 w-full max-w-[440px]"
                          >
                            {(() => {
                              // Redesigned Vertical 3D International Cricket Stadium & 22-Yard Pitch
                              const cSquare = [
                                vproj(-1.85, -4.35),
                                vproj(1.85, -4.35),
                                vproj(1.85, 4.35),
                                vproj(-1.85, 4.35),
                              ];
                              const cPitch = [
                                vproj(-0.62, -4.15),
                                vproj(0.62, -4.15),
                                vproj(0.62, 4.15),
                                vproj(-0.62, 4.15),
                              ];
                              const wicketOffset = [-0.22, 0, 0.22];

                              // ── 1-OVER (6-BALL) LIVE CRICKET MATCH DEMONSTRATION ──
                              // 11 Fielders (Bowler + Keeper + 9 Fielders) vs 2 Batsmen (Striker + Non-Striker)
                              const CRICKET_DUR = 3.5;

                              const sampleCricketSeg = (
                                from: [number, number, number],
                                to: [number, number, number],
                                peakZ: number,
                                steps: number
                              ) => {
                                const out: { x: number; y: number }[] = [];
                                for (let i = 0; i < steps; i++) {
                                  const u = i / steps;
                                  const w = from[0] + (to[0] - from[0]) * u;
                                  const l = from[1] + (to[1] - from[1]) * u;
                                  const baseZ = from[2] + (to[2] - from[2]) * u;
                                  const z = baseZ + 4 * u * (1 - u) * (peakZ - (from[2] + to[2]) * 0.5);
                                  out.push(vproj(w, l, z));
                                }
                                return out;
                              };

                              type CricketBallSpec = {
                                badge: string;
                                shotName: string;
                                bounce: [number, number, number];
                                bat: [number, number, number];
                                target: [number, number, number];
                                peakZ: number;
                                returnTo?: [number, number, number];
                                batSwing: number[];
                                isRun: boolean;
                                reactFielders: Record<string, [number, number]>;
                              };

                              const overBalls: CricketBallSpec[] = [
                                {
                                  badge: '4',
                                  shotName: 'Cover Drive',
                                  bounce: [-0.08, 1.45, 0.05],
                                  bat: [-0.1, 3.15, 0.52],
                                  target: [-4.45, -1.1, 0.1],
                                  peakZ: 0.45,
                                  batSwing: [-14, -28, -76, -52, -14],
                                  isRun: false,
                                  reactFielders: {
                                    cover: [-3.75, -0.95],
                                    point: [-3.25, 1.05],
                                    midoff: [-2.25, -1.8],
                                  },
                                },
                                {
                                  badge: '1',
                                  shotName: 'Quick Single',
                                  bounce: [0.06, 1.65, 0.05],
                                  bat: [0.08, 3.15, 0.58],
                                  target: [2.25, 0.35, 0.1],
                                  peakZ: 0.68,
                                  returnTo: [0.0, 4.45, 0.75],
                                  batSwing: [-12, -20, 68, 42, -12],
                                  isRun: true,
                                  reactFielders: {
                                    midwicket: [2.25, 0.35],
                                    midon: [1.7, -1.0],
                                    deepsqleg: [3.4, 1.8],
                                  },
                                },
                                {
                                  badge: '6',
                                  shotName: 'Straight Six',
                                  bounce: [-0.05, 1.85, 0.05],
                                  bat: [-0.06, 3.1, 0.62],
                                  target: [-2.65, -5.55, 0.25],
                                  peakZ: 4.35,
                                  batSwing: [-16, -34, -92, -65, -16],
                                  isRun: false,
                                  reactFielders: {
                                    longoff: [-2.65, -5.3],
                                    midoff: [-1.95, -3.55],
                                    cover: [-2.8, -1.6],
                                  },
                                },
                                {
                                  badge: '•',
                                  shotName: 'Cut to Point',
                                  bounce: [-0.2, 0.65, 0.05],
                                  bat: [-0.22, 3.2, 0.82],
                                  target: [-2.25, 2.35, 0.18],
                                  peakZ: 0.55,
                                  returnTo: [-0.2, -3.3, 0.85],
                                  batSwing: [-10, -24, -64, -36, -10],
                                  isRun: false,
                                  reactFielders: {
                                    point: [-2.25, 2.35],
                                    cover: [-2.45, 0.95],
                                    slip: [-1.35, 3.85],
                                  },
                                },
                                {
                                  badge: '2',
                                  shotName: 'Leg Flick',
                                  bounce: [0.14, 1.9, 0.05],
                                  bat: [0.14, 3.2, 0.55],
                                  target: [3.75, 2.25, 0.1],
                                  peakZ: 0.52,
                                  returnTo: [0.0, 4.45, 0.8],
                                  batSwing: [-12, -22, 78, 50, -12],
                                  isRun: true,
                                  reactFielders: {
                                    deepsqleg: [3.75, 2.25],
                                    midwicket: [3.0, 1.2],
                                    deepmw: [4.0, 0.45],
                                  },
                                },
                                {
                                  badge: '6',
                                  shotName: 'Pull Shot Six',
                                  bounce: [0.08, 0.35, 0.05],
                                  bat: [0.08, 3.25, 0.95],
                                  target: [4.45, -1.45, 0.25],
                                  peakZ: 4.2,
                                  batSwing: [-18, -36, 96, 68, -18],
                                  isRun: false,
                                  reactFielders: {
                                    deepmw: [4.35, -1.4],
                                    midwicket: [3.2, -0.5],
                                    midon: [2.25, -2.1],
                                  },
                                },
                              ];

                              const activeBall = overBalls[cricketBallIdx];
                              const pRelease: [number, number, number] = [-0.18, -3.55, 1.48];

                              // 28-frame synchronized timeline for current delivery
                              const runupBall = sampleCricketSeg([-0.32, -5.2, 0.95], pRelease, 1.32, 6);
                              const deliveryBall = sampleCricketSeg(pRelease, activeBall.bounce, 0.82, 4);
                              const riseBall = sampleCricketSeg(activeBall.bounce, activeBall.bat, 0.52, 2);
                              const shotBall = activeBall.returnTo
                                ? [
                                    ...sampleCricketSeg(activeBall.bat, activeBall.target, activeBall.peakZ, 8),
                                    ...sampleCricketSeg(activeBall.target, activeBall.returnTo, 1.15, 6),
                                  ]
                                : sampleCricketSeg(activeBall.bat, activeBall.target, activeBall.peakZ, 14);
                              const endPt = vproj(
                                (activeBall.returnTo || activeBall.target)[0],
                                (activeBall.returnTo || activeBall.target)[1],
                                0.14
                              );
                              const ballPath = [...runupBall, ...deliveryBall, ...riseBall, ...shotBall, endPt, endPt];
                              const ballOpacity = ballPath.map((_, i) => (i < 5 ? 0 : i === 5 ? 0.9 : i >= 26 ? 0 : 1));

                              // Bowler, Batsmen & 9 Outfielders (Total = 11 Fielders + 2 Batsmen)
                              const bowlerPos = [
                                vproj(-0.32, -5.2),
                                vproj(-0.24, -3.6),
                                vproj(-0.18, -2.55),
                                vproj(-0.24, -2.95),
                                vproj(-0.32, -5.2),
                              ];
                              const strikerPos = activeBall.isRun
                                ? [vproj(0.26, 3.32), vproj(0.22, 3.18), vproj(0.3, 0.35), vproj(0.3, 0.35), vproj(0.26, 3.32)]
                                : [vproj(0.26, 3.32), vproj(0.22, 3.18), vproj(0.22, 3.18), vproj(0.26, 3.32)];
                              const strikerTimes = activeBall.isRun ? [0, 0.41, 0.72, 0.86, 1] : [0, 0.41, 0.62, 1];

                              const nonStrikerPos = activeBall.isRun
                                ? [vproj(0.76, -3.2), vproj(0.78, -2.5), vproj(0.74, 0.5), vproj(0.74, 0.5), vproj(0.76, -3.2)]
                                : [vproj(0.76, -3.2), vproj(0.78, -2.55), vproj(0.8, -2.1), vproj(0.76, -3.2)];
                              const nonStrikerTimes = activeBall.isRun ? [0, 0.35, 0.72, 0.86, 1] : [0, 0.3, 0.55, 1];

                              const keeperShiftW = activeBall.target[0] < 0 ? -0.22 : 0.22;
                              const keeperPos = [
                                vproj(0.0, 4.55),
                                vproj(keeperShiftW, 4.48),
                                vproj(keeperShiftW, 4.48),
                                vproj(0.0, 4.55),
                              ];

                              // 9 Authentic Textbook Fielding Positions (6 Inside 30-Yard Circle + 3 Boundary Riders; + Bowler + Keeper = 11)
                              // Off-Side = Left (w < 0), Leg-Side = Right (w > 0) for Right-Handed Striker at Near End
                              const outfieldRoster: { id: string; base: [number, number]; scale: number; away?: boolean }[] = [
                                { id: 'longoff', base: [-2.55, -4.95], scale: 0.58 },
                                { id: 'midoff', base: [-1.55, -2.25], scale: 0.65 },
                                { id: 'midon', base: [1.55, -2.2], scale: 0.65 },
                                { id: 'deepmw', base: [4.15, -1.1], scale: 0.68 },
                                { id: 'cover', base: [-2.45, -0.1], scale: 0.7 },
                                { id: 'midwicket', base: [2.45, 0.3], scale: 0.71 },
                                { id: 'deepsqleg', base: [3.9, 2.35], scale: 0.75 },
                                { id: 'point', base: [-2.3, 2.5], scale: 0.76 },
                                { id: 'slip', base: [-0.95, 4.45], scale: 0.84, away: true },
                              ];

                              // Compact 3D Cricketer Renderer (Batsman, Bowler, Keeper, Fielder)
                              const renderCricketer = ({
                                keyName,
                                role,
                                positions,
                                posTimes,
                                jerseyColor,
                                pantsColor,
                                helmetColor,
                                scale,
                                facingAway,
                                armAngles,
                                armTimes,
                              }: {
                                keyName: string;
                                role: 'batsman' | 'bowler' | 'keeper' | 'fielder';
                                positions: { x: number; y: number }[];
                                posTimes?: number[];
                                jerseyColor: string;
                                pantsColor: string;
                                helmetColor?: string;
                                scale: number;
                                facingAway: boolean;
                                armAngles?: number[];
                                armTimes?: number[];
                              }) => {
                                const isStatic = positions.length === 1;
                                const content = (
                                  <g transform={`scale(${scale})`}>
                                    {/* Grounded Shadow */}
                                    <ellipse cx="0" cy="1.2" rx="8.2" ry="3" fill="rgba(10, 42, 22, 0.4)" />

                                    {/* Legs / Batting Pads */}
                                    {role === 'batsman' ? (
                                      <>
                                        <rect x="-5.4" y="-11" width="3.8" height="10.5" rx="1.6" fill="#f8fafc" stroke="#334155" strokeWidth="0.55" />
                                        <rect x="1.6" y="-11" width="3.8" height="10.5" rx="1.6" fill="#f8fafc" stroke="#334155" strokeWidth="0.55" />
                                      </>
                                    ) : (
                                      <>
                                        <path
                                          d={role === 'keeper' ? 'M -3.8 -8.5 Q -6 -4.5 -4.5 -0.4' : 'M -3.2 -10 L -3.8 -0.4'}
                                          stroke={pantsColor}
                                          strokeWidth="2.9"
                                          strokeLinecap="round"
                                          fill="none"
                                        />
                                        <path
                                          d={role === 'keeper' ? 'M 3.8 -8.5 Q 6 -4.5 4.5 -0.4' : 'M 3.2 -10 L 3.8 -0.4'}
                                          stroke={pantsColor}
                                          strokeWidth="2.9"
                                          strokeLinecap="round"
                                          fill="none"
                                        />
                                      </>
                                    )}

                                    {/* Shoes */}
                                    <ellipse cx="-3.8" cy="0.2" rx="2.7" ry="1.25" fill="#ffffff" stroke="#0f172a" strokeWidth="0.5" />
                                    <ellipse cx="3.8" cy="0.4" rx="2.7" ry="1.25" fill="#ffffff" stroke="#0f172a" strokeWidth="0.5" />

                                    {/* Jersey Torso */}
                                    <path
                                      d={
                                        role === 'keeper'
                                          ? 'M -6.2 -19.5 Q 0 -21 6.2 -19.5 L 5.4 -9.5 L -5.4 -9.5 Z'
                                          : 'M -6 -22.5 Q 0 -24 6 -22.5 L 5.2 -11 L -5.2 -11 Z'
                                      }
                                      fill={jerseyColor}
                                      stroke="#0f172a"
                                      strokeWidth="0.55"
                                      strokeLinejoin="round"
                                    />

                                    {/* Role-specific Arms & Equipment */}
                                    {role === 'batsman' && (
                                      <motion.g
                                        style={{ transformOrigin: '-4px -20px' }}
                                        animate={armAngles ? { rotate: armAngles } : undefined}
                                        transition={
                                          armAngles
                                            ? { duration: CRICKET_DUR, times: armTimes, ease: 'easeInOut' }
                                            : undefined
                                        }
                                      >
                                        <path d="M -5.2 -20.5 L -8.5 -14.5 L -4.5 -13" stroke={jerseyColor} strokeWidth="2.3" strokeLinecap="round" fill="none" />
                                        <circle cx="-6.2" cy="-13.8" r="2" fill="#f8fafc" stroke="#334155" strokeWidth="0.45" />
                                        <g transform="translate(-6.2, -13.8) rotate(22)">
                                          <line x1="0" y1="0" x2="0" y2="-5.5" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" />
                                          <rect x="-2.1" y="-17.5" width="4.2" height="12.5" rx="1.1" fill="#e5c08b" stroke="#78350f" strokeWidth="0.6" />
                                        </g>
                                      </motion.g>
                                    )}

                                    {role === 'bowler' && (
                                      <motion.g
                                        style={{ transformOrigin: '5.5px -21px' }}
                                        animate={armAngles ? { rotate: armAngles } : undefined}
                                        transition={
                                          armAngles
                                            ? { duration: CRICKET_DUR, times: armTimes, ease: 'easeInOut' }
                                            : undefined
                                        }
                                      >
                                        <path d="M 5.5 -21 L 9.5 -30.5" stroke="#e8b48a" strokeWidth="2.3" strokeLinecap="round" />
                                      </motion.g>
                                    )}

                                    {role === 'keeper' && (
                                      <>
                                        <path d="M -5.5 -18 L -8.5 -12" stroke={jerseyColor} strokeWidth="2.2" strokeLinecap="round" />
                                        <path d="M 5.5 -18 L 8.5 -12" stroke={jerseyColor} strokeWidth="2.2" strokeLinecap="round" />
                                        <circle cx="-8.8" cy="-11.5" r="2.2" fill="#f8fafc" stroke="#334155" strokeWidth="0.5" />
                                        <circle cx="8.8" cy="-11.5" r="2.2" fill="#f8fafc" stroke="#334155" strokeWidth="0.5" />
                                      </>
                                    )}

                                    {/* Head / Batting Helmet */}
                                    <circle
                                      cx="0"
                                      cy={role === 'keeper' ? -24 : -27}
                                      r="4.2"
                                      fill={helmetColor || '#e8b48a'}
                                      stroke="#0f172a"
                                      strokeWidth="0.55"
                                    />
                                    {helmetColor ? (
                                      <path
                                        d={
                                          facingAway
                                            ? 'M -4.1 -27.2 Q 0 -29.8 4.1 -27.2'
                                            : 'M -4.2 -26.5 Q 0 -24.5 4.2 -26.5'
                                        }
                                        stroke="#0f172a"
                                        strokeWidth="1.2"
                                        fill="none"
                                      />
                                    ) : (
                                      <path
                                        d={
                                          role === 'keeper'
                                            ? 'M -4 -24.8 Q 0 -29.2 4 -24.8 Z'
                                            : 'M -4 -27.8 Q 0 -32.2 4 -27.8 Z'
                                        }
                                        fill="#1e293b"
                                      />
                                    )}
                                  </g>
                                );

                                if (isStatic) {
                                  return (
                                    <g key={keyName} transform={`translate(${positions[0].x}, ${positions[0].y})`}>
                                      {content}
                                    </g>
                                  );
                                }
                                return (
                                  <motion.g
                                    key={keyName}
                                    initial={{ x: positions[0].x, y: positions[0].y }}
                                    animate={{
                                      x: positions.map((p) => p.x),
                                      y: positions.map((p) => p.y),
                                    }}
                                    transition={{
                                      duration: CRICKET_DUR,
                                      times: posTimes,
                                      ease: 'easeInOut',
                                    }}
                                  >
                                    {content}
                                  </motion.g>
                                );
                              };

                              return (
                                <svg
                                  viewBox="0 0 460 350"
                                  fill="none"
                                  xmlns="http://www.w3.org/2000/svg"
                                  className="w-full h-auto overflow-visible"
                                >
                                  <defs>
                                    <radialGradient id="cricketTurfRadial" cx="50%" cy="48%" r="54%">
                                      <stop offset="0%" stopColor={isLight ? '#22c55e' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.96 : 0.34} />
                                      <stop offset="65%" stopColor={isLight ? '#16a34a' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.96 : 0.22} />
                                      <stop offset="100%" stopColor={isLight ? '#15803d' : 'var(--athlon-primary)'} stopOpacity={isLight ? 1 : 0.14} />
                                    </radialGradient>
                                    <linearGradient id="cricketBowlRim" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="0%" stopColor={isLight ? '#e2e8f0' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.98 : 0.16} />
                                      <stop offset="100%" stopColor={isLight ? '#cbd5e1' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.98 : 0.36} />
                                    </linearGradient>
                                    <linearGradient id="cricketWallGrad" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="0%" stopColor={isLight ? '#94a3b8' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.95 : 0.34} />
                                      <stop offset="100%" stopColor={isLight ? '#64748b' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.95 : 0.06} />
                                    </linearGradient>
                                    <linearGradient id="cricketPitchClay" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="0%" stopColor="#ebd3a7" stopOpacity={isLight ? 0.96 : 0.52} />
                                      <stop offset="50%" stopColor="#dfbe87" stopOpacity={isLight ? 0.98 : 0.68} />
                                      <stop offset="100%" stopColor="#cfa76c" stopOpacity={isLight ? 0.96 : 0.6} />
                                    </linearGradient>
                                    <radialGradient id="cricketBallGlow" cx="50%" cy="50%" r="50%">
                                      <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                                      <stop offset="45%" stopColor="#ef4444" stopOpacity="0.78" />
                                      <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
                                    </radialGradient>
                                    <filter id="cricketSoftShadow" x="-15%" y="-15%" width="130%" height="130%">
                                      <feGaussianBlur stdDeviation="9" />
                                    </filter>
                                    <clipPath id="cricketOutfieldClip">
                                      <ellipse cx="230" cy="196" rx="176" ry="116" />
                                    </clipPath>
                                  </defs>

                                  {/* Ground Drop Shadow beneath 3D Stadium Bowl */}
                                  <ellipse
                                    cx="230"
                                    cy="224"
                                    rx="202"
                                    ry="128"
                                    fill={isLight ? 'rgba(15, 23, 42, 0.22)' : 'rgba(0, 0, 0, 0.65)'}
                                    filter="url(#cricketSoftShadow)"
                                  />

                                  {/* 3D Extruded Outer Stadium Bowl Front Wall */}
                                  <path
                                    d="M 28 196 A 202 132 0 0 0 432 196 L 432 214 A 202 132 0 0 1 28 214 Z"
                                    fill="url(#cricketWallGrad)"
                                    stroke={isLight ? '#94a3b8' : 'var(--athlon-primary)'}
                                    strokeWidth="1"
                                    strokeOpacity={isLight ? 0.8 : 0.45}
                                  />

                                  {/* Raised Stadium Seating Gallery Rim */}
                                  <ellipse
                                    cx="230"
                                    cy="196"
                                    rx="202"
                                    ry="132"
                                    fill="url(#cricketBowlRim)"
                                    stroke={isLight ? '#94a3b8' : 'var(--athlon-primary)'}
                                    strokeWidth="1.25"
                                    strokeOpacity={isLight ? 0.8 : 0.55}
                                  />
                                  {/* Subtle Mid-Tier Seating Ring */}
                                  <ellipse
                                    cx="230"
                                    cy="196"
                                    rx="190"
                                    ry="124"
                                    stroke={isLight ? '#64748b' : 'var(--athlon-primary)'}
                                    strokeWidth="0.85"
                                    strokeOpacity={isLight ? 0.45 : 0.35}
                                    strokeDasharray="3 5"
                                  />

                                  {/* Recessed Inner Outfield Turf */}
                                  <ellipse
                                    cx="230"
                                    cy="196"
                                    rx="176"
                                    ry="116"
                                    fill="url(#cricketTurfRadial)"
                                    stroke={isLight ? '#15803d' : 'var(--athlon-primary)'}
                                    strokeWidth="1.2"
                                    strokeOpacity={isLight ? 0.85 : 0.55}
                                  />

                                  {/* Concentric + Striped Broadcast Outfield Mowing Pattern */}
                                  <g clipPath="url(#cricketOutfieldClip)">
                                    {[148, 118, 88].map((r, idx) => (
                                      <ellipse
                                        key={`mow-ring-${r}`}
                                        cx="230"
                                        cy="196"
                                        rx={r}
                                        ry={Math.round(r * 0.66)}
                                        stroke={isLight ? '#14532d' : 'var(--athlon-primary)'}
                                        strokeWidth="10"
                                        strokeOpacity={isLight ? (idx % 2 === 0 ? 0.1 : 0.06) : (idx % 2 === 0 ? 0.08 : 0.05)}
                                      />
                                    ))}
                                    {[-130, -86, -42, 2, 46, 90, 134].map((xOff) => (
                                      <rect
                                        key={`mow-v-${xOff}`}
                                        x={230 + xOff - 11}
                                        y="78"
                                        width="22"
                                        height="236"
                                        fill={isLight ? '#14532d' : 'var(--athlon-primary)'}
                                        opacity={isLight ? 0.07 : 0.06}
                                      />
                                    ))}
                                  </g>

                                  {/* Outer Boundary Rope with Cushion Markers */}
                                  <motion.ellipse
                                    cx="230"
                                    cy="196"
                                    rx="164"
                                    ry="107"
                                    stroke="#ffffff"
                                    strokeOpacity={isLight ? 0.96 : 0.95}
                                    strokeWidth="1.9"
                                    initial={{ pathLength: 0 }}
                                    animate={{ pathLength: 1 }}
                                    transition={{ duration: 0.95, ease: 'easeOut' }}
                                  />

                                  {/* Authentic ICC 30-Yard Powerplay Circle (Stadium Pill Shape) */}
                                  <motion.path
                                    d="M 142 162 A 88 46 0 0 1 318 162 L 318 226 A 88 48 0 0 1 142 226 Z"
                                    stroke="#ffffff"
                                    strokeOpacity={isLight ? 0.82 : 0.75}
                                    strokeWidth="1.2"
                                    strokeDasharray="5 5"
                                    initial={{ pathLength: 0 }}
                                    animate={{ pathLength: 1 }}
                                    transition={{ duration: 0.9, delay: 0.12 }}
                                  />

                                  {/* Center Square Block (with Subtle Adjacent Practice Strips) */}
                                  <path
                                    d={pts(cSquare)}
                                    fill={isLight ? '#15803d' : 'var(--athlon-primary)'}
                                    fillOpacity={isLight ? 0.22 : 0.1}
                                    stroke={isLight ? '#14532d' : 'var(--athlon-primary)'}
                                    strokeWidth="0.7"
                                    strokeOpacity="0.3"
                                  />
                                  <path
                                    d={seg(vproj(-1.22, -4.2), vproj(-1.22, 4.2))}
                                    stroke={isLight ? '#14532d' : 'var(--athlon-primary)'}
                                    strokeWidth="0.6"
                                    strokeOpacity="0.22"
                                  />
                                  <path
                                    d={seg(vproj(1.22, -4.2), vproj(1.22, 4.2))}
                                    stroke={isLight ? '#14532d' : 'var(--athlon-primary)'}
                                    strokeWidth="0.6"
                                    strokeOpacity="0.22"
                                  />

                                  {/* Active 22-Yard Rolled Clay Pitch Strip */}
                                  <path
                                    d={pts(cPitch)}
                                    fill="url(#cricketPitchClay)"
                                    stroke="#b48a54"
                                    strokeOpacity={isLight ? 0.75 : 0.55}
                                    strokeWidth="0.9"
                                  />

                                  {/* Bowling, Popping, Return & Wide Creases (Both Ends) */}
                                  <g stroke="#ffffff" strokeOpacity="0.96" strokeWidth="1.15" strokeLinecap="round">
                                    {/* Far End Creases */}
                                    <path d={seg(vproj(-0.58, -3.85), vproj(0.58, -3.85))} />
                                    <path d={seg(vproj(-0.76, -3.15), vproj(0.76, -3.15))} />
                                    <path d={seg(vproj(-0.56, -4.1), vproj(-0.56, -3.15))} />
                                    <path d={seg(vproj(0.56, -4.1), vproj(0.56, -3.15))} />
                                    {/* Wide Guidelines Far */}
                                    <path d={seg(vproj(-0.42, -3.85), vproj(-0.42, -3.15))} strokeWidth="0.75" strokeOpacity="0.7" />
                                    <path d={seg(vproj(0.42, -3.85), vproj(0.42, -3.15))} strokeWidth="0.75" strokeOpacity="0.7" />

                                    {/* Near End Creases */}
                                    <path d={seg(vproj(-0.58, 3.85), vproj(0.58, 3.85))} />
                                    <path d={seg(vproj(-0.76, 3.15), vproj(0.76, 3.15))} />
                                    <path d={seg(vproj(-0.56, 3.15), vproj(-0.56, 4.1))} />
                                    <path d={seg(vproj(0.56, 3.15), vproj(0.56, 4.1))} />
                                    {/* Wide Guidelines Near */}
                                    <path d={seg(vproj(-0.42, 3.15), vproj(-0.42, 3.85))} strokeWidth="0.75" strokeOpacity="0.7" />
                                    <path d={seg(vproj(0.42, 3.15), vproj(0.42, 3.85))} strokeWidth="0.75" strokeOpacity="0.7" />
                                  </g>

                                  {/* 3D Stumps & Bails — Far End (Bowler's End) */}
                                  <g>
                                    <path
                                      d={seg(vproj(-0.24, -3.85), vproj(0.24, -3.85))}
                                      stroke="currentColor"
                                      className="text-black/35"
                                      strokeWidth="2.5"
                                      strokeLinecap="round"
                                    />
                                    {wicketOffset.map((wo) => {
                                      const b = vproj(wo, -3.85, 0);
                                      const t = vproj(wo, -3.85, 0.72);
                                      return (
                                        <line
                                          key={`fw-${wo}`}
                                          x1={b.x}
                                          y1={b.y}
                                          x2={t.x}
                                          y2={t.y}
                                          stroke="#f5d08a"
                                          strokeWidth="1.8"
                                          strokeLinecap="round"
                                        />
                                      );
                                    })}
                                    <path
                                      d={seg(vproj(-0.24, -3.85, 0.73), vproj(0.24, -3.85, 0.73))}
                                      stroke="#ffffff"
                                      strokeWidth="1.4"
                                      strokeLinecap="round"
                                    />
                                  </g>

                                  {/* Keyed Per-Delivery 1-Over Match Group (11 Fielders + 2 Batsmen + Ball) */}
                                  <g key={`cricket-ball-${cricketBallIdx}`}>
                                    {/* Far & Mid-Fielders (Rendered in Back-to-Front Depth Order) */}
                                    {outfieldRoster
                                      .filter((f) => f.base[1] < 3.4)
                                      .map((f) => {
                                        const react = activeBall.reactFielders[f.id];
                                        const basePt = vproj(f.base[0], f.base[1]);
                                        const midWalk = vproj(
                                          f.base[0] * 0.94,
                                          f.base[1] + (f.base[1] < 0 ? 0.25 : -0.2)
                                        );
                                        const chasePt = react ? vproj(react[0], react[1]) : midWalk;
                                        return renderCricketer({
                                          keyName: `cr-f-${f.id}-${cricketBallIdx}`,
                                          role: 'fielder',
                                          positions: [basePt, midWalk, chasePt, basePt],
                                          posTimes: [0, 0.42, 0.78, 1],
                                          jerseyColor: '#eab308',
                                          pantsColor: '#1e293b',
                                          scale: f.scale,
                                          facingAway: Boolean(f.away),
                                        });
                                      })}

                                    {/* Bowler (1 of 11 Fielders) */}
                                    {renderCricketer({
                                      keyName: `cr-bowler-${cricketBallIdx}`,
                                      role: 'bowler',
                                      positions: bowlerPos,
                                      posTimes: [0, 0.21, 0.36, 0.65, 1],
                                      jerseyColor: '#eab308',
                                      pantsColor: '#1e293b',
                                      scale: 0.65,
                                      facingAway: false,
                                      armAngles: [-35, -180, -340, -30, -35],
                                      armTimes: [0, 0.14, 0.24, 0.42, 1],
                                    })}

                                    {/* Non-Striker Batsman (1 of 2 Batsmen) */}
                                    {renderCricketer({
                                      keyName: `cr-non-striker-${cricketBallIdx}`,
                                      role: 'batsman',
                                      positions: nonStrikerPos,
                                      posTimes: nonStrikerTimes,
                                      jerseyColor: '#1d4ed8',
                                      pantsColor: '#1e3a8a',
                                      helmetColor: '#1e3a8a',
                                      scale: 0.67,
                                      facingAway: false,
                                    })}

                                    {/* Striker Batsman (2 of 2 Batsmen — Near End Ahead of Stumps) */}
                                    {renderCricketer({
                                      keyName: `cr-striker-${cricketBallIdx}`,
                                      role: 'batsman',
                                      positions: strikerPos,
                                      posTimes: strikerTimes,
                                      jerseyColor: '#1d4ed8',
                                      pantsColor: '#1e3a8a',
                                      helmetColor: '#1e3a8a',
                                      scale: 0.86,
                                      facingAway: true,
                                      armAngles: activeBall.batSwing,
                                      armTimes: [0, 0.36, 0.45, 0.62, 1],
                                    })}

                                    {/* 3D Stumps & Bails — Near End (Striker's End) */}
                                    <g>
                                      <path
                                        d={seg(vproj(-0.25, 3.85), vproj(0.25, 3.85))}
                                        stroke="currentColor"
                                        className="text-black/35"
                                        strokeWidth="3"
                                        strokeLinecap="round"
                                      />
                                      {wicketOffset.map((wo) => {
                                        const b = vproj(wo, 3.85, 0);
                                        const t = vproj(wo, 3.85, 0.78);
                                        return (
                                          <line
                                            key={`nw-${wo}`}
                                            x1={b.x}
                                            y1={b.y}
                                            x2={t.x}
                                            y2={t.y}
                                            stroke="#f5d08a"
                                            strokeWidth="2.3"
                                            strokeLinecap="round"
                                          />
                                        );
                                      })}
                                      <path
                                        d={seg(vproj(-0.25, 3.85, 0.79), vproj(0.25, 3.85, 0.79))}
                                        stroke="#ffffff"
                                        strokeWidth="1.7"
                                        strokeLinecap="round"
                                      />
                                    </g>

                                    {/* Near Fielders Behind Near Stumps: Slip + Wicket-Keeper (Completes 11 Fielders) */}
                                    {outfieldRoster
                                      .filter((f) => f.base[1] >= 3.4)
                                      .map((f) => {
                                        const react = activeBall.reactFielders[f.id];
                                        const basePt = vproj(f.base[0], f.base[1]);
                                        const midWalk = vproj(f.base[0], f.base[1] - 0.15);
                                        const chasePt = react ? vproj(react[0], react[1]) : midWalk;
                                        return renderCricketer({
                                          keyName: `cr-f-${f.id}-${cricketBallIdx}`,
                                          role: 'fielder',
                                          positions: [basePt, midWalk, chasePt, basePt],
                                          posTimes: [0, 0.42, 0.78, 1],
                                          jerseyColor: '#eab308',
                                          pantsColor: '#1e293b',
                                          scale: f.scale,
                                          facingAway: Boolean(f.away),
                                        });
                                      })}

                                    {renderCricketer({
                                      keyName: `cr-keeper-${cricketBallIdx}`,
                                      role: 'keeper',
                                      positions: keeperPos,
                                      posTimes: [0, 0.44, 0.76, 1],
                                      jerseyColor: '#eab308',
                                      pantsColor: '#1e293b',
                                      scale: 0.9,
                                      facingAway: true,
                                    })}

                                    {/* Animated Crimson Leather Cricket Ball with Seam */}
                                    <motion.g
                                      initial={{ x: ballPath[0].x, y: ballPath[0].y, opacity: 0 }}
                                      animate={{
                                        x: ballPath.map((p) => p.x),
                                        y: ballPath.map((p) => p.y),
                                        opacity: ballOpacity,
                                        rotate: ballPath.map((_, idx) => idx * 65),
                                      }}
                                      transition={{ duration: CRICKET_DUR, ease: 'linear' }}
                                    >
                                      <circle r="8" fill="url(#cricketBallGlow)" opacity="0.55" />
                                      <circle r="3.3" fill="#dc2626" stroke="#fca5a5" strokeWidth="0.6" />
                                      <path
                                        d="M -2.2 -1.5 Q 0 0 2.2 1.5"
                                        stroke="#ffffff"
                                        strokeWidth="0.85"
                                        strokeDasharray="1.2 1"
                                        strokeLinecap="round"
                                      />
                                    </motion.g>
                                  </g>
                                </svg>
                              );
                            })()}
                          </motion.div>
                        ) : heroSportScene === 'football' ? (
                          <motion.div
                            key="football-3d"
                            initial={{ opacity: 0, y: 10, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.97 }}
                            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                            className="relative z-10 w-full max-w-[495px]"
                          >
                            {(() => {
                              // Vertical 3D TV-broadcast Football Turf & Goalposts
                              const fOuter = [vproj(-4.1, -7.2), vproj(4.1, -7.2), vproj(4.1, 7.2), vproj(-4.1, 7.2)];
                              const fOuterBot = [vproj(-4.1, -7.2, -0.35), vproj(4.1, -7.2, -0.35), vproj(4.1, 7.2, -0.35), vproj(-4.1, 7.2, -0.35)];
                              const fShadow = [vproj(-4.1, -7.2, -0.78), vproj(4.1, -7.2, -0.78), vproj(4.1, 7.2, -0.78), vproj(-4.1, 7.2, -0.78)];
                              const fPitch = [vproj(-3.55, -6.5), vproj(3.55, -6.5), vproj(3.55, 6.5), vproj(-3.55, 6.5)];

                              // Penalty & Goal boxes
                              const penFar = [vproj(-2.05, -6.5), vproj(2.05, -6.5), vproj(2.05, -4.3), vproj(-2.05, -4.3)];
                              const goalFarBox = [vproj(-1.05, -6.5), vproj(1.05, -6.5), vproj(1.05, -5.6), vproj(-1.05, -5.6)];
                              const penNear = [vproj(-2.05, 4.3), vproj(2.05, 4.3), vproj(2.05, 6.5), vproj(-2.05, 6.5)];
                              const goalNearBox = [vproj(-1.05, 5.6), vproj(1.05, 5.6), vproj(1.05, 6.5), vproj(-1.05, 6.5)];

                              // Far Goalpost 3D frame (l = -6.5, w = -0.82..0.82, z = 0..1.05)
                              const fgLBot = vproj(-0.82, -6.5, 0);
                              const fgLTop = vproj(-0.82, -6.5, 1.05);
                              const fgRBot = vproj(0.82, -6.5, 0);
                              const fgRTop = vproj(0.82, -6.5, 1.05);
                              const fgBackL = vproj(-0.82, -7.1, 0);
                              const fgBackR = vproj(0.82, -7.1, 0);

                              // Near Goalpost 3D frame (l = +6.5, w = -0.82..0.82, z = 0..1.05)
                              const ngLBot = vproj(-0.82, 6.5, 0);
                              const ngLTop = vproj(-0.82, 6.5, 1.05);
                              const ngRBot = vproj(0.82, 6.5, 0);
                              const ngRTop = vproj(0.82, 6.5, 1.05);

                              // ── 5v5 END-TO-END FOOTBALL MATCH (4 Alternating Attacks on Both Goals) ──
                              const FB_DUR = 4.0;

                              const sampleFbArc = (
                                from: [number, number, number],
                                to: [number, number, number],
                                peakZ: number,
                                steps: number
                              ) => {
                                const arr: { x: number; y: number }[] = [];
                                for (let i = 0; i < steps; i++) {
                                  const u = i / steps;
                                  const w = from[0] + (to[0] - from[0]) * u;
                                  const l = from[1] + (to[1] - from[1]) * u;
                                  const baseZ = from[2] + (to[2] - from[2]) * u;
                                  const z = baseZ + 4 * u * (1 - u) * (peakZ - (from[2] + to[2]) * 0.5);
                                  arr.push(vproj(w, l, z));
                                }
                                return arr;
                              };

                              type FootballPlaySpec = {
                                p1: [number, number, number];
                                p2: [number, number, number];
                                p3: [number, number, number];
                                goal: [number, number, number];
                                rest: [number, number, number];
                                shotPeakZ: number;
                                farGkDive: number; // 0 = no dive, +1 = dive right, -1 = dive left
                                nearGkDive: number;
                                attackingFar: boolean;
                              };

                              const fbPlays: FootballPlaySpec[] = [
                                // Play 1: Blue attacks Far Goal -> Curling finish into Far Top-Right
                                {
                                  p1: [-1.55, 3.45, 0.14],
                                  p2: [0.2, 1.15, 0.14],
                                  p3: [0.95, -3.15, 0.14],
                                  goal: [0.48, -6.45, 0.72],
                                  rest: [0.38, -6.72, 0.16],
                                  shotPeakZ: 1.55,
                                  farGkDive: 1,
                                  nearGkDive: 0,
                                  attackingFar: true,
                                },
                                // Play 2: Red counter-attacks Near Goal -> Driven finish into Near Bottom-Left
                                {
                                  p1: [1.75, -2.75, 0.14],
                                  p2: [-1.25, -0.35, 0.14],
                                  p3: [-0.85, 3.05, 0.14],
                                  goal: [-0.48, 6.42, 0.38],
                                  rest: [-0.42, 6.65, 0.16],
                                  shotPeakZ: 0.95,
                                  farGkDive: 0,
                                  nearGkDive: -1,
                                  attackingFar: false,
                                },
                                // Play 3: Blue attacks Far Goal -> Left-wing cutback & Far Top-Left volley
                                {
                                  p1: [1.75, 3.45, 0.14],
                                  p2: [-1.35, 0.85, 0.14],
                                  p3: [-0.95, -3.25, 0.14],
                                  goal: [-0.48, -6.45, 0.75],
                                  rest: [-0.38, -6.72, 0.16],
                                  shotPeakZ: 1.75,
                                  farGkDive: -1,
                                  nearGkDive: 0,
                                  attackingFar: true,
                                },
                                // Play 4: Red counter-attacks Near Goal -> Right-wing curler into Near Top-Right
                                {
                                  p1: [-0.55, -3.55, 0.14],
                                  p2: [1.35, -0.55, 0.14],
                                  p3: [0.95, 2.95, 0.14],
                                  goal: [0.48, 6.42, 0.72],
                                  rest: [0.42, 6.65, 0.16],
                                  shotPeakZ: 1.55,
                                  farGkDive: 0,
                                  nearGkDive: 1,
                                  attackingFar: false,
                                },
                              ];

                              const activeFb = fbPlays[footballPlayIdx];

                              const ballPts = [
                                ...sampleFbArc(activeFb.p1, activeFb.p2, 0.34, 7),
                                ...sampleFbArc(activeFb.p2, activeFb.p3, 0.52, 9),
                                ...sampleFbArc(activeFb.p3, activeFb.goal, activeFb.shotPeakZ, 10),
                                ...sampleFbArc(activeFb.goal, activeFb.rest, 0.42, 3),
                                vproj(activeFb.rest[0], activeFb.rest[1], activeFb.rest[2]),
                                vproj(activeFb.rest[0], activeFb.rest[1], activeFb.rest[2]),
                              ];
                              const fbBallOpacity = ballPts.map((_, i) => (i >= 29 ? 0 : 1));

                              // Compact 3D Footballer Renderer
                              const renderFootballer = ({
                                keyName,
                                positions,
                                posTimes,
                                jerseyColor,
                                shortsColor,
                                scale,
                                facingAway,
                                diveAngle,
                                diveTimes,
                              }: {
                                keyName: string;
                                positions: { x: number; y: number }[];
                                posTimes?: number[];
                                jerseyColor: string;
                                shortsColor: string;
                                scale: number;
                                facingAway: boolean;
                                diveAngle?: number[];
                                diveTimes?: number[];
                              }) => {
                                const isStatic = positions.length === 1;
                                const body = (
                                  <g transform={`scale(${scale})`}>
                                    <ellipse cx="0" cy="1.2" rx="8" ry="3" fill="rgba(5, 46, 22, 0.42)" />
                                    <motion.g
                                      style={{ transformOrigin: '0px -4px' }}
                                      animate={diveAngle ? { rotate: diveAngle } : { y: [0, -1.6, 0, -1.4, 0] }}
                                      transition={
                                        diveAngle
                                          ? { duration: FB_DUR, times: diveTimes, ease: 'easeInOut' }
                                          : { duration: FB_DUR, ease: 'easeInOut' }
                                      }
                                    >
                                      {/* Boots & Socks */}
                                      <ellipse cx="-3.6" cy="0.2" rx="2.6" ry="1.25" fill="#0f172a" />
                                      <ellipse cx="3.6" cy="0.4" rx="2.6" ry="1.25" fill="#0f172a" />
                                      <path d="M -3 -9.5 L -3.6 -0.4" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" />
                                      <path d="M 3 -9.5 L 3.6 -0.2" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" />
                                      {/* Shorts */}
                                      <path d="M -5.4 -14 L 5.4 -14 L 6 -8.2 L 1 -8.2 L 0 -10.2 L -1 -8.2 L -6 -8.2 Z" fill={shortsColor} stroke="#0f172a" strokeWidth="0.5" />
                                      {/* Jersey */}
                                      <path d="M -6.2 -24 Q 0 -25.5 6.2 -24 L 5.4 -13.5 L -5.4 -13.5 Z" fill={jerseyColor} stroke="#0f172a" strokeWidth="0.55" />
                                      <path d="M -5.4 -20.5 L 5.4 -20.5" stroke="#ffffff" strokeWidth="1.4" strokeOpacity="0.85" />
                                      {/* Arms */}
                                      <path d="M -6 -22.5 L -9 -16.5" stroke="#e8b48a" strokeWidth="2.2" strokeLinecap="round" />
                                      <path d="M 6 -22.5 L 9 -16.5" stroke="#e8b48a" strokeWidth="2.2" strokeLinecap="round" />
                                      {/* Head & Hair */}
                                      <circle cx="0" cy="-28.8" r="4.3" fill="#e8b48a" stroke="#0f172a" strokeWidth="0.55" />
                                      <path
                                        d={facingAway ? 'M -4.2 -28.5 A 4.3 4.3 0 1 1 4.2 -28.5 Q 0 -27 -4.2 -28.5 Z' : 'M -4.1 -29.8 Q 0 -34.5 4.1 -29.8 Z'}
                                        fill="#1e293b"
                                      />
                                    </motion.g>
                                  </g>
                                );
                                if (isStatic) {
                                  return (
                                    <g key={keyName} transform={`translate(${positions[0].x}, ${positions[0].y})`}>
                                      {body}
                                    </g>
                                  );
                                }
                                return (
                                  <motion.g
                                    key={keyName}
                                    initial={{ x: positions[0].x, y: positions[0].y }}
                                    animate={{ x: positions.map((p) => p.x), y: positions.map((p) => p.y) }}
                                    transition={{ duration: FB_DUR, times: posTimes, ease: 'easeInOut' }}
                                  >
                                    {body}
                                  </motion.g>
                                );
                              };

                              return (
                                <svg
                                  viewBox="20 22 420 316"
                                  fill="none"
                                  xmlns="http://www.w3.org/2000/svg"
                                  className="w-full h-auto overflow-visible"
                                >
                                  <defs>
                                    <linearGradient id="fbTurfGrad" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="0%" stopColor={isLight ? '#22c55e' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.96 : 0.16} />
                                      <stop offset="100%" stopColor={isLight ? '#15803d' : 'var(--athlon-primary)'} stopOpacity={isLight ? 1 : 0.3} />
                                    </linearGradient>
                                    <linearGradient id="fbEdgeGrad" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="0%" stopColor={isLight ? '#14532d' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.98 : 0.32} />
                                      <stop offset="100%" stopColor={isLight ? '#052e16' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.98 : 0.06} />
                                    </linearGradient>
                                    <radialGradient id="fbBallGlow" cx="50%" cy="50%" r="50%">
                                      <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                                      <stop offset="45%" stopColor={isLight ? '#ffffff' : 'var(--athlon-primary)'} stopOpacity="0.55" />
                                      <stop offset="100%" stopColor={isLight ? '#ffffff' : 'var(--athlon-primary)'} stopOpacity="0" />
                                    </radialGradient>
                                    <radialGradient id="fbBallSphere" cx="35%" cy="30%" r="70%">
                                      <stop offset="0%" stopColor="#ffffff" />
                                      <stop offset="68%" stopColor="#f1f5f9" />
                                      <stop offset="100%" stopColor="#cbd5e1" />
                                    </radialGradient>
                                    <radialGradient id="fbBallShade" cx="32%" cy="28%" r="72%">
                                      <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
                                      <stop offset="65%" stopColor="#0f172a" stopOpacity="0" />
                                      <stop offset="100%" stopColor="#0f172a" stopOpacity="0.32" />
                                    </radialGradient>
                                    <filter id="fbSoftShadow" x="-15%" y="-15%" width="130%" height="130%">
                                      <feGaussianBlur stdDeviation="8" />
                                    </filter>
                                    <clipPath id="fbPitchClip">
                                      <path d={pts(fPitch)} />
                                    </clipPath>
                                  </defs>

                                  {/* Ground Drop Shadow */}
                                  <path
                                    d={pts(fShadow)}
                                    fill={isLight ? 'rgba(15, 23, 42, 0.24)' : 'rgba(0, 0, 0, 0.6)'}
                                    filter="url(#fbSoftShadow)"
                                  />

                                  {/* 3D Extruded Front Slab */}
                                  <path
                                    d={`M ${fOuter[3].x} ${fOuter[3].y} L ${fOuter[2].x} ${fOuter[2].y} L ${fOuterBot[2].x} ${fOuterBot[2].y} L ${fOuterBot[3].x} ${fOuterBot[3].y} Z`}
                                    fill="url(#fbEdgeGrad)"
                                    stroke={isLight ? '#166534' : 'var(--athlon-primary)'}
                                    strokeWidth="0.9"
                                    strokeOpacity={isLight ? 0.7 : 0.4}
                                  />

                                  {/* Outer Turf Apron */}
                                  <path
                                    d={pts(fOuter)}
                                    fill={isLight ? '#166534' : 'var(--athlon-primary)'}
                                    fillOpacity={isLight ? 0.95 : 0.12}
                                    stroke={isLight ? '#22c55e' : 'var(--athlon-primary)'}
                                    strokeWidth="1.2"
                                    strokeOpacity={isLight ? 0.65 : 0.45}
                                  />

                                  {/* Main Pitch Turf */}
                                  <path d={pts(fPitch)} fill="url(#fbTurfGrad)" />

                                  {/* Horizontal Mowed Grass Bands */}
                                  <g clipPath="url(#fbPitchClip)" opacity={isLight ? 0.14 : 0.12}>
                                    {[-5.5, -3.5, -1.5, 0.5, 2.5, 4.5].map((lStart) => (
                                      <path
                                        key={`fb-band-${lStart}`}
                                        d={pts([
                                          vproj(-3.6, lStart),
                                          vproj(3.6, lStart),
                                          vproj(3.6, lStart + 1.0),
                                          vproj(-3.6, lStart + 1.0),
                                        ])}
                                        fill={isLight ? '#14532d' : 'var(--athlon-primary)'}
                                      />
                                    ))}
                                  </g>

                                  {/* Official Football Pitch Markings */}
                                  <g stroke="#ffffff" strokeOpacity={isLight ? 0.96 : 0.9} strokeLinecap="round" strokeLinejoin="round">
                                    <motion.path
                                      d={pts(fPitch)}
                                      strokeWidth="1.8"
                                      initial={{ pathLength: 0 }}
                                      animate={{ pathLength: 1 }}
                                      transition={{ duration: 0.9, ease: 'easeOut' }}
                                    />
                                    {/* Halfway Line */}
                                    <motion.path
                                      d={seg(vproj(-3.55, 0), vproj(3.55, 0))}
                                      strokeWidth="1.35"
                                      initial={{ pathLength: 0 }}
                                      animate={{ pathLength: 1 }}
                                      transition={{ duration: 0.7, delay: 0.15 }}
                                    />
                                    {/* Center Circle & Spot */}
                                    <motion.ellipse
                                      cx={vproj(0, 0).x}
                                      cy={vproj(0, 0).y}
                                      rx="34"
                                      ry="17"
                                      strokeWidth="1.3"
                                      initial={{ pathLength: 0 }}
                                      animate={{ pathLength: 1 }}
                                      transition={{ duration: 0.8, delay: 0.2 }}
                                    />
                                    <circle cx={vproj(0, 0).x} cy={vproj(0, 0).y} r="2.2" fill="currentColor" />

                                    {/* Penalty & Goal Boxes */}
                                    <path d={pts(penFar)} strokeWidth="1.25" />
                                    <path d={pts(goalFarBox)} strokeWidth="1.15" />
                                    <circle cx={vproj(0, -5.05).x} cy={vproj(0, -5.05).y} r="1.6" fill="currentColor" />

                                    <path d={pts(penNear)} strokeWidth="1.25" />
                                    <path d={pts(goalNearBox)} strokeWidth="1.15" />
                                    <circle cx={vproj(0, 5.05).x} cy={vproj(0, 5.05).y} r="1.8" fill="currentColor" />
                                  </g>

                                  {/* Far 3D Goalpost & Net */}
                                  <g>
                                    <path
                                      d={`M ${fgLTop.x} ${fgLTop.y} L ${fgRTop.x} ${fgRTop.y} L ${fgBackR.x} ${fgBackR.y} L ${fgBackL.x} ${fgBackL.y} Z`}
                                      fill="#ffffff"
                                      fillOpacity="0.28"
                                      stroke="#ffffff"
                                      strokeWidth="0.8"
                                      strokeOpacity="0.75"
                                    />
                                    <path
                                      d={`M ${fgLBot.x} ${fgLBot.y} L ${fgLTop.x} ${fgLTop.y} L ${fgRTop.x} ${fgRTop.y} L ${fgRBot.x} ${fgRBot.y}`}
                                      stroke="#ffffff"
                                      strokeWidth="2.2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    />
                                  </g>

                                  {/* ── Keyed 4-Play End-to-End 5v5 Football Match Group ── */}
                                  <g key={`fb-play-${footballPlayIdx}`}>
                                    {/* Far Red Goalkeeper (Dives Left or Right when Blue Shoots) */}
                                    {renderFootballer({
                                      keyName: `fb-far-gk-${footballPlayIdx}`,
                                      positions:
                                        activeFb.farGkDive !== 0
                                          ? [vproj(0, -6.05), vproj(0.1 * activeFb.farGkDive, -6.05), vproj(0.54 * activeFb.farGkDive, -6.05), vproj(0, -6.05)]
                                          : [vproj(0, -6.05), vproj(0, -5.75), vproj(0, -6.05)],
                                      posTimes: activeFb.farGkDive !== 0 ? [0, 0.54, 0.78, 1] : [0, 0.5, 1],
                                      jerseyColor: '#facc15',
                                      shortsColor: '#0f172a',
                                      scale: 0.64,
                                      facingAway: false,
                                      diveAngle: activeFb.farGkDive !== 0 ? [0, 0, 58 * activeFb.farGkDive, 0] : undefined,
                                      diveTimes: activeFb.farGkDive !== 0 ? [0, 0.56, 0.78, 1] : undefined,
                                    })}

                                    {/* Red Defenders */}
                                    {renderFootballer({
                                      keyName: `fb-red-cb-${footballPlayIdx}`,
                                      positions: activeFb.attackingFar
                                        ? [vproj(-0.55, -3.55), vproj(activeFb.p3[0] * 0.45, -3.95), vproj(activeFb.p3[0] * 0.55, -4.45), vproj(-0.55, -3.55)]
                                        : [vproj(-0.55, -3.55), vproj(-0.45, -2.55), vproj(-0.35, -2.05), vproj(-0.55, -3.55)],
                                      posTimes: [0, 0.35, 0.75, 1],
                                      jerseyColor: '#dc2626',
                                      shortsColor: '#1e293b',
                                      scale: 0.72,
                                      facingAway: false,
                                    })}
                                    {renderFootballer({
                                      keyName: `fb-red-rb-${footballPlayIdx}`,
                                      positions: activeFb.attackingFar
                                        ? [vproj(1.75, -2.75), vproj(1.45, -3.45), vproj(1.25, -4.05), vproj(1.75, -2.75)]
                                        : [vproj(1.75, -2.75), vproj(1.65, -1.65), vproj(1.45, -0.95), vproj(1.75, -2.75)],
                                      posTimes: [0, 0.45, 0.78, 1],
                                      jerseyColor: '#dc2626',
                                      shortsColor: '#1e293b',
                                      scale: 0.74,
                                      facingAway: false,
                                    })}

                                    {/* Blue Striker */}
                                    {renderFootballer({
                                      keyName: `fb-blue-st-${footballPlayIdx}`,
                                      positions: activeFb.attackingFar
                                        ? [vproj(activeFb.p3[0] * -0.4, -1.55), vproj(activeFb.p3[0] * 0.65, -2.45), vproj(activeFb.p3[0], activeFb.p3[1]), vproj(activeFb.p3[0] * 0.85, -3.55), vproj(activeFb.p3[0] * -0.4, -1.55)]
                                        : [vproj(-0.45, -1.65), vproj(-0.25, -0.65), vproj(-0.35, 0.25), vproj(-0.45, -1.65)],
                                      posTimes: activeFb.attackingFar ? [0, 0.25, 0.52, 0.78, 1] : [0, 0.4, 0.75, 1],
                                      jerseyColor: '#2563eb',
                                      shortsColor: '#0f172a',
                                      scale: 0.78,
                                      facingAway: true,
                                    })}

                                    {/* Red Midfielder */}
                                    {renderFootballer({
                                      keyName: `fb-red-mid-${footballPlayIdx}`,
                                      positions: !activeFb.attackingFar
                                        ? [vproj(activeFb.p2[0] * 0.9, -0.85), vproj(activeFb.p2[0], activeFb.p2[1]), vproj(activeFb.p2[0] * 0.85, 0.95), vproj(activeFb.p2[0] * 0.9, -0.85)]
                                        : [vproj(-1.45, -0.45), vproj(-0.65, 0.25), vproj(-0.85, -1.1), vproj(-1.45, -0.45)],
                                      posTimes: [0, 0.24, 0.72, 1],
                                      jerseyColor: '#dc2626',
                                      shortsColor: '#1e293b',
                                      scale: 0.82,
                                      facingAway: false,
                                    })}

                                    {/* Blue Midfielder */}
                                    {renderFootballer({
                                      keyName: `fb-blue-mid-${footballPlayIdx}`,
                                      positions: activeFb.attackingFar
                                        ? [vproj(activeFb.p2[0] * 0.85, 1.55), vproj(activeFb.p2[0], activeFb.p2[1]), vproj(activeFb.p2[0] * 0.75, 0.15), vproj(activeFb.p2[0] * 0.85, 1.55)]
                                        : [vproj(0.2, 1.25), vproj(activeFb.p2[0] * 0.4, 0.75), vproj(activeFb.p3[0] * 0.45, 2.25), vproj(0.2, 1.25)],
                                      posTimes: [0, 0.24, 0.68, 1],
                                      jerseyColor: '#2563eb',
                                      shortsColor: '#0f172a',
                                      scale: 0.88,
                                      facingAway: true,
                                    })}

                                    {/* Red Striker (Sprints into Near Box when Red Attacks) */}
                                    {renderFootballer({
                                      keyName: `fb-red-fw-${footballPlayIdx}`,
                                      positions: !activeFb.attackingFar
                                        ? [vproj(activeFb.p3[0] * -0.35, 1.45), vproj(activeFb.p3[0] * 0.7, 2.35), vproj(activeFb.p3[0], activeFb.p3[1]), vproj(activeFb.p3[0] * 0.85, 3.45), vproj(activeFb.p3[0] * -0.35, 1.45)]
                                        : [vproj(1.1, 2.35), vproj(0.55, 1.9), vproj(1.25, 1.6), vproj(1.1, 2.35)],
                                      posTimes: !activeFb.attackingFar ? [0, 0.26, 0.52, 0.78, 1] : [0, 0.28, 0.7, 1],
                                      jerseyColor: '#dc2626',
                                      shortsColor: '#1e293b',
                                      scale: 0.91,
                                      facingAway: false,
                                    })}

                                    {/* Blue Defenders */}
                                    {renderFootballer({
                                      keyName: `fb-blue-lb-${footballPlayIdx}`,
                                      positions: activeFb.attackingFar
                                        ? [vproj(-1.55, 3.45), vproj(-1.25, 2.55), vproj(-1.35, 2.15), vproj(-1.55, 3.45)]
                                        : [vproj(-1.55, 3.45), vproj(-1.25, 3.85), vproj(-0.95, 4.35), vproj(-1.55, 3.45)],
                                      posTimes: [0, 0.35, 0.72, 1],
                                      jerseyColor: '#2563eb',
                                      shortsColor: '#0f172a',
                                      scale: 0.96,
                                      facingAway: true,
                                    })}
                                    {renderFootballer({
                                      keyName: `fb-blue-rb-${footballPlayIdx}`,
                                      positions: activeFb.attackingFar
                                        ? [vproj(1.75, 3.45), vproj(1.85, 2.65), vproj(1.65, 2.25), vproj(1.75, 3.45)]
                                        : [vproj(1.75, 3.45), vproj(1.45, 3.95), vproj(1.15, 4.4), vproj(1.75, 3.45)],
                                      posTimes: [0, 0.38, 0.75, 1],
                                      jerseyColor: '#2563eb',
                                      shortsColor: '#0f172a',
                                      scale: 0.96,
                                      facingAway: true,
                                    })}

                                    {/* Near Blue Goalkeeper (Dives Left or Right when Red Shoots) */}
                                    {renderFootballer({
                                      keyName: `fb-near-gk-${footballPlayIdx}`,
                                      positions:
                                        activeFb.nearGkDive !== 0
                                          ? [vproj(0, 5.75), vproj(0.1 * activeFb.nearGkDive, 5.75), vproj(0.54 * activeFb.nearGkDive, 5.75), vproj(0, 5.75)]
                                          : [vproj(0, 5.75), vproj(0, 5.45), vproj(0, 5.75)],
                                      posTimes: activeFb.nearGkDive !== 0 ? [0, 0.54, 0.78, 1] : [0, 0.5, 1],
                                      jerseyColor: '#10b981',
                                      shortsColor: '#0f172a',
                                      scale: 1.02,
                                      facingAway: true,
                                      diveAngle: activeFb.nearGkDive !== 0 ? [0, 0, 58 * activeFb.nearGkDive, 0] : undefined,
                                      diveTimes: activeFb.nearGkDive !== 0 ? [0, 0.56, 0.78, 1] : undefined,
                                    })}

                                    {/* Animated Proper 3D Classic Soccer Ball */}
                                    {(() => {
                                      const R = 5.4;
                                      const rCenter = 2.05;
                                      const rMid = 3.8;
                                      const rRim = 5.2;
                                      const toXY = (deg: number, r: number) => {
                                        const rad = (deg * Math.PI) / 180;
                                        return { x: +(Math.cos(rad) * r).toFixed(2), y: +(Math.sin(rad) * r).toFixed(2) };
                                      };
                                      const angles = [-90, -18, 54, 126, 198];
                                      const centerPts = angles.map((a) => toXY(a, rCenter));
                                      const midPts = angles.map((a) => toXY(a, rMid));

                                      return (
                                        <motion.g
                                          initial={{ x: ballPts[0].x, y: ballPts[0].y, opacity: 1 }}
                                          animate={{
                                            x: ballPts.map((p) => p.x),
                                            y: ballPts.map((p) => p.y),
                                            opacity: fbBallOpacity,
                                            rotate: ballPts.map((_, idx) => idx * 45),
                                          }}
                                          transition={{ duration: FB_DUR, ease: 'linear' }}
                                        >
                                          <circle r="9.5" fill="url(#fbBallGlow)" opacity="0.3" />
                                          <circle cx="0" cy="0" r={R} fill="url(#fbBallSphere)" stroke="#0f172a" strokeWidth="0.7" />
                                          <g stroke="#334155" strokeWidth="0.5" strokeLinecap="round">
                                            {angles.map((a, idx) => {
                                              const c = centerPts[idx];
                                              const m = midPts[idx];
                                              const r1 = toXY(a - 20, rRim);
                                              const r2 = toXY(a + 20, rRim);
                                              const nextR1 = toXY(angles[(idx + 1) % 5] - 20, rRim);
                                              return (
                                                <g key={`seam-${a}`}>
                                                  <line x1={c.x} y1={c.y} x2={m.x} y2={m.y} />
                                                  <line x1={r2.x} y1={r2.y} x2={nextR1.x} y2={nextR1.y} strokeOpacity="0.45" />
                                                  <path
                                                    d={`M ${m.x} ${m.y} L ${r1.x} ${r1.y} A ${rRim} ${rRim} 0 0 1 ${r2.x} ${r2.y} Z`}
                                                    fill="#0f172a"
                                                    stroke="none"
                                                  />
                                                </g>
                                              );
                                            })}
                                          </g>
                                          <polygon points={centerPts.map((p) => `${p.x},${p.y}`).join(' ')} fill="#0f172a" />
                                          <circle cx="0" cy="0" r={R} fill="url(#fbBallShade)" />
                                          <ellipse
                                            cx="-1.7"
                                            cy="-1.9"
                                            rx="1.7"
                                            ry="0.9"
                                            fill="#ffffff"
                                            opacity="0.5"
                                            transform="rotate(-30 -1.7 -1.9)"
                                          />
                                        </motion.g>
                                      );
                                    })()}
                                  </g>

                                  {/* Near 3D Goalpost Frame */}
                                  <path
                                    d={`M ${ngLBot.x} ${ngLBot.y} L ${ngLTop.x} ${ngLTop.y} L ${ngRTop.x} ${ngRTop.y} L ${ngRBot.x} ${ngRBot.y}`}
                                    stroke="#ffffff"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              );
                            })()}
                          </motion.div>
                        ) : heroSportScene === 'pickleball' ? (
                          <motion.div
                            key="pickleball-3d"
                            initial={{ opacity: 0, y: 10, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.97 }}
                            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                            className="relative z-10 w-full max-w-[495px]"
                          >
                            {(() => {
                              // Vertical 3D TV-broadcast Pickleball Court (20ft x 44ft with 7ft Kitchen / NVZ)
                              const pbKitchen = [vproj(-3.05, -2.13), vproj(3.05, -2.13), vproj(3.05, 2.13), vproj(-3.05, 2.13)];

                              // Lower Pickleball Net (36" height -> z = 0.08..0.95)
                              const pbPostLBot = vproj(-3.18, 0, 0);
                              const pbPostLTop = vproj(-3.18, 0, 0.98);
                              const pbPostRBot = vproj(3.18, 0, 0);
                              const pbPostRTop = vproj(3.18, 0, 0.98);
                              const pbNetQuad = [
                                vproj(-3.08, 0, 0.92),
                                vproj(3.08, 0, 0.92),
                                vproj(3.08, 0, 0.14),
                                vproj(-3.08, 0, 0.14),
                              ];
                              const pbTapeQuad = [
                                vproj(-3.08, 0, 0.96),
                                vproj(3.08, 0, 0.96),
                                vproj(3.08, 0, 0.88),
                                vproj(-3.08, 0, 0.88),
                              ];

                              // ── 4-PLAYER DOUBLES PICKLEBALL KITCHEN & DRIVE RALLY (2 vs 2) ──
                              const PB_DUR = 4.6;
                              const samplePbArc = (
                                from: [number, number, number],
                                to: [number, number, number],
                                peakZ: number,
                                steps = 8
                              ) => {
                                const arr: { x: number; y: number }[] = [];
                                for (let i = 0; i < steps; i++) {
                                  const u = i / steps;
                                  const w = from[0] + (to[0] - from[0]) * u;
                                  const l = from[1] + (to[1] - from[1]) * u;
                                  const baseZ = from[2] + (to[2] - from[2]) * u;
                                  const z = baseZ + 4 * u * (1 - u) * (peakZ - (from[2] + to[2]) * 0.5);
                                  arr.push(vproj(w, l, z));
                                }
                                return arr;
                              };

                              // 4-Shot Doubles Rally right around the Non-Volley Zone (Kitchen)
                              const pbH1: [number, number, number] = [1.2, -3.15, 0.92];   // Far-Right drive
                              const pbH2: [number, number, number] = [-1.15, 2.75, 0.85];  // Near-Left kitchen dink
                              const pbH3: [number, number, number] = [-1.2, -2.65, 0.88];  // Far-Left cross-court dink
                              const pbH4: [number, number, number] = [1.25, 3.05, 0.88];   // Near-Right cross-court drive

                              const pbBallPts = [
                                ...samplePbArc(pbH1, pbH2, 2.15, 8),
                                ...samplePbArc(pbH2, pbH3, 1.75, 8),
                                ...samplePbArc(pbH3, pbH4, 1.85, 8),
                                ...samplePbArc(pbH4, pbH1, 2.25, 8),
                                vproj(pbH1[0], pbH1[1], pbH1[2]),
                              ];

                              // 4 Players shifting along the Kitchen line
                              const pbP1Pos = [vproj(1.35, -3.15), vproj(1.15, -2.55), vproj(1.3, -2.75), vproj(1.45, -3.3), vproj(1.35, -3.15)];
                              const pbP2Pos = [vproj(-1.15, -2.55), vproj(-1.3, -2.85), vproj(-1.35, -2.65), vproj(-1.1, -2.45), vproj(-1.15, -2.55)];
                              const pbP3Pos = [vproj(-1.35, 3.1), vproj(-1.3, 2.75), vproj(-1.1, 2.55), vproj(-1.25, 2.95), vproj(-1.35, 3.1)];
                              const pbP4Pos = [vproj(1.2, 2.85), vproj(1.05, 2.55), vproj(1.25, 2.9), vproj(1.4, 3.05), vproj(1.2, 2.85)];

                              // Reusable 3D Pickleball Player with Solid Composite Paddle
                              const renderPickleballPlayer = ({
                                keyName,
                                positions,
                                jerseyColor,
                                paddleColor,
                                scale,
                                isFar,
                                paddleSide,
                                swingAngles,
                                swingTimes,
                              }: {
                                keyName: string;
                                positions: { x: number; y: number }[];
                                jerseyColor: string;
                                paddleColor: string;
                                scale: number;
                                isFar: boolean;
                                paddleSide: 1 | -1;
                                swingAngles: number[];
                                swingTimes: number[];
                              }) => (
                                <motion.g
                                  key={keyName}
                                  animate={{ x: positions.map((p) => p.x), y: positions.map((p) => p.y) }}
                                  transition={{ duration: PB_DUR, repeat: Infinity, times: [0, 0.25, 0.5, 0.75, 1], ease: 'easeInOut' }}
                                >
                                  <g transform={`scale(${scale})`}>
                                    <ellipse cx="0" cy="1.4" rx="9.5" ry="3.5" fill="rgba(15, 23, 42, 0.35)" />
                                    <motion.g
                                      animate={{ y: [0, -1.5, 0, -1.4, 0, -1.5, 0, -1.4, 0] }}
                                      transition={{ duration: PB_DUR, repeat: Infinity, ease: 'easeInOut' }}
                                    >
                                      <ellipse cx="-4" cy="0" rx="2.9" ry="1.4" fill="#f8fafc" stroke="#0f172a" strokeWidth="0.55" />
                                      <ellipse cx="4" cy="0.4" rx="2.9" ry="1.4" fill="#f8fafc" stroke="#0f172a" strokeWidth="0.55" />
                                      <path d="M -3.4 -9 Q -4.4 -4.8 -4 -0.4" stroke="#e8b48a" strokeWidth="2.7" strokeLinecap="round" fill="none" />
                                      <path d="M 3.4 -9 Q 4.4 -4.8 4 -0.1" stroke="#e8b48a" strokeWidth="2.7" strokeLinecap="round" fill="none" />
                                      <path d="M -5.6 -14 L 5.6 -14 L 6.2 -8 L 1 -8 L 0 -10 L -1 -8 L -6.2 -8 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="0.5" />
                                      <path d="M -6.4 -24.5 Q 0 -26 6.4 -24.5 L 5.6 -13.5 L -5.6 -13.5 Z" fill={jerseyColor} stroke="#0f172a" strokeWidth="0.55" />
                                      <path d="M -5.4 -20.5 L 5.4 -20.5" stroke="#ffffff" strokeWidth="1.4" strokeOpacity="0.85" />
                                      <path
                                        d={`M ${-paddleSide * 6} -23 Q ${-paddleSide * 9.5} -19.5 ${-paddleSide * 8.5} -15.5`}
                                        stroke="#e8b48a"
                                        strokeWidth="2.3"
                                        strokeLinecap="round"
                                        fill="none"
                                      />
                                      {/* Animated Paddle Arm + Solid Pickleball Paddle */}
                                      <motion.g
                                        style={{ transformOrigin: `${paddleSide * 6}px -22.5px` }}
                                        animate={{ rotate: swingAngles }}
                                        transition={{ duration: PB_DUR, repeat: Infinity, times: swingTimes, ease: 'easeInOut' }}
                                      >
                                        <path d={`M ${paddleSide * 6} -22.5 L ${paddleSide * 10.5} -17.5`} stroke="#e8b48a" strokeWidth="2.4" strokeLinecap="round" />
                                        <g transform={`translate(${paddleSide * 11.5}, -17) rotate(${paddleSide * 38})`}>
                                          <line x1="0" y1="0" x2="0" y2="-4.2" stroke="#0f172a" strokeWidth="1.6" strokeLinecap="round" />
                                          <rect x="-3.4" y="-12.2" width="6.8" height="8.4" rx="2.2" fill={paddleColor} stroke="#0f172a" strokeWidth="0.7" />
                                        </g>
                                      </motion.g>
                                      <circle cx="0" cy="-29.5" r="4.4" fill="#e8b48a" stroke="#0f172a" strokeWidth="0.55" />
                                      <path
                                        d={isFar ? 'M -4.2 -30.5 Q 0 -35.5 4.2 -30.5 Z' : 'M -4.3 -29.2 A 4.4 4.4 0 1 1 4.3 -29.2 Q 0 -27.5 -4.3 -29.2 Z'}
                                        fill="#1e293b"
                                      />
                                    </motion.g>
                                  </g>
                                </motion.g>
                              );

                              return (
                                <svg
                                  viewBox="24 22 412 316"
                                  fill="none"
                                  xmlns="http://www.w3.org/2000/svg"
                                  className="w-full h-auto overflow-visible"
                                >
                                  <defs>
                                    <linearGradient id="pbOuterGrad" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="0%" stopColor={isLight ? '#15803d' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.94 : 0.1} />
                                      <stop offset="100%" stopColor={isLight ? '#166534' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.98 : 0.18} />
                                    </linearGradient>
                                    <linearGradient id="pbCourtGrad" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="0%" stopColor="#3b82f6" stopOpacity={isLight ? 0.94 : 0.22} />
                                      <stop offset="100%" stopColor="#2563eb" stopOpacity={isLight ? 0.98 : 0.34} />
                                    </linearGradient>
                                    <linearGradient id="pbKitchenGrad" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="0%" stopColor={isLight ? '#0d9488' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.94 : 0.26} />
                                      <stop offset="100%" stopColor={isLight ? '#0f766e' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.98 : 0.38} />
                                    </linearGradient>
                                    <linearGradient id="pbEdgeGrad" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="0%" stopColor={isLight ? '#14532d' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.98 : 0.32} />
                                      <stop offset="100%" stopColor={isLight ? '#052e16' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.98 : 0.08} />
                                    </linearGradient>
                                    <radialGradient id="pbBallGlow" cx="50%" cy="50%" r="50%">
                                      <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.95" />
                                      <stop offset="45%" stopColor="#facc15" stopOpacity="0.7" />
                                      <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
                                    </radialGradient>
                                    <filter id="pbSoftShadow" x="-15%" y="-15%" width="130%" height="130%">
                                      <feGaussianBlur stdDeviation="8" />
                                    </filter>
                                  </defs>

                                  {/* Ground Drop Shadow */}
                                  <path
                                    d={pts(matShadow)}
                                    fill={isLight ? 'rgba(15, 23, 42, 0.24)' : 'rgba(0, 0, 0, 0.6)'}
                                    filter="url(#pbSoftShadow)"
                                  />

                                  {/* 3D Extruded Front Edge */}
                                  <path
                                    d={`M ${matTop[3].x} ${matTop[3].y} L ${matTop[2].x} ${matTop[2].y} L ${matBot[2].x} ${matBot[2].y} L ${matBot[3].x} ${matBot[3].y} Z`}
                                    fill="url(#pbEdgeGrad)"
                                    stroke={isLight ? '#166534' : 'var(--athlon-primary)'}
                                    strokeWidth="0.9"
                                    strokeOpacity={isLight ? 0.7 : 0.4}
                                  />

                                  {/* Outer Apron */}
                                  <path
                                    d={pts(matTop)}
                                    fill="url(#pbOuterGrad)"
                                    stroke={isLight ? '#22c55e' : 'var(--athlon-primary)'}
                                    strokeWidth="1.2"
                                    strokeOpacity={isLight ? 0.65 : 0.45}
                                  />

                                  {/* Inner Playing Court (Blue Surface) */}
                                  <path d={pts(court)} fill="url(#pbCourtGrad)" />

                                  {/* Non-Volley Zone ("The Kitchen") Highlighted Band */}
                                  <path d={pts(pbKitchen)} fill="url(#pbKitchenGrad)" />

                                  {/* Official Pickleball Court Markings */}
                                  <g stroke="#ffffff" strokeOpacity="0.96" strokeLinecap="round" strokeLinejoin="round">
                                    <motion.path
                                      d={pts(court)}
                                      strokeWidth="1.8"
                                      initial={{ pathLength: 0 }}
                                      animate={{ pathLength: 1 }}
                                      transition={{ duration: 0.9, ease: 'easeOut' }}
                                    />
                                    {/* Non-Volley Lines (Kitchen boundaries at l = Â±2.13) */}
                                    <motion.path
                                      d={seg(vproj(-3.05, -2.13), vproj(3.05, -2.13))}
                                      strokeWidth="1.45"
                                      initial={{ pathLength: 0 }}
                                      animate={{ pathLength: 1 }}
                                      transition={{ duration: 0.7, delay: 0.15 }}
                                    />
                                    <motion.path
                                      d={seg(vproj(-3.05, 2.13), vproj(3.05, 2.13))}
                                      strokeWidth="1.45"
                                      initial={{ pathLength: 0 }}
                                      animate={{ pathLength: 1 }}
                                      transition={{ duration: 0.7, delay: 0.15 }}
                                    />
                                    {/* Center Service Lines (Kitchen to Baseline only) */}
                                    <motion.path
                                      d={seg(vproj(0, -6.7), vproj(0, -2.13))}
                                      strokeWidth="1.3"
                                      initial={{ pathLength: 0 }}
                                      animate={{ pathLength: 1 }}
                                      transition={{ duration: 0.65, delay: 0.25 }}
                                    />
                                    <motion.path
                                      d={seg(vproj(0, 2.13), vproj(0, 6.7))}
                                      strokeWidth="1.3"
                                      initial={{ pathLength: 0 }}
                                      animate={{ pathLength: 1 }}
                                      transition={{ duration: 0.65, delay: 0.25 }}
                                    />
                                  </g>

                                  {/* Net Floor Shadow */}
                                  <path
                                    d={seg(vproj(-3.08, 0, 0), vproj(3.08, 0, 0))}
                                    stroke="currentColor"
                                    className="text-black/25 dark:text-black/50"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                  />

                                  {/* Far Team Pickleball Doubles Players (Behind Net) */}
                                  {renderPickleballPlayer({
                                    keyName: 'pb-p1-far-right',
                                    positions: pbP1Pos,
                                    jerseyColor: '#0284c7',
                                    paddleColor: '#38bdf8',
                                    scale: 0.82,
                                    isFar: true,
                                    paddleSide: -1,
                                    swingAngles: [-34, 38, -8, -8, 22, -34],
                                    swingTimes: [0, 0.06, 0.16, 0.88, 0.95, 1],
                                  })}
                                  {renderPickleballPlayer({
                                    keyName: 'pb-p2-far-left',
                                    positions: pbP2Pos,
                                    jerseyColor: '#0284c7',
                                    paddleColor: '#38bdf8',
                                    scale: 0.84,
                                    isFar: true,
                                    paddleSide: 1,
                                    swingAngles: [8, 8, -26, 36, -8, 8],
                                    swingTimes: [0, 0.42, 0.47, 0.54, 0.64, 1],
                                  })}

                                  {/* Lower 3D Pickleball Net */}
                                  <g>
                                    <line
                                      x1={pbPostLBot.x}
                                      y1={pbPostLBot.y}
                                      x2={pbPostLTop.x}
                                      y2={pbPostLTop.y}
                                      stroke="#1e293b"
                                      strokeWidth="2.8"
                                      strokeLinecap="round"
                                    />
                                    <path
                                      d={pts(pbNetQuad)}
                                      fill="#0f172a"
                                      fillOpacity="0.28"
                                      stroke="#334155"
                                      strokeWidth="0.9"
                                      strokeOpacity="0.7"
                                    />
                                    {netVerts.map((wPos) => (
                                      <path
                                        key={`pbnv-${wPos}`}
                                        d={seg(vproj(wPos, 0, 0.14), vproj(wPos, 0, 0.9))}
                                        stroke="#ffffff"
                                        strokeWidth="0.65"
                                        strokeOpacity="0.45"
                                      />
                                    ))}
                                    {[0.38, 0.64].map((zPos) => (
                                      <path
                                        key={`pbnh-${zPos}`}
                                        d={seg(vproj(-3.08, 0, zPos), vproj(3.08, 0, zPos))}
                                        stroke="#ffffff"
                                        strokeWidth="0.65"
                                        strokeOpacity="0.45"
                                      />
                                    ))}
                                    <path
                                      d={pts(pbTapeQuad)}
                                      fill="#ffffff"
                                      fillOpacity="0.96"
                                    />
                                    <line
                                      x1={pbPostRBot.x}
                                      y1={pbPostRBot.y}
                                      x2={pbPostRTop.x}
                                      y2={pbPostRTop.y}
                                      stroke="#1e293b"
                                      strokeWidth="2.8"
                                      strokeLinecap="round"
                                    />
                                  </g>

                                  {/* Near Team Pickleball Doubles Players (In Front of Net) */}
                                  {renderPickleballPlayer({
                                    keyName: 'pb-p3-near-left',
                                    positions: pbP3Pos,
                                    jerseyColor: '#ea580c',
                                    paddleColor: '#fb923c',
                                    scale: 1.02,
                                    isFar: false,
                                    paddleSide: 1,
                                    swingAngles: [8, 8, -28, 38, -10, 8],
                                    swingTimes: [0, 0.17, 0.22, 0.29, 0.4, 1],
                                  })}
                                  {renderPickleballPlayer({
                                    keyName: 'pb-p4-near-right',
                                    positions: pbP4Pos,
                                    jerseyColor: '#ea580c',
                                    paddleColor: '#fb923c',
                                    scale: 1.04,
                                    isFar: false,
                                    paddleSide: -1,
                                    swingAngles: [-8, -8, 28, -38, 10, -8],
                                    swingTimes: [0, 0.67, 0.72, 0.79, 0.89, 1],
                                  })}

                                  {/* Animated Perforated Optic-Yellow Pickleball */}
                                  <motion.g
                                    animate={{
                                      x: pbBallPts.map((p) => p.x),
                                      y: pbBallPts.map((p) => p.y),
                                    }}
                                    transition={{ duration: PB_DUR, repeat: Infinity, ease: 'linear' }}
                                  >
                                    <circle r="9.5" fill="url(#pbBallGlow)" opacity="0.55" />
                                    <circle r="3.8" fill="#facc15" stroke="#fef08a" strokeWidth="0.65" />
                                    <circle cx="-1.2" cy="-0.9" r="0.6" fill="#854d0e" />
                                    <circle cx="1.2" cy="-0.6" r="0.6" fill="#854d0e" />
                                    <circle cx="0" cy="1.2" r="0.6" fill="#854d0e" />
                                  </motion.g>
                                </svg>
                              );
                            })()}
                          </motion.div>
                        ) : (
                          <motion.div
                            key="volleyball-3d"
                            initial={{ opacity: 0, y: 10, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.97 }}
                            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                            className="relative z-10 w-full max-w-[495px]"
                          >
                            {(() => {
                              // Vertical 3D FIVB Volleyball Court (9m x 18m with 3m Attack Lines & Tall Net + Antennae)
                              const vbOuter = [vproj(-4.05, -7.35), vproj(4.05, -7.35), vproj(4.05, 7.35), vproj(-4.05, 7.35)];
                              const vbOuterBot = [vproj(-4.05, -7.35, -0.35), vproj(4.05, -7.35, -0.35), vproj(4.05, 7.35, -0.35), vproj(-4.05, 7.35, -0.35)];
                              const vbShadow = [vproj(-4.05, -7.35, -0.78), vproj(4.05, -7.35, -0.78), vproj(4.05, 7.35, -0.78), vproj(-4.05, 7.35, -0.78)];
                              const vbCourt = [vproj(-3.35, -6.7), vproj(3.35, -6.7), vproj(3.35, 6.7), vproj(-3.35, 6.7)];

                              // Tall 3D Volleyball Net (l = 0, w = -3.35..3.35, z = 1.15..1.98)
                              const vbPostLBot = vproj(-3.65, 0, 0);
                              const vbPostLTop = vproj(-3.65, 0, 2.08);
                              const vbPostRBot = vproj(3.65, 0, 0);
                              const vbPostRTop = vproj(3.65, 0, 2.08);
                              const vbNetQuad = [
                                vproj(-3.45, 0, 1.96),
                                vproj(3.45, 0, 1.96),
                                vproj(3.45, 0, 1.16),
                                vproj(-3.45, 0, 1.16),
                              ];
                              const vbTopTape = [
                                vproj(-3.45, 0, 2.0),
                                vproj(3.45, 0, 2.0),
                                vproj(3.45, 0, 1.91),
                                vproj(-3.45, 0, 1.91),
                              ];
                              const vbBotTape = [
                                vproj(-3.45, 0, 1.2),
                                vproj(3.45, 0, 1.2),
                                vproj(3.45, 0, 1.14),
                                vproj(-3.45, 0, 1.14),
                              ];
                              const vbNetVerts = [-2.85, -2.28, -1.71, -1.14, -0.57, 0, 0.57, 1.14, 1.71, 2.28, 2.85];

                              // ── 6v6 VOLLEYBALL: BASELINE SERVICE -> RECEIVE -> SET -> SPIKE -> COUNTER RALLY ──
                              const VB_DUR = 5.5;
                              const sampleVbArc = (
                                from: [number, number, number],
                                to: [number, number, number],
                                peakZ: number,
                                steps = 5
                              ) => {
                                const arr: { x: number; y: number }[] = [];
                                for (let i = 0; i < steps; i++) {
                                  const u = i / steps;
                                  const w = from[0] + (to[0] - from[0]) * u;
                                  const l = from[1] + (to[1] - from[1]) * u;
                                  const baseZ = from[2] + (to[2] - from[2]) * u;
                                  const z = baseZ + 4 * u * (1 - u) * (peakZ - (from[2] + to[2]) * 0.5);
                                  arr.push(vproj(w, l, z));
                                }
                                return arr;
                              };

                              type VbRallySpec = {
                                serverSide: 'near' | 'far';
                                // [0] serve hand -> [1] toss apex -> [2] serve receive -> [3] set1 -> [4] spike1 -> [5] dig2 -> [6] set2 -> [7] spike2 -> [8] final dig
                                touches: [number, number, number][];
                                peaks: number[];
                                farJumper: 'fl' | 'fc' | 'fr';
                                farJumpAt: number;
                                nearJumper: 'fl' | 'fc' | 'fr';
                                nearJumpAt: number;
                                farBlocker: 'fl' | 'fc' | 'fr';
                                nearBlocker: 'fl' | 'fc' | 'fr';
                              };

                              const vbRallies: VbRallySpec[] = [
                                // Rally 1: Near Baseline Jump Serve -> Far Pass/Set/Right Spike -> Near Dig/Set/Left Spike
                                {
                                  serverSide: 'near',
                                  touches: [
                                    [2.25, 7.0, 1.35],    // [0] Near server holds ball behind baseline
                                    [2.2, 6.85, 2.55],    // [1] Toss & jump-serve contact
                                    [-1.85, -4.55, 1.05], // [2] Far Back-Left receive pass
                                    [0.2, -1.65, 1.85],   // [3] Far Setter set
                                    [1.85, -1.15, 2.55],  // [4] Far Right jump-spike
                                    [1.8, 4.45, 1.0],     // [5] Near Back-Right dig
                                    [-0.2, 1.65, 1.85],   // [6] Near Setter set
                                    [-1.85, 1.15, 2.55],  // [7] Near Left jump-spike
                                    [-1.85, -4.55, 1.05], // [8] Far deep dig
                                  ],
                                  peaks: [2.75, 3.25, 3.0, 3.3, 2.7, 3.0, 3.3, 2.7],
                                  farJumper: 'fr',
                                  farJumpAt: 0.49,
                                  nearBlocker: 'fr',
                                  nearJumper: 'fl',
                                  nearJumpAt: 0.86,
                                  farBlocker: 'fl',
                                },
                                // Rally 2: Far Baseline Jump Serve -> Near Libero Pass/Middle Spike -> Far Dig/Left Spike
                                {
                                  serverSide: 'far',
                                  touches: [
                                    [2.2, -7.0, 1.35],    // [0] Far server behind baseline
                                    [2.15, -6.85, 2.55],  // [1] Toss & jump-serve contact
                                    [0, 5.0, 1.0],        // [2] Near Libero receive pass
                                    [-0.2, 1.65, 1.85],   // [3] Near Setter quick set
                                    [0.15, 1.15, 2.55],   // [4] Near Middle quick spike
                                    [0, -5.05, 1.0],      // [5] Far Libero dig
                                    [0.2, -1.65, 1.85],   // [6] Far Setter set
                                    [-1.85, -1.15, 2.55], // [7] Far Left outside spike
                                    [1.8, 4.45, 1.0],     // [8] Near Back-Right dig
                                  ],
                                  peaks: [2.75, 3.2, 2.95, 2.9, 2.65, 3.05, 3.3, 2.7],
                                  nearJumper: 'fc',
                                  nearJumpAt: 0.49,
                                  farBlocker: 'fc',
                                  farJumper: 'fl',
                                  farJumpAt: 0.86,
                                  nearBlocker: 'fl',
                                },
                                // Rally 3: Near Baseline Serve -> Far Back-Right Pass/Left Spike -> Near Dig/Right Opposite Spike
                                {
                                  serverSide: 'near',
                                  touches: [
                                    [2.25, 7.0, 1.35],
                                    [2.2, 6.85, 2.55],
                                    [1.85, -4.55, 1.05],
                                    [0.2, -1.65, 1.85],
                                    [-1.85, -1.15, 2.55],
                                    [-1.85, 4.5, 1.0],
                                    [-0.2, 1.65, 1.85],
                                    [1.85, 1.15, 2.55],
                                    [-1.8, -4.5, 1.05],
                                  ],
                                  peaks: [2.75, 3.25, 3.05, 3.35, 2.7, 3.05, 3.35, 2.7],
                                  farJumper: 'fl',
                                  farJumpAt: 0.49,
                                  nearBlocker: 'fl',
                                  nearJumper: 'fr',
                                  nearJumpAt: 0.86,
                                  farBlocker: 'fr',
                                },
                                // Rally 4: Far Baseline Serve -> Near Back-Left Pass/Right Spike -> Far Dig/Quick Middle Spike
                                {
                                  serverSide: 'far',
                                  touches: [
                                    [2.2, -7.0, 1.35],
                                    [2.15, -6.85, 2.55],
                                    [-1.85, 4.5, 1.0],
                                    [-0.2, 1.65, 1.85],
                                    [1.85, 1.15, 2.55],
                                    [1.85, -4.55, 1.05],
                                    [0.2, -1.65, 1.85],
                                    [0.15, -1.15, 2.55],
                                    [0, 5.0, 1.0],
                                  ],
                                  peaks: [2.75, 3.2, 3.05, 3.3, 2.7, 3.0, 2.95, 2.65],
                                  nearJumper: 'fr',
                                  nearJumpAt: 0.49,
                                  farBlocker: 'fr',
                                  farJumper: 'fc',
                                  farJumpAt: 0.86,
                                  nearBlocker: 'fc',
                                },
                              ];

                              const activeVb = vbRallies[volleyballRallyIdx];
                              const vbBallPts = [
                                ...sampleVbArc(activeVb.touches[0], activeVb.touches[1], activeVb.peaks[0], 4), // Toss up
                                ...sampleVbArc(activeVb.touches[1], activeVb.touches[2], activeVb.peaks[1], 7), // Serve over net
                                ...sampleVbArc(activeVb.touches[2], activeVb.touches[3], activeVb.peaks[2], 5), // Pass to setter
                                ...sampleVbArc(activeVb.touches[3], activeVb.touches[4], activeVb.peaks[3], 5), // Set to spiker
                                ...sampleVbArc(activeVb.touches[4], activeVb.touches[5], activeVb.peaks[4], 5), // Spike 1
                                ...sampleVbArc(activeVb.touches[5], activeVb.touches[6], activeVb.peaks[5], 5), // Counter dig
                                ...sampleVbArc(activeVb.touches[6], activeVb.touches[7], activeVb.peaks[6], 5), // Counter set
                                ...sampleVbArc(activeVb.touches[7], activeVb.touches[8], activeVb.peaks[7], 5), // Counter spike
                                vproj(activeVb.touches[8][0], activeVb.touches[8][1], activeVb.touches[8][2]),
                              ];

                              const makeJump = (at: number, height: number) => ({
                                y: [0, 0, -height, 0, 0],
                                times: [0, Math.max(0.03, at - 0.06), at, Math.min(0.97, at + 0.07), 1],
                              });

                              // Compact 3D Volleyball Player with Jump-Spike / Block Animation
                              const renderVolleyballPlayer = ({
                                keyName,
                                basePos,
                                shiftPos,
                                shiftTimes,
                                jerseyColor,
                                scale,
                                isFar,
                                jumpY,
                                jumpTimes,
                                armsUp,
                              }: {
                                keyName: string;
                                basePos: { x: number; y: number };
                                shiftPos?: { x: number; y: number }[];
                                shiftTimes?: number[];
                                jerseyColor: string;
                                scale: number;
                                isFar: boolean;
                                jumpY?: number[];
                                jumpTimes?: number[];
                                armsUp?: boolean;
                              }) => {
                                const content = (
                                  <g transform={`scale(${scale})`}>
                                    <ellipse cx="0" cy="1.2" rx="8.5" ry="3.2" fill="rgba(120, 53, 15, 0.36)" />
                                    <motion.g
                                      animate={jumpY ? { y: jumpY } : { y: [0, -1.4, 0, -1.2, 0] }}
                                      transition={
                                        jumpY
                                          ? { duration: VB_DUR, times: jumpTimes, ease: 'easeInOut' }
                                          : { duration: VB_DUR, ease: 'easeInOut' }
                                      }
                                    >
                                      <ellipse cx="-3.6" cy="0.2" rx="2.7" ry="1.3" fill="#ffffff" stroke="#0f172a" strokeWidth="0.5" />
                                      <ellipse cx="3.6" cy="0.4" rx="2.7" ry="1.3" fill="#ffffff" stroke="#0f172a" strokeWidth="0.5" />
                                      <path d="M -3.1 -9.5 L -3.6 -0.4" stroke="#e8b48a" strokeWidth="2.6" strokeLinecap="round" />
                                      <path d="M 3.1 -9.5 L 3.6 -0.2" stroke="#e8b48a" strokeWidth="2.6" strokeLinecap="round" />
                                      <path d="M -5.4 -14 L 5.4 -14 L 5.8 -8.2 L 1 -8.2 L 0 -10.2 L -1 -8.2 L -5.8 -8.2 Z" fill="#0f172a" />
                                      <path d="M -6.2 -24 Q 0 -25.5 6.2 -24 L 5.4 -13.5 L -5.4 -13.5 Z" fill={jerseyColor} stroke="#0f172a" strokeWidth="0.55" />
                                      {armsUp ? (
                                        <>
                                          <path d="M -5.8 -22.5 L -8.2 -32.5" stroke="#e8b48a" strokeWidth="2.3" strokeLinecap="round" />
                                          <path d="M 5.8 -22.5 L 8.2 -32.5" stroke="#e8b48a" strokeWidth="2.3" strokeLinecap="round" />
                                        </>
                                      ) : (
                                        <>
                                          <path d="M -5.8 -22.5 L -9.2 -16.5" stroke="#e8b48a" strokeWidth="2.2" strokeLinecap="round" />
                                          <path d="M 5.8 -22.5 L 9.2 -16.5" stroke="#e8b48a" strokeWidth="2.2" strokeLinecap="round" />
                                        </>
                                      )}
                                      <circle cx="0" cy="-28.8" r="4.3" fill="#e8b48a" stroke="#0f172a" strokeWidth="0.55" />
                                      <path
                                        d={isFar ? 'M -4.1 -29.8 Q 0 -34.5 4.1 -29.8 Z' : 'M -4.2 -28.5 A 4.3 4.3 0 1 1 4.2 -28.5 Q 0 -27 -4.2 -28.5 Z'}
                                        fill="#1e293b"
                                      />
                                    </motion.g>
                                  </g>
                                );
                                if (!shiftPos) {
                                  return (
                                    <g key={keyName} transform={`translate(${basePos.x}, ${basePos.y})`}>
                                      {content}
                                    </g>
                                  );
                                }
                                return (
                                  <motion.g
                                    key={keyName}
                                    initial={{ x: shiftPos[0].x, y: shiftPos[0].y }}
                                    animate={{ x: shiftPos.map((p) => p.x), y: shiftPos.map((p) => p.y) }}
                                    transition={{ duration: VB_DUR, times: shiftTimes, ease: 'easeInOut' }}
                                  >
                                    {content}
                                  </motion.g>
                                );
                              };

                              const farJumpFl =
                                activeVb.farJumper === 'fl'
                                  ? makeJump(activeVb.farJumpAt, 22)
                                  : activeVb.farBlocker === 'fl'
                                  ? makeJump(activeVb.nearJumpAt, 18)
                                  : undefined;
                              const farJumpFc =
                                activeVb.farJumper === 'fc'
                                  ? makeJump(activeVb.farJumpAt, 22)
                                  : activeVb.farBlocker === 'fc'
                                  ? makeJump(activeVb.nearJumpAt, 18)
                                  : makeJump(0.17, 9);
                              const farJumpFr =
                                activeVb.farJumper === 'fr'
                                  ? makeJump(activeVb.farJumpAt, 22)
                                  : activeVb.farBlocker === 'fr'
                                  ? makeJump(activeVb.nearJumpAt, 18)
                                  : undefined;

                              const nearJumpFl =
                                activeVb.nearJumper === 'fl'
                                  ? makeJump(activeVb.nearJumpAt, 22)
                                  : activeVb.nearBlocker === 'fl'
                                  ? makeJump(activeVb.farJumpAt, 18)
                                  : undefined;
                              const nearJumpFc =
                                activeVb.nearJumper === 'fc'
                                  ? makeJump(activeVb.nearJumpAt, 22)
                                  : activeVb.nearBlocker === 'fc'
                                  ? makeJump(activeVb.farJumpAt, 18)
                                  : makeJump(0.67, 9);
                              const nearJumpFr =
                                activeVb.nearJumper === 'fr'
                                  ? makeJump(activeVb.nearJumpAt, 22)
                                  : activeVb.nearBlocker === 'fr'
                                  ? makeJump(activeVb.farJumpAt, 18)
                                  : undefined;

                              return (
                                <svg
                                  viewBox="20 20 420 318"
                                  fill="none"
                                  xmlns="http://www.w3.org/2000/svg"
                                  className="w-full h-auto overflow-visible"
                                >
                                  <defs>
                                    <linearGradient id="vbOuterGrad" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="0%" stopColor={isLight ? '#0e7490' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.96 : 0.1} />
                                      <stop offset="100%" stopColor={isLight ? '#155e75' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.98 : 0.18} />
                                    </linearGradient>
                                    <linearGradient id="vbCourtGrad" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="0%" stopColor={isLight ? '#e2bc86' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.96 : 0.2} />
                                      <stop offset="100%" stopColor={isLight ? '#c59457' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.98 : 0.32} />
                                    </linearGradient>
                                    <linearGradient id="vbEdgeGrad" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="0%" stopColor={isLight ? '#0c4a6e' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.98 : 0.32} />
                                      <stop offset="100%" stopColor={isLight ? '#082f49' : 'var(--athlon-primary)'} stopOpacity={isLight ? 0.98 : 0.08} />
                                    </linearGradient>
                                    <radialGradient id="vbBallGlow" cx="50%" cy="50%" r="50%">
                                      <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.9" />
                                      <stop offset="45%" stopColor="#3b82f6" stopOpacity="0.55" />
                                      <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                                    </radialGradient>
                                    <radialGradient id="vbBallShade" cx="32%" cy="28%" r="72%">
                                      <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
                                      <stop offset="65%" stopColor="#0f172a" stopOpacity="0" />
                                      <stop offset="100%" stopColor="#0f172a" stopOpacity="0.3" />
                                    </radialGradient>
                                    <filter id="vbSoftShadow" x="-15%" y="-15%" width="130%" height="130%">
                                      <feGaussianBlur stdDeviation="8" />
                                    </filter>
                                  </defs>

                                  {/* Ground Drop Shadow */}
                                  <path
                                    d={pts(vbShadow)}
                                    fill={isLight ? 'rgba(15, 23, 42, 0.24)' : 'rgba(0, 0, 0, 0.6)'}
                                    filter="url(#vbSoftShadow)"
                                  />

                                  {/* 3D Extruded Front Slab */}
                                  <path
                                    d={`M ${vbOuter[3].x} ${vbOuter[3].y} L ${vbOuter[2].x} ${vbOuter[2].y} L ${vbOuterBot[2].x} ${vbOuterBot[2].y} L ${vbOuterBot[3].x} ${vbOuterBot[3].y} Z`}
                                    fill="url(#vbEdgeGrad)"
                                    stroke={isLight ? '#0e7490' : 'var(--athlon-primary)'}
                                    strokeWidth="0.9"
                                    strokeOpacity={isLight ? 0.7 : 0.4}
                                  />

                                  {/* Outer Free Zone Surround */}
                                  <path
                                    d={pts(vbOuter)}
                                    fill="url(#vbOuterGrad)"
                                    stroke={isLight ? '#22d3ee' : 'var(--athlon-primary)'}
                                    strokeWidth="1.2"
                                    strokeOpacity={isLight ? 0.5 : 0.45}
                                  />

                                  {/* Inner FIVB Playing Court */}
                                  <path d={pts(vbCourt)} fill="url(#vbCourtGrad)" />

                                  {/* Official FIVB Volleyball Markings */}
                                  <g stroke="#ffffff" strokeOpacity="0.96" strokeLinecap="round" strokeLinejoin="round">
                                    {/* Outer Court Boundary */}
                                    <motion.path
                                      d={pts(vbCourt)}
                                      strokeWidth="1.8"
                                      initial={{ pathLength: 0 }}
                                      animate={{ pathLength: 1 }}
                                      transition={{ duration: 0.9, ease: 'easeOut' }}
                                    />
                                    {/* Center Line under Net */}
                                    <path d={seg(vproj(-3.35, 0), vproj(3.35, 0))} strokeWidth="1.2" strokeOpacity="0.85" />
                                    {/* 3-Meter Attack Lines (l = Â±2.23) */}
                                    <motion.path
                                      d={seg(vproj(-3.35, -2.23), vproj(3.35, -2.23))}
                                      strokeWidth="1.45"
                                      initial={{ pathLength: 0 }}
                                      animate={{ pathLength: 1 }}
                                      transition={{ duration: 0.7, delay: 0.15 }}
                                    />
                                    <motion.path
                                      d={seg(vproj(-3.35, 2.23), vproj(3.35, 2.23))}
                                      strokeWidth="1.45"
                                      initial={{ pathLength: 0 }}
                                      animate={{ pathLength: 1 }}
                                      transition={{ duration: 0.7, delay: 0.15 }}
                                    />
                                    {/* Dashed Attack-Line Extensions Outside Sidelines */}
                                    <path d={seg(vproj(-3.9, -2.23), vproj(-3.4, -2.23))} strokeWidth="1" strokeDasharray="2 2.5" strokeOpacity="0.75" />
                                    <path d={seg(vproj(3.4, -2.23), vproj(3.9, -2.23))} strokeWidth="1" strokeDasharray="2 2.5" strokeOpacity="0.75" />
                                    <path d={seg(vproj(-3.9, 2.23), vproj(-3.4, 2.23))} strokeWidth="1" strokeDasharray="2 2.5" strokeOpacity="0.75" />
                                    <path d={seg(vproj(3.4, 2.23), vproj(3.9, 2.23))} strokeWidth="1" strokeDasharray="2 2.5" strokeOpacity="0.75" />
                                  </g>

                                  {/* ── Keyed 4-Rally 6v6 Volleyball Match Group ── */}
                                  <g key={`vb-rally-${volleyballRallyIdx}`}>
                                    {/* Far Back Row (Back-Left, Libero Center, Back-Right) */}
                                    {renderVolleyballPlayer({
                                      keyName: `vb-far-bl-${volleyballRallyIdx}`,
                                      basePos: vproj(-1.85, -4.65),
                                      shiftPos: [vproj(-1.85, -4.65), vproj(-1.6, -4.2), vproj(-1.95, -4.8), vproj(-1.85, -4.65)],
                                      shiftTimes: [0, 0.3, 0.78, 1],
                                      jerseyColor: '#1d4ed8',
                                      scale: 0.72,
                                      isFar: true,
                                    })}
                                    {renderVolleyballPlayer({
                                      keyName: `vb-far-bc-libero-${volleyballRallyIdx}`,
                                      basePos: vproj(0, -5.1),
                                      shiftPos: [vproj(0, -5.1), vproj(0.35, -4.75), vproj(-0.35, -4.85), vproj(0, -5.1)],
                                      shiftTimes: [0, 0.35, 0.8, 1],
                                      jerseyColor: '#facc15',
                                      scale: 0.71,
                                      isFar: true,
                                    })}
                                    {renderVolleyballPlayer({
                                      keyName: `vb-far-br-${volleyballRallyIdx}`,
                                      basePos: vproj(1.85, -4.6),
                                      shiftPos:
                                        activeVb.serverSide === 'far'
                                          ? [vproj(2.2, -7.0), vproj(2.1, -6.7), vproj(1.85, -4.6), vproj(1.85, -4.6)]
                                          : [vproj(1.85, -4.6), vproj(1.65, -4.2), vproj(1.95, -4.75), vproj(1.85, -4.6)],
                                      shiftTimes: activeVb.serverSide === 'far' ? [0, 0.1, 0.34, 1] : [0, 0.45, 0.82, 1],
                                      jerseyColor: '#1d4ed8',
                                      scale: 0.72,
                                      isFar: true,
                                      armsUp: activeVb.serverSide === 'far',
                                      jumpY: activeVb.serverSide === 'far' ? makeJump(0.1, 16).y : undefined,
                                      jumpTimes: activeVb.serverSide === 'far' ? makeJump(0.1, 16).times : undefined,
                                    })}
                                    {/* Far Front Row (Left, Center, Right — Dynamic Jump-Spikers & Blockers) */}
                                    {renderVolleyballPlayer({
                                      keyName: `vb-far-fl-${volleyballRallyIdx}`,
                                      basePos: vproj(-1.85, -1.25),
                                      jerseyColor: '#1d4ed8',
                                      scale: 0.8,
                                      isFar: true,
                                      armsUp: true,
                                      jumpY: farJumpFl?.y,
                                      jumpTimes: farJumpFl?.times,
                                    })}
                                    {renderVolleyballPlayer({
                                      keyName: `vb-far-fc-${volleyballRallyIdx}`,
                                      basePos: vproj(0.2, -1.55),
                                      jerseyColor: '#1d4ed8',
                                      scale: 0.79,
                                      isFar: true,
                                      armsUp: true,
                                      jumpY: farJumpFc?.y,
                                      jumpTimes: farJumpFc?.times,
                                    })}
                                    {renderVolleyballPlayer({
                                      keyName: `vb-far-fr-${volleyballRallyIdx}`,
                                      basePos: vproj(1.85, -1.25),
                                      jerseyColor: '#1d4ed8',
                                      scale: 0.8,
                                      isFar: true,
                                      armsUp: true,
                                      jumpY: farJumpFr?.y,
                                      jumpTimes: farJumpFr?.times,
                                    })}

                                    {/* Tall 3D Volleyball Net + Red-White Sideline Antennae */}
                                    <g>
                                      <line x1={vbPostLBot.x} y1={vbPostLBot.y} x2={vbPostLTop.x} y2={vbPostLTop.y} stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
                                      <path d={pts(vbNetQuad)} fill="#0f172a" fillOpacity="0.26" stroke="#334155" strokeWidth="0.9" strokeOpacity="0.65" />
                                      {vbNetVerts.map((wPos) => (
                                        <path key={`vbnv-${wPos}`} d={seg(vproj(wPos, 0, 1.16), vproj(wPos, 0, 1.94))} stroke="#ffffff" strokeWidth="0.65" strokeOpacity="0.45" />
                                      ))}
                                      {[1.36, 1.56, 1.76].map((zPos) => (
                                        <path key={`vbnh-${zPos}`} d={seg(vproj(-3.45, 0, zPos), vproj(3.45, 0, zPos))} stroke="#ffffff" strokeWidth="0.65" strokeOpacity="0.45" />
                                      ))}
                                      <path d={pts(vbTopTape)} fill="#ffffff" fillOpacity="0.96" />
                                      <path d={pts(vbBotTape)} fill="#ffffff" fillOpacity="0.88" />
                                      <line x1={vproj(-3.35, 0, 1.16).x} y1={vproj(-3.35, 0, 1.16).y} x2={vproj(-3.35, 0, 2.48).x} y2={vproj(-3.35, 0, 2.48).y} stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
                                      <line x1={vproj(-3.35, 0, 1.16).x} y1={vproj(-3.35, 0, 1.16).y} x2={vproj(-3.35, 0, 2.48).x} y2={vproj(-3.35, 0, 2.48).y} stroke="#ef4444" strokeWidth="1.6" strokeDasharray="3 3" strokeLinecap="round" />
                                      <line x1={vproj(3.35, 0, 1.16).x} y1={vproj(3.35, 0, 1.16).y} x2={vproj(3.35, 0, 2.48).x} y2={vproj(3.35, 0, 2.48).y} stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
                                      <line x1={vproj(3.35, 0, 1.16).x} y1={vproj(3.35, 0, 1.16).y} x2={vproj(3.35, 0, 2.48).x} y2={vproj(3.35, 0, 2.48).y} stroke="#ef4444" strokeWidth="1.6" strokeDasharray="3 3" strokeLinecap="round" />
                                      <line x1={vbPostRBot.x} y1={vbPostRBot.y} x2={vbPostRTop.x} y2={vbPostRTop.y} stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
                                    </g>

                                    {/* Near Front Row (Left, Center, Right — Dynamic Jump-Spikers & Blockers) */}
                                    {renderVolleyballPlayer({
                                      keyName: `vb-near-fl-${volleyballRallyIdx}`,
                                      basePos: vproj(-1.85, 1.3),
                                      jerseyColor: '#dc2626',
                                      scale: 0.92,
                                      isFar: false,
                                      armsUp: true,
                                      jumpY: nearJumpFl?.y,
                                      jumpTimes: nearJumpFl?.times,
                                    })}
                                    {renderVolleyballPlayer({
                                      keyName: `vb-near-fc-${volleyballRallyIdx}`,
                                      basePos: vproj(-0.2, 1.55),
                                      jerseyColor: '#dc2626',
                                      scale: 0.94,
                                      isFar: false,
                                      armsUp: true,
                                      jumpY: nearJumpFc?.y,
                                      jumpTimes: nearJumpFc?.times,
                                    })}
                                    {renderVolleyballPlayer({
                                      keyName: `vb-near-fr-${volleyballRallyIdx}`,
                                      basePos: vproj(1.85, 1.3),
                                      jerseyColor: '#dc2626',
                                      scale: 0.92,
                                      isFar: false,
                                      armsUp: true,
                                      jumpY: nearJumpFr?.y,
                                      jumpTimes: nearJumpFr?.times,
                                    })}
                                    {/* Near Back Row (Back-Left, Libero Center, Back-Right) */}
                                    {renderVolleyballPlayer({
                                      keyName: `vb-near-bl-${volleyballRallyIdx}`,
                                      basePos: vproj(-1.85, 4.55),
                                      shiftPos: [vproj(-1.85, 4.55), vproj(-1.6, 4.15), vproj(-1.95, 4.7), vproj(-1.85, 4.55)],
                                      shiftTimes: [0, 0.45, 0.8, 1],
                                      jerseyColor: '#dc2626',
                                      scale: 1.02,
                                      isFar: false,
                                    })}
                                    {renderVolleyballPlayer({
                                      keyName: `vb-near-bc-libero-${volleyballRallyIdx}`,
                                      basePos: vproj(0, 5.05),
                                      shiftPos: [vproj(0, 5.05), vproj(0.35, 4.75), vproj(-0.3, 4.85), vproj(0, 5.05)],
                                      shiftTimes: [0, 0.48, 0.85, 1],
                                      jerseyColor: '#38bdf8',
                                      scale: 1.04,
                                      isFar: false,
                                    })}
                                    {renderVolleyballPlayer({
                                      keyName: `vb-near-br-${volleyballRallyIdx}`,
                                      basePos: vproj(1.85, 4.55),
                                      shiftPos:
                                        activeVb.serverSide === 'near'
                                          ? [vproj(2.25, 7.0), vproj(2.15, 6.7), vproj(1.85, 4.55), vproj(1.85, 4.55)]
                                          : [vproj(1.85, 4.55), vproj(1.6, 4.15), vproj(1.9, 4.7), vproj(1.85, 4.55)],
                                      shiftTimes: activeVb.serverSide === 'near' ? [0, 0.1, 0.34, 1] : [0, 0.48, 0.78, 1],
                                      jerseyColor: '#dc2626',
                                      scale: 1.02,
                                      isFar: false,
                                      armsUp: activeVb.serverSide === 'near',
                                      jumpY: activeVb.serverSide === 'near' ? makeJump(0.1, 18).y : undefined,
                                      jumpTimes: activeVb.serverSide === 'near' ? makeJump(0.1, 18).times : undefined,
                                    })}

                                    {/* Animated Classic Blue & Yellow FIVB Volleyball */}
                                    <motion.g
                                      initial={{ x: vbBallPts[0].x, y: vbBallPts[0].y }}
                                      animate={{
                                        x: vbBallPts.map((p) => p.x),
                                        y: vbBallPts.map((p) => p.y),
                                        rotate: vbBallPts.map((_, idx) => idx * 40),
                                      }}
                                      transition={{ duration: VB_DUR, ease: 'linear' }}
                                    >
                                      <circle r="9.5" fill="url(#vbBallGlow)" opacity="0.35" />
                                      <circle cx="0" cy="0" r="5.0" fill="#facc15" stroke="#1e3a8a" strokeWidth="0.65" />
                                      <path d="M -4.4 -2.3 Q 0 -0.6 4.4 -2.3 A 4.9 4.9 0 0 0 -4.4 -2.3 Z" fill="#2563eb" />
                                      <path d="M -4.4 2.3 Q 0 0.6 4.4 2.3 A 4.9 4.9 0 0 1 -4.4 2.3 Z" fill="#2563eb" />
                                      <path d="M -3.2 -3.8 Q -0.9 0 -3.2 3.8" stroke="#1e3a8a" strokeWidth="0.55" fill="none" />
                                      <path d="M 3.2 -3.8 Q 0.9 0 3.2 3.8" stroke="#1e3a8a" strokeWidth="0.55" fill="none" />
                                      <circle cx="0" cy="0" r="5.0" fill="url(#vbBallShade)" />
                                      <ellipse cx="-1.5" cy="-1.7" rx="1.5" ry="0.8" fill="#ffffff" opacity="0.55" transform="rotate(-30 -1.5 -1.7)" />
                                    </motion.g>
                                  </g>
                                </svg>
                              );
                            })()}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Minimal Sport Scene Switcher Pills */}
                    {!hideSwitcher && (
                      <div className="inline-flex items-center gap-1 p-1 rounded-full bg-card/80 border border-border/70 backdrop-blur-sm">
                        {(['badminton', 'cricket', 'football', 'pickleball', 'volleyball'] as const).map((scene) => {
                          const active = heroSportScene === scene;
                          return (
                            <button
                              key={scene}
                              type="button"
                              onClick={() => setHeroSportScene(scene)}
                              className={`px-3 py-1 rounded-full text-[11px] font-semibold capitalize transition-all cursor-pointer ${
                                active
                                  ? 'bg-primary/15 text-primary'
                                  : 'text-text-muted hover:text-foreground'
                              }`}
                            >
                              {scene}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
}

