'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface PongalFestiveFrameProps {
  /** How long (in ms) the top & bottom Pongal artwork stays visible before disappearing */
  displayDurationMs?: number;
  /** How often (in ms) the frame reappears while Pongal is active */
  repeatIntervalMs?: number;
}

export function PongalFestiveFrame({
  displayDurationMs = 10000,
  repeatIntervalMs = 10 * 60 * 1000,
}: PongalFestiveFrameProps) {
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
          {/* ── TOP: Traditional Tamil Maavilai Thoranam (Mango Leaves, Samanthi Marigold & Mallipoo Jasmine) ── */}
          <motion.div
            key="pongal-top-thoranam"
            initial={{ opacity: 0, y: -64, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -56, scale: 0.97 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed top-0 inset-x-0 z-[60] pointer-events-none select-none overflow-hidden"
          >
            <div
              className="w-full h-[5px]"
              style={{
                background: 'linear-gradient(90deg, #b45309 0%, #f97316 28%, #fde047 50%, #16a34a 75%, #b45309 100%)',
              }}
            />
            <svg
              viewBox="0 0 1200 112"
              preserveAspectRatio="xMidYMin slice"
              className="w-full h-[76px] sm:h-[94px] md:h-[110px] drop-shadow-[0_6px_14px_rgba(0,0,0,0.2)]"
            >
              <defs>
                <linearGradient id="pongalMangoLeaf" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#15803d" />
                  <stop offset="55%" stopColor="#16a34a" />
                  <stop offset="100%" stopColor="#4ade80" />
                </linearGradient>
                <radialGradient id="pongalSamanthi" cx="40%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#fde047" />
                  <stop offset="55%" stopColor="#f97316" />
                  <stop offset="100%" stopColor="#c2410c" />
                </radialGradient>
                <linearGradient id="pongalGold" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#b45309" />
                  <stop offset="50%" stopColor="#facc15" />
                  <stop offset="100%" stopColor="#b45309" />
                </linearGradient>
              </defs>

              {[0, 300, 600, 900].map((x0, idx) => (
                <g key={`p-arch-${idx}`}>
                  {/* Traditional Maavilai (Mango Leaves) draped cleanly along the arch */}
                  {[0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9].map((t, li) => {
                    const lx = x0 + t * 300;
                    const ly = 6 + Math.sin(t * Math.PI) * 36;
                    const angle = (t - 0.5) * 44;
                    return (
                      <g key={`ml-${idx}-${li}`} transform={`translate(${lx}, ${ly}) rotate(${angle})`}>
                        <path
                          d="M 0,0 C -10,14 -8,32 0,44 C 8,32 10,14 0,0 Z"
                          fill="url(#pongalMangoLeaf)"
                          stroke="#14532d"
                          strokeWidth="0.9"
                        />
                        <line x1="0" y1="3" x2="0" y2="38" stroke="#dcfce7" strokeWidth="0.9" opacity="0.7" />
                      </g>
                    );
                  })}

                  {/* Woven Turmeric-Gold Cord */}
                  <path
                    d={`M ${x0},6 Q ${x0 + 150},66 ${x0 + 300},6`}
                    fill="none"
                    stroke="url(#pongalGold)"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />

                  {/* Alternating Samanthi (Marigold) & Mallipoo (White Jasmine) Blossoms */}
                  {[0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9].map((t, fi) => {
                    const fx = x0 + t * 300;
                    const fy = 6 + Math.sin(t * Math.PI) * 32;
                    return fi % 2 === 1 ? (
                      <g key={`pj-${idx}-${fi}`} transform={`translate(${fx}, ${fy})`}>
                        <circle r="7.5" fill="#ffffff" stroke="#e2e8f0" strokeWidth="0.8" />
                        <circle r="2.6" fill="#f59e0b" />
                      </g>
                    ) : (
                      <g key={`pm-${idx}-${fi}`} transform={`translate(${fx}, ${fy})`}>
                        <circle r="10.5" fill="url(#pongalSamanthi)" />
                        <circle r="4.5" fill="#fef08a" opacity="0.85" />
                        <circle r="2" fill="#dc2626" />
                      </g>
                    );
                  })}

                  {/* Hanging Golden Paddy Tassel at Arch Center */}
                  <g transform={`translate(${x0 + 150}, 44)`}>
                    <line x1="0" y1="0" x2="0" y2="36" stroke="#ca8a04" strokeWidth="1.8" />
                    <ellipse cx="-6" cy="14" rx="4" ry="7" fill="#facc15" transform="rotate(-24 -6 14)" />
                    <ellipse cx="6" cy="16" rx="4" ry="7" fill="#eab308" transform="rotate(24 6 16)" />
                    <ellipse cx="-5" cy="25" rx="3.5" ry="6.5" fill="#fde047" transform="rotate(-22 -5 25)" />
                    <ellipse cx="5" cy="27" rx="3.5" ry="6.5" fill="#facc15" transform="rotate(22 5 27)" />
                    <circle cx="0" cy="38" r="3.5" fill="#dc2626" />
                  </g>
                </g>
              ))}
            </svg>
          </motion.div>

          {/* ── BOTTOM: Authentic Tamil Thai Pongal Scene (Overflowing Pongal Paanai, Karumbu Sugarcane, Surya Sun & Kolam) ── */}
          <motion.div
            key="pongal-bottom-paanai"
            initial={{ opacity: 0, y: 76, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 68, scale: 0.94 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed bottom-0 inset-x-0 z-[60] pointer-events-none select-none flex flex-col items-center"
          >
            <div className="relative w-full max-w-[460px] sm:max-w-[560px] md:max-w-[660px] px-2 flex justify-center">
              {/* Warm Rising Surya Sun Glow */}
              <div
                className="absolute bottom-0 inset-x-8 h-24 rounded-full blur-2xl opacity-55 dark:opacity-65 pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at center, #fde047 0%, #f97316 48%, transparent 82%)',
                }}
              />

              <svg
                viewBox="0 0 600 190"
                className="relative z-10 w-full h-[142px] sm:h-[170px] md:h-[192px] overflow-visible drop-shadow-[0_-6px_18px_rgba(0,0,0,0.24)]"
              >
                <defs>
                  <radialGradient id="suryaGrad" cx="50%" cy="55%" r="55%">
                    <stop offset="0%" stopColor="#fef9c3" />
                    <stop offset="45%" stopColor="#facc15" />
                    <stop offset="100%" stopColor="#f97316" />
                  </radialGradient>
                  <radialGradient id="paanaiClay" cx="35%" cy="35%" r="65%">
                    <stop offset="0%" stopColor="#fb923c" />
                    <stop offset="50%" stopColor="#c2410c" />
                    <stop offset="100%" stopColor="#7c2d12" />
                  </radialGradient>
                  <linearGradient id="karumbuStalk" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#14532d" />
                    <stop offset="45%" stopColor="#4ade80" />
                    <stop offset="100%" stopColor="#15803d" />
                  </linearGradient>
                </defs>

                {/* Radiant Rising Thai Surya (Harvest Sun) behind the Pongal Pot */}
                <g transform="translate(300, 128)">
                  {Array.from({ length: 13 }).map((_, i) => {
                    const a = Math.PI + (Math.PI * i) / 12;
                    return (
                      <line
                        key={`sunray-${i}`}
                        x1={Math.cos(a) * 66}
                        y1={Math.sin(a) * 66}
                        x2={Math.cos(a) * 102}
                        y2={Math.sin(a) * 102}
                        stroke="#fbbf24"
                        strokeWidth="4.2"
                        strokeLinecap="round"
                        opacity="0.82"
                      />
                    );
                  })}
                  <circle cx="0" cy="0" r="58" fill="url(#suryaGrad)" opacity="0.95" />
                </g>

                {/* Tall Crossed Green Karumbu (Sugarcane Stalks) on Left & Right */}
                <g transform="translate(178, 186) rotate(-18)">
                  <rect x="-7" y="-158" width="14" height="162" rx="4" fill="url(#karumbuStalk)" stroke="#14532d" strokeWidth="1" />
                  {[-30, -62, -94, -126].map((ny) => (
                    <line key={`kl-${ny}`} x1="-7" y1={ny} x2="7" y2={ny} stroke="#fef08a" strokeWidth="2.2" />
                  ))}
                  {/* Sugarcane Top Leaves */}
                  <path d="M 0,-156 Q -34,-186 -58,-156 Q -26,-162 0,-148 Z" fill="#16a34a" />
                  <path d="M 0,-156 Q 28,-192 56,-162 Q 24,-166 0,-148 Z" fill="#22c55e" />
                </g>

                <g transform="translate(422, 186) rotate(18)">
                  <rect x="-7" y="-158" width="14" height="162" rx="4" fill="url(#karumbuStalk)" stroke="#14532d" strokeWidth="1" />
                  {[-30, -62, -94, -126].map((ny) => (
                    <line key={`kr-${ny}`} x1="-7" y1={ny} x2="7" y2={ny} stroke="#fef08a" strokeWidth="2.2" />
                  ))}
                  <path d="M 0,-156 Q 34,-186 58,-156 Q 26,-162 0,-148 Z" fill="#16a34a" />
                  <path d="M 0,-156 Q -28,-192 -56,-162 Q -24,-166 0,-148 Z" fill="#22c55e" />
                </g>

                {/* Flanking Golden Harvest Paddy Sheaves */}
                <g transform="translate(86, 184) rotate(-25)">
                  <path d="M 0,0 Q 12,-48 34,-74" fill="none" stroke="#ca8a04" strokeWidth="3" strokeLinecap="round" />
                  {[0.35, 0.55, 0.75, 0.92].map((t, pi) => (
                    <g key={`pl-${pi}`} transform={`translate(${t * 32}, ${-t * 70})`}>
                      <ellipse cx="-6" cy="0" rx="5" ry="9" fill="#facc15" transform="rotate(-35 -6 0)" />
                      <ellipse cx="6" cy="-2" rx="5" ry="9" fill="#eab308" transform="rotate(35 6 -2)" />
                    </g>
                  ))}
                </g>
                <g transform="translate(514, 184) rotate(25)">
                  <path d="M 0,0 Q -12,-48 -34,-74" fill="none" stroke="#ca8a04" strokeWidth="3" strokeLinecap="round" />
                  {[0.35, 0.55, 0.75, 0.92].map((t, pi) => (
                    <g key={`pr-${pi}`} transform={`translate(${-t * 32}, ${-t * 70})`}>
                      <ellipse cx="6" cy="0" rx="5" ry="9" fill="#facc15" transform="rotate(35 6 0)" />
                      <ellipse cx="-6" cy="-2" rx="5" ry="9" fill="#eab308" transform="rotate(-35 -6 -2)" />
                    </g>
                  ))}
                </g>

                {/* Traditional Tamil Courtyard Pulli Kolam Carpet along Foreground */}
                <g transform="translate(300, 174)">
                  <ellipse cx="0" cy="4" rx="145" ry="18" fill="#ffffff" opacity="0.92" />
                  <ellipse cx="0" cy="4" rx="126" ry="14" fill="none" stroke="#dc2626" strokeWidth="2.4" strokeDasharray="8 6" />
                  <ellipse cx="0" cy="4" rx="102" ry="10.5" fill="none" stroke="#f59e0b" strokeWidth="2.2" />
                </g>

                {/* Traditional Earthen Wood Hearth (Aduppu) & Glowing Fire under Pot */}
                <g transform="translate(300, 174)">
                  {/* Wood logs */}
                  <rect x="-46" y="-8" width="92" height="10" rx="4" fill="#78350f" />
                  <rect x="-36" y="-4" width="72" height="8" rx="3" fill="#451a03" />
                  {/* Warm Cooking Flames */}
                  <path d="M -22,-6 Q -18,-26 -8,-10 Q 0,-34 10,-10 Q 20,-26 24,-6 Z" fill="#f97316" />
                  <path d="M -12,-6 Q 0,-24 12,-6 Z" fill="#fef08a" />
                </g>

                {/* ── CENTERPIECE: OVERFLOWING TRADITIONAL CLAY PONGAL PAANAI (POT) ── */}
                <g transform="translate(300, 128)">
                  {/* Gentle Rising Warm Steam Wisps */}
                  <path d="M -18,-56 Q -28,-74 -12,-88" fill="none" stroke="rgba(255,255,255,0.78)" strokeWidth="3" strokeLinecap="round" />
                  <path d="M 0,-60 Q 10,-80 -2,-96" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="3.2" strokeLinecap="round" />
                  <path d="M 18,-56 Q 28,-74 14,-88" fill="none" stroke="rgba(255,255,255,0.78)" strokeWidth="3" strokeLinecap="round" />

                  {/* Terracotta Pot Belly */}
                  <ellipse cx="0" cy="4" rx="54" ry="42" fill="url(#paanaiClay)" stroke="#7c2d12" strokeWidth="1.5" />

                  {/* Traditional Tamil Kolam Zig-Zag & White/Yellow Decorative Band on Pot */}
                  <path
                    d="M -52,0 Q 0,16 52,0"
                    fill="none"
                    stroke="#fef08a"
                    strokeWidth="5"
                  />
                  <path
                    d="M -48,12 Q -36,20 -24,12 Q -12,20 0,12 Q 12,20 24,12 Q 36,20 48,12"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  {/* Kumkum & Turmeric Dots */}
                  {[-30, -15, 0, 15, 30].map((dx) => (
                    <circle key={`kdot-${dx}`} cx={dx} cy="3" r="2.6" fill="#dc2626" />
                  ))}

                  {/* Fresh Green Manjal Kothu (Turmeric Plant) Tied Around Pot Neck */}
                  <path d="M -36,-24 Q 0,-16 36,-24" fill="none" stroke="#facc15" strokeWidth="4" />
                  <path d="M -34,-24 Q -58,-38 -52,-56 Q -38,-44 -30,-26 Z" fill="#16a34a" />
                  <path d="M 34,-24 Q 58,-38 52,-56 Q 38,-44 30,-26 Z" fill="#16a34a" />

                  {/* Pot Rim */}
                  <ellipse cx="0" cy="-32" rx="40" ry="10" fill="#9a3412" stroke="#7c2d12" strokeWidth="1.2" />

                  {/* Joyfully Overflowing Creamy White Pongal Froth ("Pongalo Pongal!") */}
                  <g fill="#fffbeb" stroke="#fde68a" strokeWidth="0.9">
                    <circle cx="-22" cy="-36" r="13" />
                    <circle cx="0" cy="-42" r="16" />
                    <circle cx="22" cy="-36" r="13" />
                    {/* Creamy Pongal Overflowing down the Pot Sides */}
                    <path d="M -32,-32 Q -38,-14 -28,-8 Q -22,-14 -20,-28 Z" />
                    <path d="M 28,-32 Q 38,-12 26,-4 Q 18,-12 18,-28 Z" />
                    <path d="M -6,-30 Q -2,-8 6,-12 Q 10,-18 6,-30 Z" />
                  </g>
                </g>
              </svg>
            </div>

            {/* Full-Width Thai Pongal Golden-Saffron Bottom Ribbon */}
            <div
              className="w-full h-[6px]"
              style={{
                background: 'linear-gradient(90deg, #b45309 0%, #f97316 28%, #fde047 50%, #16a34a 75%, #b45309 100%)',
              }}
            />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
