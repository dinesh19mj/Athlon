'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface DiwaliFestiveFrameProps {
  /** How long (in ms) the top & bottom Diwali artwork stays visible before disappearing */
  displayDurationMs?: number;
  /** How often (in ms) the frame reappears while Diwali is active */
  repeatIntervalMs?: number;
}

export function DiwaliFestiveFrame({
  displayDurationMs = 10000,
  repeatIntervalMs = 10 * 60 * 1000,
}: DiwaliFestiveFrameProps) {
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
          {/* ── TOP: Realistic Diwali Marigold Bandhanwar / Toran & Glowing Kandil Lanterns ── */}
          <motion.div
            key="diwali-top-toran"
            initial={{ opacity: 0, y: -64, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -56, scale: 0.97 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed top-0 inset-x-0 z-[60] pointer-events-none select-none flex flex-col items-center overflow-hidden"
          >
            {/* Full-Width Golden Trim Bar */}
            <div
              className="w-full h-[5px]"
              style={{
                background: 'linear-gradient(90deg, #b45309 0%, #f59e0b 28%, #fef08a 50%, #f59e0b 72%, #b45309 100%)',
              }}
            />
            <div
              className="w-full h-[78px] sm:h-[96px] md:h-[112px] -mt-0.5 drop-shadow-[0_6px_14px_rgba(0,0,0,0.24)]"
              style={{
                backgroundImage: "url('/images/festivals/diwali-top.png')",
                backgroundRepeat: 'repeat-x',
                backgroundPosition: 'top center',
                backgroundSize: 'auto 100%',
              }}
            />
          </motion.div>

          {/* ── BOTTOM: Realistic Diwali Brass Kalash, Floral Rangoli & Glowing Terracotta Diyas ── */}
          <motion.div
            key="diwali-bottom-diyas"
            initial={{ opacity: 0, y: 76, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 68, scale: 0.94 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed bottom-0 inset-x-0 z-[60] pointer-events-none select-none flex flex-col items-center"
          >
            <div className="relative w-full max-w-[420px] sm:max-w-[520px] md:max-w-[600px] px-2 flex justify-center">
              {/* Warm Golden Diya Horizon Glow */}
              <div
                className="absolute bottom-0 inset-x-6 h-20 rounded-full blur-2xl opacity-50 dark:opacity-60 pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at center, #fde047 0%, #f97316 48%, transparent 82%)',
                }}
              />
              <img
                src="/images/festivals/diwali-bottom.png"
                alt="Happy Diwali — Glowing Diyas, Kalash & Rangoli"
                className="relative z-10 w-full h-auto max-h-[155px] sm:max-h-[185px] md:max-h-[210px] object-contain object-bottom drop-shadow-[0_-6px_20px_rgba(0,0,0,0.28)]"
              />
            </div>

            {/* Full-Width Golden Bottom Ribbon */}
            <div
              className="w-full h-[6px]"
              style={{
                background: 'linear-gradient(90deg, #b45309 0%, #f59e0b 28%, #fef08a 50%, #f59e0b 72%, #b45309 100%)',
              }}
            />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
