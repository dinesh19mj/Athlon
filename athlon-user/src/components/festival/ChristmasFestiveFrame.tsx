'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ChristmasFestiveFrameProps {
  /** How long (in ms) the top & bottom Christmas artwork stays visible before disappearing */
  displayDurationMs?: number;
  /** How often (in ms) the frame reappears while Christmas is active */
  repeatIntervalMs?: number;
}

export function ChristmasFestiveFrame({
  displayDurationMs = 10000,
  repeatIntervalMs = 10 * 60 * 1000,
}: ChristmasFestiveFrameProps) {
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
          {/* ── TOP: Edge-to-Edge Lush Pine Garland with Fairy Lights, Bells & Baubles ── */}
          <motion.div
            key="christmas-top-garland"
            initial={{ opacity: 0, y: -64, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -56, scale: 0.97 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed top-0 inset-x-0 z-[60] pointer-events-none select-none flex flex-col items-center overflow-hidden"
          >
            <div
              className="w-full h-[5px]"
              style={{
                background: 'linear-gradient(90deg, #991b1b 0%, #dc2626 26%, #fbbf24 50%, #15803d 74%, #14532d 100%)',
              }}
            />
            <div
              className="w-full h-[78px] sm:h-[96px] md:h-[112px] -mt-0.5 drop-shadow-[0_6px_14px_rgba(0,0,0,0.24)]"
              style={{
                backgroundImage: "url('/images/festivals/christmas-top.png')",
                backgroundRepeat: 'repeat-x',
                backgroundPosition: 'top center',
                backgroundSize: 'auto 100%',
              }}
            />
          </motion.div>

          {/* ── BOTTOM: Realistic Santa Claus, Christmas Tree, Snowman & Gift Boxes ── */}
          <motion.div
            key="christmas-bottom-santa"
            initial={{ opacity: 0, y: 76, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 68, scale: 0.94 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed bottom-0 inset-x-0 z-[60] pointer-events-none select-none flex flex-col items-center"
          >
            <div className="relative w-full max-w-[440px] sm:max-w-[540px] md:max-w-[640px] px-2 flex justify-center">
              {/* Warm Festive Crimson-Gold Glow */}
              <div
                className="absolute bottom-0 inset-x-6 h-20 rounded-full blur-2xl opacity-45 dark:opacity-55 pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at center, #fef08a 0%, #ef4444 48%, transparent 82%)',
                }}
              />
              <img
                src="/images/festivals/christmas-bottom.png"
                alt="Merry Christmas — Santa Claus, Christmas Tree, Snowman & Gifts"
                className="relative z-10 w-full h-auto max-h-[160px] sm:max-h-[195px] md:max-h-[225px] object-contain object-bottom drop-shadow-[0_-6px_20px_rgba(0,0,0,0.28)]"
              />
            </div>

            <div
              className="w-full h-[6px]"
              style={{
                background: 'linear-gradient(90deg, #991b1b 0%, #dc2626 26%, #fbbf24 50%, #15803d 74%, #14532d 100%)',
              }}
            />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
