'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface EidFestiveFrameProps {
  /** How long (in ms) the top & bottom Eid artwork stays visible before disappearing */
  displayDurationMs?: number;
  /** How often (in ms) the frame reappears while Eid is active */
  repeatIntervalMs?: number;
}

export function EidFestiveFrame({
  displayDurationMs = 10000,
  repeatIntervalMs = 10 * 60 * 1000,
}: EidFestiveFrameProps) {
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
          {/* ── TOP: Edge-to-Edge Emerald & Gold Eid Garland with Hanging Fanoos Lanterns & Crescents ── */}
          <motion.div
            key="eid-top-garland"
            initial={{ opacity: 0, y: -64, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -56, scale: 0.97 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed top-0 inset-x-0 z-[60] pointer-events-none select-none flex flex-col items-center overflow-hidden"
          >
            {/* Full-Width Emerald & Gold Top Trim */}
            <div
              className="w-full h-[5px]"
              style={{
                background: 'linear-gradient(90deg, #065f46 0%, #f59e0b 28%, #fef08a 50%, #10b981 72%, #065f46 100%)',
              }}
            />
            <div
              className="w-full h-[78px] sm:h-[96px] md:h-[112px] -mt-0.5 drop-shadow-[0_6px_14px_rgba(0,0,0,0.24)]"
              style={{
                backgroundImage: "url('/images/festivals/eid-top.png')",
                backgroundRepeat: 'repeat-x',
                backgroundPosition: 'top center',
                backgroundSize: 'auto 100%',
              }}
            />
          </motion.div>

          {/* ── BOTTOM: Realistic Grand Mosque, Golden Crescent, Fanoos Lanterns & White Jasmine ── */}
          <motion.div
            key="eid-bottom-mosque"
            initial={{ opacity: 0, y: 76, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 68, scale: 0.94 }}
            transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
            className="fixed bottom-0 inset-x-0 z-[60] pointer-events-none select-none flex flex-col items-center"
          >
            <div className="relative w-full max-w-[440px] sm:max-w-[540px] md:max-w-[640px] px-2 flex justify-center">
              {/* Warm Golden & Emerald Horizon Glow */}
              <div
                className="absolute bottom-0 inset-x-6 h-20 rounded-full blur-2xl opacity-45 dark:opacity-55 pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at center, #fde047 0%, #10b981 52%, transparent 82%)',
                }}
              />
              <img
                src="/images/festivals/eid-bottom.png"
                alt="Eid Mubarak — Grand Mosque, Golden Crescent & Fanoos Lanterns"
                className="relative z-10 w-full h-auto max-h-[155px] sm:max-h-[185px] md:max-h-[210px] object-contain object-bottom drop-shadow-[0_-6px_20px_rgba(0,0,0,0.28)]"
              />
            </div>

            {/* Full-Width Emerald & Gold Bottom Ribbon */}
            <div
              className="w-full h-[6px]"
              style={{
                background: 'linear-gradient(90deg, #065f46 0%, #f59e0b 28%, #fef08a 50%, #10b981 72%, #065f46 100%)',
              }}
            />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
