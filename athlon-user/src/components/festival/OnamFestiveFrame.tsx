'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface OnamFestiveFrameProps {
  /** How long (in ms) the top & bottom Onam artwork stays visible before disappearing */
  displayDurationMs?: number;
  /** How often (in ms) the frame reappears while the festival is active */
  repeatIntervalMs?: number;
}

export function OnamFestiveFrame({
  displayDurationMs = 10000,
  repeatIntervalMs = 10 * 60 * 1000,
}: OnamFestiveFrameProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let hideTimer: number | undefined;

    const triggerCycle = () => {
      setVisible(true);
      if (hideTimer !== undefined) {
        window.clearTimeout(hideTimer);
      }
      hideTimer = window.setTimeout(() => {
        setVisible(false);
      }, displayDurationMs);
    };

    // Show immediately on mount
    triggerCycle();

    // Reappear every repeatIntervalMs (default 10 minutes)
    const intervalId = window.setInterval(triggerCycle, repeatIntervalMs);

    return () => {
      window.clearInterval(intervalId);
      if (hideTimer !== undefined) {
        window.clearTimeout(hideTimer);
      }
    };
  }, [displayDurationMs, repeatIntervalMs]);

  return (
    <AnimatePresence>
      {visible && (
        <>
          {/* ── TOP: Kerala Onam Thoranam (Mango Leaves, Marigold Garlands & Konnappoo) ── */}
          <motion.div
            key="onam-top-thoranam"
            initial={{ opacity: 0, y: -56, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -52, scale: 0.97 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed top-0 inset-x-0 z-[60] pointer-events-none select-none overflow-hidden"
          >
            <svg
              viewBox="0 0 1200 125"
              preserveAspectRatio="xMidYMin slice"
              className="w-full h-[72px] sm:h-[96px] md:h-[112px] drop-shadow-[0_6px_14px_rgba(0,0,0,0.18)]"
            >
              <defs>
                <linearGradient id="onamKasavuGold" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#b45309" />
                  <stop offset="25%" stopColor="#facc15" />
                  <stop offset="50%" stopColor="#fef08a" />
                  <stop offset="75%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#b45309" />
                </linearGradient>
                <linearGradient id="onamLeafGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#15803d" />
                  <stop offset="60%" stopColor="#16a34a" />
                  <stop offset="100%" stopColor="#4ade80" />
                </linearGradient>
                <radialGradient id="onamMarigold" cx="40%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#fde047" />
                  <stop offset="55%" stopColor="#f97316" />
                  <stop offset="100%" stopColor="#c2410c" />
                </radialGradient>
              </defs>

              {/* Top Golden Kasavu Trim Bar */}
              <rect x="0" y="0" width="1200" height="7" fill="url(#onamKasavuGold)" />

              {/* Draped Golden Garland Swags (4 graceful arches across viewport) */}
              {[0, 300, 600, 900].map((x0, idx) => (
                <g key={`arch-${idx}`}>
                  {/* Mango leaves tucked along the arch */}
                  {[0.12, 0.28, 0.5, 0.72, 0.88].map((t, li) => {
                    const lx = x0 + t * 300;
                    const ly = 8 + Math.sin(t * Math.PI) * 44;
                    const angle = (t - 0.5) * 46;
                    return (
                      <g key={`leaf-${idx}-${li}`} transform={`translate(${lx}, ${ly}) rotate(${angle})`}>
                        <path
                          d="M 0,0 C -9,12 -7,28 0,38 C 7,28 9,12 0,0 Z"
                          fill="url(#onamLeafGrad)"
                          stroke="#14532d"
                          strokeWidth="0.9"
                        />
                        <line x1="0" y1="3" x2="0" y2="33" stroke="#dcfce7" strokeWidth="0.9" opacity="0.7" />
                      </g>
                    );
                  })}

                  {/* Main Curved Garland String */}
                  <path
                    d={`M ${x0},6 Q ${x0 + 150},66 ${x0 + 300},6`}
                    fill="none"
                    stroke="url(#onamKasavuGold)"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />

                  {/* Marigold & Jasmine Blossoms along the swag */}
                  {[0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.92].map((t, fi) => {
                    const fx = x0 + t * 300;
                    const fy = 6 + Math.sin(t * Math.PI) * 32;
                    const isJasmine = fi % 2 === 1;
                    return isJasmine ? (
                      <g key={`fl-${idx}-${fi}`} transform={`translate(${fx}, ${fy})`}>
                        <circle r="7.5" fill="#ffffff" stroke="#e2e8f0" strokeWidth="0.8" />
                        <circle r="2.8" fill="#f59e0b" />
                      </g>
                    ) : (
                      <g key={`fl-${idx}-${fi}`} transform={`translate(${fx}, ${fy})`}>
                        <circle r="10.5" fill="url(#onamMarigold)" />
                        <circle r="4.5" fill="#fef08a" opacity="0.85" />
                        <circle r="2" fill="#dc2626" />
                      </g>
                    );
                  })}

                  {/* Hanging Konnappoo Golden-Shower Cluster at each Arch Peak & Junction */}
                  <g transform={`translate(${x0 + 150}, 42)`}>
                    <line x1="0" y1="0" x2="0" y2="48" stroke="#15803d" strokeWidth="1.8" />
                    {[
                      { dx: -8, dy: 12, r: 5.2, c: '#fde047' },
                      { dx: 8, dy: 14, r: 5.0, c: '#facc15' },
                      { dx: 0, dy: 21, r: 5.6, c: '#fef08a' },
                      { dx: -7, dy: 29, r: 4.6, c: '#facc15' },
                      { dx: 7, dy: 31, r: 4.4, c: '#fde047' },
                      { dx: 0, dy: 40, r: 4.0, c: '#eab308' },
                      { dx: 0, dy: 49, r: 3.0, c: '#ca8a04' },
                    ].map((b, bi) => (
                      <g key={`kon-${idx}-${bi}`} transform={`translate(${b.dx}, ${b.dy})`}>
                        <circle r={b.r} fill={b.c} />
                        <circle r={b.r * 0.35} fill="#d97706" />
                      </g>
                    ))}
                  </g>
                </g>
              ))}

              {/* Hanging Brass Bells at Arch Junctions */}
              {[300, 600, 900].map((bx, bi) => (
                <g key={`bell-${bi}`} transform={`translate(${bx}, 8)`}>
                  <line x1="0" y1="0" x2="0" y2="24" stroke="#f59e0b" strokeWidth="2" />
                  <path
                    d="M -9,38 C -9,26 -5,22 0,22 C 5,22 9,26 9,38 L 12,42 L -12,42 Z"
                    fill="url(#onamKasavuGold)"
                    stroke="#92400e"
                    strokeWidth="0.9"
                  />
                  <circle cx="0" cy="44" r="3" fill="#b45309" />
                </g>
              ))}
            </svg>
          </motion.div>

          {/* ── BOTTOM: Realistic King Mahabali (Maveli) with Olakkuda, Nilavilakku & Athapookalam ── */}
          <motion.div
            key="onam-bottom-maveli"
            initial={{ opacity: 0, y: 80, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 72, scale: 0.94 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed bottom-0 inset-x-0 z-[60] pointer-events-none select-none flex flex-col items-center"
          >
            <div className="relative w-full max-w-[320px] sm:max-w-[370px] md:max-w-[420px] px-2 flex justify-center">
              {/* Soft warm golden halo behind Maveli */}
              <div
                className="absolute bottom-0 inset-x-6 h-24 rounded-full blur-2xl opacity-45 dark:opacity-55 pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at center, #facc15 0%, #f59e0b 45%, transparent 80%)',
                }}
              />
              <img
                src="/images/festivals/onam-maveli.png"
                alt="Happy Onam — King Mahabali"
                className="relative z-10 w-full h-auto max-h-[210px] sm:max-h-[245px] md:max-h-[275px] object-contain object-bottom drop-shadow-[0_-6px_20px_rgba(0,0,0,0.28)]"
              />
            </div>

            {/* Full-Width Golden Kasavu Bottom Ribbon */}
            <div
              className="w-full h-[6px]"
              style={{
                background: 'linear-gradient(90deg, #b45309 0%, #facc15 28%, #fef08a 50%, #f59e0b 72%, #b45309 100%)',
              }}
            />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
