'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface NewYearFestiveFrameProps {
  /** How long (in ms) the top & bottom New Year artwork stays visible before disappearing */
  displayDurationMs?: number;
  /** How often (in ms) the frame reappears while New Year is active */
  repeatIntervalMs?: number;
}

export function NewYearFestiveFrame({
  displayDurationMs = 10000,
  repeatIntervalMs = 10 * 60 * 1000,
}: NewYearFestiveFrameProps) {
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
          {/* ── TOP: Edge-to-Edge Gold & Black-Gold New Year Garland with Fairy Lights & Tassels ── */}
          <motion.div
            key="newyear-top-garland"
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
                background: 'linear-gradient(90deg, #ec4899 0%, #f59e0b 28%, #fef08a 50%, #0ea5e9 75%, #8b5cf6 100%)',
              }}
            />
            <div
              className="w-full h-[76px] sm:h-[92px] md:h-[108px] -mt-0.5 drop-shadow-[0_6px_14px_rgba(0,0,0,0.24)]"
              style={{
                backgroundImage: "url('/images/festivals/newyear-top.png?v=2')",
                backgroundRepeat: 'repeat-x',
                backgroundPosition: 'top center',
                backgroundSize: 'auto 100%',
              }}
            />
          </motion.div>

          {/* ── BOTTOM: Clinking Champagne Flutes, Metallic Balloons, Party Poppers & Gold Ribbons ── */}
          <motion.div
            key="newyear-bottom-showcase"
            initial={{ opacity: 0, y: 76, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 68, scale: 0.94 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed bottom-0 inset-x-0 z-[60] pointer-events-none select-none flex flex-col items-center"
          >
            <div className="relative w-full max-w-[440px] sm:max-w-[540px] md:max-w-[640px] px-2 flex justify-center">
              {/* Warm Champagne-Gold Horizon Glow */}
              <div
                className="absolute bottom-0 inset-x-6 h-20 rounded-full blur-2xl opacity-45 dark:opacity-55 pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at center, #fef08a 0%, #f59e0b 48%, transparent 82%)',
                }}
              />
              <img
                src="/images/festivals/newyear-bottom.png?v=2"
                alt="Happy New Year — Bursting Confetti Poppers, Fireworks & Celebration Balloons"
                className="relative z-10 w-full h-auto max-h-[145px] sm:max-h-[175px] md:max-h-[198px] object-contain object-bottom drop-shadow-[0_-6px_20px_rgba(0,0,0,0.28)]"
              />
            </div>

            <div
              className="w-full h-[6px]"
              style={{
                background: 'linear-gradient(90deg, #ec4899 0%, #f59e0b 28%, #fef08a 50%, #0ea5e9 75%, #8b5cf6 100%)',
              }}
            />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
