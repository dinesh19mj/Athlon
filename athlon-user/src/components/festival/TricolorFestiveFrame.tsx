'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface TricolorFestiveFrameProps {
  /** How long (in ms) the top & bottom Tricolor artwork stays visible before disappearing */
  displayDurationMs?: number;
  /** How often (in ms) the frame reappears while Independence/Republic Day is active */
  repeatIntervalMs?: number;
}

export function TricolorFestiveFrame({
  displayDurationMs = 10000,
  repeatIntervalMs = 10 * 60 * 1000,
}: TricolorFestiveFrameProps) {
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

    triggerCycle();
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
          {/* ── TOP: Edge-to-Edge Saffron, White & Green Patriotic Bunting, Marigold Swags & Ashoka Chakra Medallions ── */}
          <motion.div
            key="tricolor-top-garland"
            initial={{ opacity: 0, y: -64, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -56, scale: 0.97 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed top-0 inset-x-0 z-[60] pointer-events-none select-none overflow-hidden"
          >
            {/* Tricolor Top Ribbon */}
            <div
              className="w-full h-[5px]"
              style={{
                background: 'linear-gradient(90deg, #FF9933 0%, #FFFFFF 50%, #138808 100%)',
              }}
            />
            <svg
              viewBox="0 0 1200 112"
              preserveAspectRatio="xMidYMin slice"
              className="w-full h-[76px] sm:h-[94px] md:h-[110px] drop-shadow-[0_6px_14px_rgba(0,0,0,0.2)]"
            >
              <defs>
                <linearGradient id="triSaffron" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ff9933" />
                  <stop offset="100%" stopColor="#ea580c" />
                </linearGradient>
                <linearGradient id="triGreen" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#16a34a" />
                  <stop offset="100%" stopColor="#138808" />
                </linearGradient>
                <linearGradient id="triWhite" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="100%" stopColor="#e2e8f0" />
                </linearGradient>
                <linearGradient id="triGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="50%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#b45309" />
                </linearGradient>
              </defs>

              {[0, 300, 600, 900].map((x0, idx) => (
                <g key={`tri-arch-${idx}`}>
                  {/* Draped Tricolor Silk Bunting Pennants */}
                  {[0, 1, 2, 3, 4, 5].map((fi) => {
                    const t1 = fi / 6;
                    const t2 = (fi + 1) / 6;
                    const tm = (t1 + t2) / 2;
                    const px1 = x0 + t1 * 300;
                    const px2 = x0 + t2 * 300;
                    const pm = x0 + tm * 300;
                    const py1 = 4 + Math.sin(t1 * Math.PI) * 32;
                    const py2 = 4 + Math.sin(t2 * Math.PI) * 32;
                    const tipY = 42 + Math.sin(tm * Math.PI) * 34;
                    const fillId =
                      fi % 3 === 0 ? 'url(#triSaffron)' : fi % 3 === 1 ? 'url(#triWhite)' : 'url(#triGreen)';
                    return (
                      <polygon
                        key={`pennant-${idx}-${fi}`}
                        points={`${px1},${py1} ${px2},${py2} ${pm},${tipY}`}
                        fill={fillId}
                        stroke="rgba(15,23,42,0.14)"
                        strokeWidth="0.8"
                      />
                    );
                  })}

                  {/* Golden Cord Curve */}
                  <path
                    d={`M ${x0},4 Q ${x0 + 150},68 ${x0 + 300},4`}
                    fill="none"
                    stroke="url(#triGold)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />

                  {/* Hanging Ashoka Chakra Medallion at each Arch Center */}
                  <g transform={`translate(${x0 + 150}, 66)`}>
                    <line x1="0" y1="-28" x2="0" y2="-13" stroke="#f59e0b" strokeWidth="1.8" />
                    <circle r="14" fill="#ffffff" stroke="url(#triGold)" strokeWidth="2.4" />
                    <circle r="10.2" fill="none" stroke="#000080" strokeWidth="1.5" />
                    {Array.from({ length: 12 }).map((_, s) => {
                      const a = (Math.PI * 2 * s) / 12;
                      return (
                        <line
                          key={`sp-${s}`}
                          x1="0"
                          y1="0"
                          x2={Math.cos(a) * 10}
                          y2={Math.sin(a) * 10}
                          stroke="#000080"
                          strokeWidth="0.9"
                        />
                      );
                    })}
                    <circle r="2.2" fill="#000080" />
                    {/* Tricolor Tassel below Medallion */}
                    <line x1="-3" y1="15" x2="-4" y2="30" stroke="#FF9933" strokeWidth="2.2" strokeLinecap="round" />
                    <line x1="0" y1="15" x2="0" y2="33" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
                    <line x1="3" y1="15" x2="4" y2="30" stroke="#138808" strokeWidth="2.2" strokeLinecap="round" />
                  </g>
                </g>
              ))}

              {/* Hanging Miniature Waving Tiranga Flags at Junctions */}
              {[300, 600, 900].map((fx, fi) => (
                <g key={`jflag-${fi}`} transform={`translate(${fx}, 8)`}>
                  <line x1="0" y1="0" x2="0" y2="54" stroke="#b45309" strokeWidth="2.2" strokeLinecap="round" />
                  <circle cx="0" cy="0" r="3.5" fill="#fbbf24" />
                  <g transform="translate(1, 10)">
                    <rect width="38" height="8" y="0" fill="#FF9933" rx="1" />
                    <rect width="38" height="8" y="8" fill="#FFFFFF" />
                    <rect width="38" height="8" y="16" fill="#138808" rx="1" />
                    <rect width="38" height="24" fill="none" stroke="rgba(15,23,42,0.16)" strokeWidth="0.7" rx="1" />
                    <circle cx="19" cy="12" r="3.2" fill="none" stroke="#000080" strokeWidth="1.1" />
                    <circle cx="19" cy="12" r="0.8" fill="#000080" />
                  </g>
                </g>
              ))}
            </svg>
          </motion.div>

          {/* ── BOTTOM: Iconic India Gate Heritage Showcase, Billowing Tiranga Flag & Tricolor Ribbons ── */}
          <motion.div
            key="tricolor-bottom-india"
            initial={{ opacity: 0, y: 76, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 68, scale: 0.94 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed bottom-0 inset-x-0 z-[60] pointer-events-none select-none flex flex-col items-center"
          >
            <div className="relative w-full max-w-[460px] sm:max-w-[560px] md:max-w-[660px] px-2 flex justify-center">
              {/* Warm Sunrise Tricolor Glow */}
              <div
                className="absolute bottom-0 inset-x-8 h-20 rounded-full blur-2xl opacity-45 dark:opacity-55 pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at center, #FF9933 0%, #fbbf24 45%, #138808 80%, transparent 100%)',
                }}
              />
              <img
                src="/images/festivals/tricolor-bottom.png"
                alt="India Gate, Red Fort & Indian National Flag"
                className="relative z-10 w-full h-auto max-h-[160px] sm:max-h-[195px] md:max-h-[225px] object-contain object-bottom drop-shadow-[0_-6px_20px_rgba(0,0,0,0.28)]"
              />
            </div>

            {/* Full-Width Indian Tricolor Bottom Ribbon */}
            <div
              className="w-full h-[6px]"
              style={{
                background: 'linear-gradient(90deg, #FF9933 0%, #FFFFFF 50%, #138808 100%)',
              }}
            />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
