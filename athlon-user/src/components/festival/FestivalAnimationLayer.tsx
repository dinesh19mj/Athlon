'use client';

import React, { useEffect, useRef, useState } from 'react';
import { FestivalAnimationType, FestivalIntensity } from '@/lib/api/festival';
import { OnamFestiveFrame } from './OnamFestiveFrame';
import { DiwaliFestiveFrame } from './DiwaliFestiveFrame';
import { EidFestiveFrame } from './EidFestiveFrame';
import { NewYearFestiveFrame } from './NewYearFestiveFrame';
import { ChristmasFestiveFrame } from './ChristmasFestiveFrame';
import { TricolorFestiveFrame } from './TricolorFestiveFrame';
import { PongalFestiveFrame } from './PongalFestiveFrame';

interface FestivalAnimationLayerProps {
  animationType: FestivalAnimationType;
  intensity?: FestivalIntensity;
  accentColor?: string | null;
  frameDisplaySeconds?: number | null;
  frameRepeatMinutes?: number | null;
  animationDisplaySeconds?: number | null;
  animationRepeatMinutes?: number | null;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  rotation: number;
  vRot: number;
  life: number;
  maxLife: number;
  shape?: 'circle' | 'rect' | 'petal' | 'flower' | 'leaf' | 'konnappoo' | 'onam_umbrella' | 'pookalam' | 'kolam' | 'jasmine' | 'crescent' | 'lantern' | 'sparkle4' | 'tricolor_balloon' | 'ashoka_chakra' | 'xmas_tree' | 'gift_box' | 'candy_cane' | 'santa_face' | 'xmas_balloon' | 'kite' | 'wheat_ear' | 'harvest_sun' | 'star' | 'snowflake' | 'spark' | 'diya' | 'rocket' | 'gulal_cloud' | 'splatter' | 'indian_flag' | 'ornament';
  phase?: number;
  targetY?: number;
  trail?: { x: number; y: number }[];
  maxSize?: number;
}

const PALETTES: Record<FestivalAnimationType, string[]> = {
  FIREWORKS: ['#38bdf8', '#f43f5e', '#fde047', '#a855f7', '#22d3ee', '#fb7185', '#ffffff'],
  DIYA_SPARKLES: ['#f59e0b', '#fbbf24', '#fde68a', '#fb923c', '#f97316', '#ea580c'],
  COLOR_SPLASH: ['#ec4899', '#8b5cf6', '#f59e0b', '#10b981', '#06b6d4', '#f43f5e'],
  SNOWFALL: ['#38bdf8', '#0ea5e9', '#7dd3fc', '#0284c7'],
  TRICOLOR_CONFETTI: ['#ff9933', '#ffffff', '#138808', '#ff9933', '#138808'],
  FLORAL_PETALS: ['#f59e0b', '#fb923c', '#eab308', '#ef4444', '#ec4899', '#facc15'],
  PONGAL_KITES: ['#f59e0b', '#f97316', '#eab308', '#16a34a', '#dc2626', '#fde047'],
  STARS_CRESCENT: ['#d97706', '#f59e0b', '#eab308', '#059669', '#10b981'],
  GOLDEN_CONFETTI: ['#f59e0b', '#fbbf24', '#f97316', '#fde047', '#ea580c'],
};

function getParticleCount(intensity: FestivalIntensity, isMobile: boolean): number {
  const base = intensity === 'HIGH' ? 70 : intensity === 'LOW' ? 24 : 44;
  return isMobile ? Math.round(base * 0.65) : base;
}

export function FestivalAnimationLayer({
  animationType,
  intensity = 'MEDIUM',
  accentColor,
  frameDisplaySeconds,
  frameRepeatMinutes,
  animationDisplaySeconds,
  animationRepeatMinutes,
}: FestivalAnimationLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [canvasVisible, setCanvasVisible] = useState(true);
  const canvasVisibleRef = useRef(true);
  const displayMs = Math.max(3, Math.min(120, Number(frameDisplaySeconds) || 10)) * 1000;
  const repeatMs = Math.max(1, Math.min(1440, Number(frameRepeatMinutes) || 10)) * 60 * 1000;
  const animDisplaySec = Math.max(0, Math.min(600, Number(animationDisplaySeconds) || 0));
  const animRepeatMin = Math.max(1, Math.min(1440, Number(animationRepeatMinutes) || 10));

  useEffect(() => {
    if (animDisplaySec <= 0) {
      canvasVisibleRef.current = true;
      setCanvasVisible(true);
      return;
    }

    let hideTimer: number | undefined;
    const triggerAnimCycle = () => {
      canvasVisibleRef.current = true;
      setCanvasVisible(true);
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        canvasVisibleRef.current = false;
        setCanvasVisible(false);
      }, animDisplaySec * 1000);
    };

    triggerAnimCycle();
    const intervalId = window.setInterval(triggerAnimCycle, animRepeatMin * 60 * 1000);

    return () => {
      window.clearInterval(intervalId);
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
    };
  }, [animDisplaySec, animRepeatMin, animationType]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let animFrameId = 0;
    let isPaused = document.hidden;

    const palette = [...(PALETTES[animationType] || PALETTES.GOLDEN_CONFETTI)];
    if (accentColor && /^#[0-9a-fA-F]{3,8}$/.test(accentColor.trim())) {
      palette.push(accentColor.trim());
    }

    const pickColor = () => palette[Math.floor(Math.random() * palette.length)];
    const count = getParticleCount(intensity, width < 768);
    const particles: Particle[] = [];
    const diwaliSparks: Particle[] = [];
    const nyCelebration: Particle[] = [];

    const spawnNewYearAmbient = (randomY = false): Particle => {
      const roll = Math.random();
      const isConfetti = roll < 0.45;
      const isBubble = !isConfetti && roll < 0.78;
      const confettiColors = ['#fbbf24', '#f43f5e', '#38bdf8', '#a855f7', '#10b981', '#fde047'];
      return {
        x: Math.random() * width,
        y: randomY
          ? Math.random() * height
          : isConfetti
            ? -18 - Math.random() * 50
            : height + 18 + Math.random() * 50,
        vx: (Math.random() - 0.5) * (isConfetti ? 0.85 : 0.3),
        vy: isConfetti
          ? 0.85 + Math.random() * 1.15
          : isBubble
            ? -(0.45 + Math.random() * 0.75)
            : -(0.18 + Math.random() * 0.28),
        size: isConfetti ? 5 + Math.random() * 4.5 : isBubble ? 3.5 + Math.random() * 5 : 4.5 + Math.random() * 4,
        alpha: isConfetti ? 0.88 : isBubble ? 0.72 : 0.82,
        color: isConfetti
          ? confettiColors[Math.floor(Math.random() * confettiColors.length)]
          : isBubble
            ? '#fbbf24'
            : Math.random() < 0.65
              ? '#fde047'
              : '#38bdf8',
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * (isConfetti ? 0.08 : 0.02),
        life: 0,
        maxLife: 380,
        shape: isConfetti ? 'rect' : isBubble ? 'circle' : 'sparkle4',
        phase: Math.random() * Math.PI * 2,
      };
    };

    const spawnDiwaliRocket = () => {
      const startX = width * (0.14 + Math.random() * 0.72);
      const targetY = height * (0.14 + Math.random() * 0.34);
      const fwColors = PALETTES.FIREWORKS;
      diwaliSparks.push({
        x: startX,
        y: height + 10,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -(6.5 + Math.random() * 2.5),
        size: 2.6,
        alpha: 0.95,
        color: fwColors[Math.floor(Math.random() * fwColors.length)],
        rotation: 0,
        vRot: 0,
        life: 0,
        maxLife: 120,
        shape: 'rocket',
        targetY,
        trail: [],
      });
    };

    const spawnDiwaliFireworkBurst = (cx: number, cy: number, primaryColor?: string) => {
      const fwColors = PALETTES.FIREWORKS;
      const burstColor = primaryColor || fwColors[Math.floor(Math.random() * fwColors.length)];
      const ringColor = fwColors[Math.floor(Math.random() * fwColors.length)];
      const sparks = intensity === 'HIGH' ? 32 : intensity === 'LOW' ? 16 : 24;
      for (let i = 0; i < sparks; i++) {
        const angle = (Math.PI * 2 * i) / sparks + (Math.random() - 0.5) * 0.14;
        const speed = 1.6 + Math.random() * 3.4;
        diwaliSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2 + Math.random() * 2.2,
          alpha: 0.98,
          color: i % 3 === 0 ? ringColor : burstColor,
          rotation: 0,
          vRot: 0,
          life: 0,
          maxLife: 52 + Math.random() * 34,
          shape: 'spark',
          trail: [],
        });
      }
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 * i) / 8;
        diwaliSparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * 1.1,
          vy: Math.sin(angle) * 1.1,
          size: 1.8,
          alpha: 1,
          color: '#ffffff',
          rotation: 0,
          vRot: 0,
          life: 0,
          maxLife: 32,
          shape: 'spark',
          trail: [],
        });
      }
    };

    const spawnAmbientParticle = (randomY = false): Particle => {
      const color = pickColor();
      if (animationType === 'DIYA_SPARKLES') {
        const isDiya = Math.random() < 0.32;
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : height + 18 + Math.random() * 50,
          vx: (Math.random() - 0.5) * (isDiya ? 0.28 : 0.55),
          vy: -(isDiya ? 0.35 + Math.random() * 0.55 : 0.7 + Math.random() * 1.25),
          size: isDiya ? 7 + Math.random() * 5 : 2 + Math.random() * 3.5,
          alpha: isDiya ? 0.85 : 0.4 + Math.random() * 0.5,
          color,
          rotation: 0,
          vRot: 0,
          life: 0,
          maxLife: isDiya ? 320 + Math.random() * 180 : 160 + Math.random() * 140,
          shape: isDiya ? 'diya' : 'circle',
          phase: Math.random() * Math.PI * 2,
        };
      }
      if (animationType === 'SNOWFALL') {
        const roll = Math.random();
        const isSanta = roll < 0.14;
        const isBalloon = !isSanta && roll < 0.30;
        const isTree = !isSanta && !isBalloon && roll < 0.44;
        const isGift = !isSanta && !isBalloon && !isTree && roll < 0.56;
        const isCane = !isSanta && !isBalloon && !isTree && !isGift && roll < 0.66;
        const isGoldStar = !isSanta && !isBalloon && !isTree && !isGift && !isCane && roll < 0.78;
        const giftColors = ['#dc2626', '#16a34a', '#e11d48', '#0284c7'];
        const xmasBalloonColors = ['#dc2626', '#16a34a', '#f59e0b'];
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : isBalloon ? height + 28 + Math.random() * 55 : -26 - Math.random() * 55,
          vx: (Math.random() - 0.5) * (isBalloon ? 0.35 : 0.42),
          vy: isBalloon
            ? -(0.55 + Math.random() * 0.62)
            : isSanta || isTree || isGift
              ? 0.52 + Math.random() * 0.55
              : 0.65 + Math.random() * 0.9,
          size: isSanta
            ? 9 + Math.random() * 3.5
            : isBalloon
              ? 8 + Math.random() * 3.5
              : isTree
                ? 9 + Math.random() * 3.5
                : isGift
                  ? 7.5 + Math.random() * 3
                  : isCane
                    ? 8 + Math.random() * 3
                    : isGoldStar
                      ? 5 + Math.random() * 3
                      : 4.5 + Math.random() * 3.5,
          alpha: isSanta || isBalloon || isTree || isGift || isCane ? 0.94 : isGoldStar ? 0.9 : 0.72 + Math.random() * 0.22,
          color: isBalloon
            ? xmasBalloonColors[Math.floor(Math.random() * xmasBalloonColors.length)]
            : isTree
              ? '#15803d'
              : isGift
                ? giftColors[Math.floor(Math.random() * giftColors.length)]
                : isCane || isSanta
                  ? '#dc2626'
                  : isGoldStar
                    ? '#f59e0b'
                    : color,
          rotation: isSanta || isTree ? (Math.random() - 0.5) * 0.16 : isBalloon ? 0 : isGift ? (Math.random() - 0.5) * 0.28 : Math.random() * Math.PI * 2,
          vRot: isBalloon ? 0 : isSanta || isTree ? (Math.random() - 0.5) * 0.005 : isGift ? (Math.random() - 0.5) * 0.014 : (Math.random() - 0.5) * 0.024,
          life: 0,
          maxLife: 440,
          shape: isSanta
            ? 'santa_face'
            : isBalloon
              ? 'xmas_balloon'
              : isTree
                ? 'xmas_tree'
                : isGift
                  ? 'gift_box'
                  : isCane
                    ? 'candy_cane'
                    : isGoldStar
                      ? 'star'
                      : 'snowflake',
          phase: Math.random() * Math.PI * 2,
        };
      }
      if (animationType === 'STARS_CRESCENT') {
        const roll = Math.random();
        const isLantern = roll < 0.2;
        const isCrescent = !isLantern && roll < 0.38;
        const isSparkle4 = !isLantern && !isCrescent && roll < 0.6;
        const lanternFrames = ['#d97706', '#059669', '#b45309', '#0f766e'];
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : height + 28 + Math.random() * 60,
          vx: (Math.random() - 0.5) * 0.22,
          vy: isLantern
            ? -(0.38 + Math.random() * 0.42)
            : isCrescent
              ? -(0.32 + Math.random() * 0.38)
              : -(0.25 + Math.random() * 0.45),
          size: isLantern
            ? 8.5 + Math.random() * 4
            : isCrescent
              ? 8.5 + Math.random() * 4
              : isSparkle4
                ? 4.5 + Math.random() * 3.5
                : 5 + Math.random() * 4.5,
          alpha: isLantern ? 0.94 : isCrescent ? 0.94 : 0.78 + Math.random() * 0.2,
          color: isLantern
            ? lanternFrames[Math.floor(Math.random() * lanternFrames.length)]
            : isCrescent
              ? '#f59e0b'
              : color,
          rotation: isLantern ? (Math.random() - 0.5) * 0.1 : isCrescent ? -0.35 + (Math.random() - 0.5) * 0.35 : Math.random() * Math.PI,
          vRot: isLantern ? 0 : isCrescent ? (Math.random() - 0.5) * 0.005 : (Math.random() - 0.5) * 0.018,
          life: 0,
          maxLife: 440 + Math.random() * 140,
          shape: isLantern ? 'lantern' : isCrescent ? 'crescent' : isSparkle4 ? 'sparkle4' : 'star',
          phase: Math.random() * Math.PI * 2,
        };
      }
      if (animationType === 'COLOR_SPLASH') {
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : -20,
          vx: (Math.random() - 0.5) * 1.1,
          vy: 0.4 + Math.random() * 1.1,
          size: 5 + Math.random() * 12,
          alpha: 0.22 + Math.random() * 0.35,
          color,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.03,
          life: 0,
          maxLife: 220 + Math.random() * 140,
          shape: 'circle',
          phase: Math.random() * Math.PI * 2,
        };
      }
      if (animationType === 'FLORAL_PETALS') {
        const roll = Math.random();
        const isKonnappoo = roll < 0.22;
        const isUmbrella = !isKonnappoo && roll < 0.38;
        const isPookalam = !isKonnappoo && !isUmbrella && roll < 0.56;
        const isFlower = !isKonnappoo && !isUmbrella && !isPookalam && roll < 0.80;
        const leafGreens = ['#15803d', '#16a34a', '#22c55e'];
        const umbrellaColors = ['#dc2626', '#7c3aed', '#ea580c', '#db2777'];
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : -32 - Math.random() * 60,
          vx: isKonnappoo || isUmbrella ? 0.2 + Math.random() * 0.42 : 0.3 + Math.random() * 0.65,
          vy: isKonnappoo || isUmbrella ? 0.45 + Math.random() * 0.55 : 0.55 + Math.random() * 0.78,
          size: isKonnappoo
            ? 9 + Math.random() * 4.5
            : isUmbrella
              ? 9 + Math.random() * 3.5
              : isPookalam
                ? 8 + Math.random() * 3.5
                : isFlower
                  ? 6.5 + Math.random() * 4
                  : 7 + Math.random() * 3.5,
          alpha: isKonnappoo || isUmbrella || isPookalam ? 0.94 : isFlower ? 0.92 : 0.88,
          color: isKonnappoo
            ? '#facc15'
            : isUmbrella
              ? umbrellaColors[Math.floor(Math.random() * umbrellaColors.length)]
              : isPookalam
                ? '#f97316'
                : isFlower
                  ? color
                  : leafGreens[Math.floor(Math.random() * leafGreens.length)],
          rotation: isKonnappoo || isUmbrella ? (Math.random() - 0.5) * 0.22 : Math.random() * Math.PI * 2,
          vRot: isKonnappoo || isUmbrella ? (Math.random() - 0.5) * 0.004 : isPookalam ? 0.014 : (Math.random() - 0.5) * 0.028,
          life: 0,
          maxLife: 400,
          shape: isKonnappoo
            ? 'konnappoo'
            : isUmbrella
              ? 'onam_umbrella'
              : isPookalam
                ? 'pookalam'
                : isFlower
                  ? 'flower'
                  : 'leaf',
          phase: Math.random() * Math.PI * 2,
        };
      }
      if (animationType === 'PONGAL_KITES') {
        // Authentic Tamil Nadu Thai Pongal: Kolam motifs, Samanthi marigold, Mallipoo jasmine, Maavilai mango leaves & Surya gold
        const roll = Math.random();
        const isKolam = roll < 0.24;
        const isMarigold = !isKolam && roll < 0.48;
        const isJasmine = !isKolam && !isMarigold && roll < 0.68;
        const isLeaf = !isKolam && !isMarigold && !isJasmine && roll < 0.84;
        const marigoldShades = ['#f97316', '#f59e0b', '#ea580c', '#eab308'];
        const leafGreens = ['#15803d', '#16a34a', '#22c55e'];
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : -28 - Math.random() * 60,
          vx: 0.22 + Math.random() * 0.48,
          vy: isKolam ? 0.42 + Math.random() * 0.48 : 0.55 + Math.random() * 0.72,
          size: isKolam
            ? 8.5 + Math.random() * 4
            : isMarigold
              ? 6 + Math.random() * 3.5
              : isJasmine
                ? 5 + Math.random() * 2.8
                : isLeaf
                  ? 7 + Math.random() * 3.5
                  : 2.5 + Math.random() * 2.8,
          alpha: isKolam ? 0.88 : isMarigold ? 0.92 : isJasmine ? 0.94 : isLeaf ? 0.88 : 0.72,
          color: isKolam
            ? '#f59e0b'
            : isMarigold
              ? marigoldShades[Math.floor(Math.random() * marigoldShades.length)]
              : isJasmine
                ? '#ffffff'
                : isLeaf
                  ? leafGreens[Math.floor(Math.random() * leafGreens.length)]
                  : '#fbbf24',
          rotation: Math.random() * Math.PI * 2,
          vRot: isKolam ? (Math.random() - 0.5) * 0.014 : (Math.random() - 0.5) * 0.03,
          life: 0,
          maxLife: 420,
          shape: isKolam ? 'kolam' : isMarigold ? 'flower' : isJasmine ? 'jasmine' : isLeaf ? 'leaf' : 'star',
          phase: Math.random() * Math.PI * 2,
        };
      }
      if (animationType === 'TRICOLOR_CONFETTI') {
        const roll = Math.random();
        const isIndianFlag = roll < 0.24;
        const isBalloon = !isIndianFlag && roll < 0.46;
        const isChakra = !isIndianFlag && !isBalloon && roll < 0.60;
        const isSparkle = !isIndianFlag && !isBalloon && !isChakra && roll < 0.72;
        const balloonColors = ['#FF9933', '#FFFFFF', '#138808'];
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : isBalloon ? height + 28 + Math.random() * 55 : -24 - Math.random() * 60,
          vx: (Math.random() - 0.5) * (isBalloon ? 0.35 : isIndianFlag ? 0.48 : 0.85),
          vy: isBalloon
            ? -(0.55 + Math.random() * 0.65)
            : isIndianFlag
              ? 0.6 + Math.random() * 0.85
              : isChakra
                ? 0.5 + Math.random() * 0.65
                : 0.85 + Math.random() * 1.25,
          size: isIndianFlag
            ? 9 + Math.random() * 4
            : isBalloon
              ? 8 + Math.random() * 4
              : isChakra
                ? 6.5 + Math.random() * 3.5
                : isSparkle
                  ? 4.5 + Math.random() * 3
                  : 5 + Math.random() * 4.5,
          alpha: isIndianFlag ? 0.94 : isBalloon ? 0.9 : isChakra ? 0.86 : 0.82,
          color: isBalloon
            ? balloonColors[Math.floor(Math.random() * balloonColors.length)]
            : isChakra
              ? '#000080'
              : isSparkle
                ? Math.random() < 0.5 ? '#FF9933' : '#000080'
                : color,
          rotation: isIndianFlag ? (Math.random() - 0.5) * 0.22 : isBalloon ? 0 : Math.random() * Math.PI * 2,
          vRot: isIndianFlag ? (Math.random() - 0.5) * 0.008 : isBalloon ? 0 : isChakra ? 0.022 : (Math.random() - 0.5) * 0.08,
          life: 0,
          maxLife: 400,
          shape: isIndianFlag
            ? 'indian_flag'
            : isBalloon
              ? 'tricolor_balloon'
              : isChakra
                ? 'ashoka_chakra'
                : isSparkle
                  ? 'sparkle4'
                  : 'rect',
          phase: Math.random() * Math.PI * 2,
        };
      }
      // Confetti (GOLDEN_CONFETTI)
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -20 - Math.random() * 60,
        vx: (Math.random() - 0.5) * 0.9,
        vy: 0.9 + Math.random() * 1.6,
        size: 4 + Math.random() * 5.5,
        alpha: 0.65 + Math.random() * 0.3,
        color,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.08,
        life: 0,
        maxLife: 340,
        shape: 'rect',
        phase: Math.random() * Math.PI * 2,
      };
    };

    const spawnFireworkRocket = () => {
      const startX = width * (0.14 + Math.random() * 0.72);
      const targetY = height * (0.14 + Math.random() * 0.34);
      particles.push({
        x: startX,
        y: height + 10,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -(6.5 + Math.random() * 2.5),
        size: 2.6,
        alpha: 0.95,
        color: pickColor(),
        rotation: 0,
        vRot: 0,
        life: 0,
        maxLife: 120,
        shape: 'rocket',
        targetY,
        trail: [],
      });
    };

    const spawnFireworkBurst = (cx: number, cy: number, primaryColor?: string) => {
      const burstColor = primaryColor || pickColor();
      const ringColor = pickColor();
      const sparks = intensity === 'HIGH' ? 32 : intensity === 'LOW' ? 16 : 24;
      for (let i = 0; i < sparks; i++) {
        const angle = (Math.PI * 2 * i) / sparks + (Math.random() - 0.5) * 0.14;
        const speed = 1.6 + Math.random() * 3.4;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2 + Math.random() * 2.2,
          alpha: 0.98,
          color: i % 3 === 0 ? ringColor : burstColor,
          rotation: 0,
          vRot: 0,
          life: 0,
          maxLife: 52 + Math.random() * 34,
          shape: 'spark',
          trail: [],
        });
      }
      // Inner glittering core
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 * i) / 8;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * 1.1,
          vy: Math.sin(angle) * 1.1,
          size: 1.8,
          alpha: 1,
          color: '#ffffff',
          rotation: 0,
          vRot: 0,
          life: 0,
          maxLife: 32,
          shape: 'spark',
          trail: [],
        });
      }
    };

    const holiParticles: Particle[] = [];
    const holiAmbient: Particle[] = [];
    const holiVibrantColors = ['#ec4899', '#06b6d4', '#f59e0b', '#8b5cf6', '#10b981', '#f43f5e', '#3b82f6', '#eab308'];
    let nextHoliBurstAt = performance.now() + 3000 + Math.random() * 2000;
    let holiNextIsPaintSplash = true;

    const spawnHoliAmbient = (randomY = false): Particle => {
      const col = holiVibrantColors[Math.floor(Math.random() * holiVibrantColors.length)];
      const roll = Math.random();
      const isBalloon = roll < 0.28;
      const isSparkle = !isBalloon && roll < 0.58;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : isBalloon ? height + 24 + Math.random() * 50 : -15 - Math.random() * 45,
        vx: (Math.random() - 0.5) * (isBalloon ? 0.4 : 0.75),
        vy: isBalloon ? -(0.55 + Math.random() * 0.65) : 0.45 + Math.random() * 0.75,
        size: isBalloon ? 7.5 + Math.random() * 4 : isSparkle ? 4.5 + Math.random() * 3.5 : 2.2 + Math.random() * 2.8,
        alpha: isBalloon ? 0.88 : 0.78 + Math.random() * 0.2,
        color: col,
        rotation: isBalloon ? (Math.random() - 0.5) * 0.2 : Math.random() * Math.PI * 2,
        vRot: isBalloon ? 0 : (Math.random() - 0.5) * 0.05,
        life: 0,
        maxLife: 380,
        shape: isBalloon ? 'ornament' : isSparkle ? 'sparkle4' : 'circle',
        phase: Math.random() * Math.PI * 2,
      };
    };

    const spawnHoliPaintSplash = (cx?: number, cy?: number) => {
      // Soft expanding radial watercolor gulal cloud + radiating droplets (previous splash style)
      const sx = cx ?? width * (0.16 + Math.random() * 0.68);
      const sy = cy ?? height * (0.16 + Math.random() * 0.58);
      const baseColor = holiVibrantColors[Math.floor(Math.random() * holiVibrantColors.length)];
      const secondaryColor = holiVibrantColors[Math.floor(Math.random() * holiVibrantColors.length)];

      holiParticles.push({
        x: sx,
        y: sy,
        vx: (Math.random() - 0.5) * 0.25,
        vy: 0.15 + Math.random() * 0.2,
        size: 14,
        maxSize: 52 + Math.random() * 44,
        alpha: 0.42,
        color: baseColor,
        rotation: 0,
        vRot: 0,
        life: 0,
        maxLife: 78 + Math.random() * 35,
        shape: 'gulal_cloud',
      });

      const dropCount = intensity === 'HIGH' ? 28 : intensity === 'LOW' ? 14 : 20;
      for (let i = 0; i < dropCount; i++) {
        const angle = (Math.PI * 2 * i) / dropCount + (Math.random() - 0.5) * 0.45;
        const speed = 1.4 + Math.random() * 4.4;
        const isFinePowder = Math.random() < 0.55;
        holiParticles.push({
          x: sx + (Math.random() - 0.5) * 8,
          y: sy + (Math.random() - 0.5) * 8,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.4,
          size: isFinePowder ? 1.8 + Math.random() * 2.8 : 4 + Math.random() * 5.2,
          alpha: isFinePowder ? 0.85 : 0.78,
          color: Math.random() < 0.75 ? baseColor : secondaryColor,
          rotation: angle,
          vRot: (Math.random() - 0.5) * 0.06,
          life: 0,
          maxLife: 54 + Math.random() * 40,
          shape: 'splatter',
        });
      }
    };

    const spawnHoliSplash = (cx?: number, cy?: number) => {
      // Airy slow-motion Holi Gulal powder throw burst (fine vibrant powder particles, no solid blobs)
      const sx = cx ?? width * (0.16 + Math.random() * 0.68);
      const sy = cy ?? height * (0.16 + Math.random() * 0.58);
      const c1 = holiVibrantColors[Math.floor(Math.random() * holiVibrantColors.length)];
      const c2 = holiVibrantColors[Math.floor(Math.random() * holiVibrantColors.length)];
      const c3 = holiVibrantColors[Math.floor(Math.random() * holiVibrantColors.length)];
      const powderCount = intensity === 'HIGH' ? 42 : intensity === 'LOW' ? 20 : 32;

      for (let i = 0; i < powderCount; i++) {
        const angle = (Math.PI * 2 * i) / powderCount + (Math.random() - 0.5) * 0.35;
        const speed = 1.2 + Math.random() * 4.2;
        const isSpark = i % 5 === 0;
        holiParticles.push({
          x: sx + (Math.random() - 0.5) * 6,
          y: sy + (Math.random() - 0.5) * 6,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.5,
          size: isSpark ? 3.5 + Math.random() * 2.5 : 1.6 + Math.random() * 3,
          alpha: 0.92,
          color: i % 3 === 0 ? c1 : i % 3 === 1 ? c2 : c3,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.08,
          life: 0,
          maxLife: 56 + Math.random() * 34,
          shape: isSpark ? 'sparkle4' : 'splatter',
          trail: [],
        });
      }
    };

    if (animationType === 'FIREWORKS') {
      spawnFireworkRocket();
      spawnFireworkBurst(width * 0.35, height * 0.25);
      const nyCount = Math.max(16, Math.round(count * 0.75));
      for (let i = 0; i < nyCount; i++) {
        nyCelebration.push(spawnNewYearAmbient(true));
      }
    } else if (animationType === 'COLOR_SPLASH') {
      spawnHoliSplash(width * 0.5, height * 0.34);
      const holiCount = Math.max(18, Math.round(count * 0.75));
      for (let i = 0; i < holiCount; i++) {
        holiAmbient.push(spawnHoliAmbient(true));
      }
    } else {
      for (let i = 0; i < count; i++) {
        particles.push(spawnAmbientParticle(true));
      }
      if (animationType === 'DIYA_SPARKLES') {
        spawnDiwaliRocket();
        spawnDiwaliFireworkBurst(width * 0.35, height * 0.25);
      }
    }

    let frameTick = 0;
    const burstInterval = intensity === 'HIGH' ? 42 : intensity === 'LOW' ? 95 : 65;

    const drawStar = (cx: number, cy: number, r: number) => {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const outerAngle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
        const innerAngle = outerAngle + Math.PI / 5;
        if (i === 0) ctx.moveTo(cx + Math.cos(outerAngle) * r, cy + Math.sin(outerAngle) * r);
        else ctx.lineTo(cx + Math.cos(outerAngle) * r, cy + Math.sin(outerAngle) * r);
        ctx.lineTo(cx + Math.cos(innerAngle) * (r * 0.45), cy + Math.sin(innerAngle) * (r * 0.45));
      }
      ctx.closePath();
      ctx.fill();
    };

    const render = () => {
      if (isPaused || !canvasVisibleRef.current) {
        animFrameId = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      frameTick++;

      if (animationType === 'FIREWORKS') {
        // Layered New Year celebration: 3D-flipping confetti ribbons, rising champagne bubbles & midnight sparkles
        for (let i = 0; i < nyCelebration.length; i++) {
          const p = nyCelebration[i];
          p.life++;
          p.rotation += p.vRot;
          const sway = Math.sin(frameTick * 0.03 + (p.phase || 0)) * (p.shape === 'rect' ? 0.55 : 0.3);
          p.x += p.vx + sway;
          p.y += p.vy;

          ctx.save();
          ctx.translate(p.x, p.y);

          if (p.shape === 'rect') {
            // 3D tumbling party confetti ribbon
            const flip = Math.cos(frameTick * 0.12 + (p.phase || 0));
            ctx.rotate(p.rotation);
            ctx.scale(1, Math.max(0.22, Math.abs(flip)));
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size * 0.65, -p.size * 0.32, p.size * 1.3, p.size * 0.64);
          } else if (p.shape === 'circle') {
            // Effervescent rising golden champagne bubble with specular highlight
            const r = p.size;
            ctx.globalAlpha = p.alpha * 0.78;
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 1.1;
            ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.beginPath();
            ctx.arc(-r * 0.32, -r * 0.32, Math.max(0.9, r * 0.24), 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Twinkling 4-point midnight celebration sparkle
            const twinkle = 0.5 + 0.5 * Math.sin(frameTick * 0.08 + (p.phase || 0));
            const r = p.size;
            ctx.rotate(p.rotation);
            ctx.globalAlpha = p.alpha * twinkle;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 8;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.quadraticCurveTo(r * 0.18, -r * 0.18, r, 0);
            ctx.quadraticCurveTo(r * 0.18, r * 0.18, 0, r);
            ctx.quadraticCurveTo(-r * 0.18, r * 0.18, -r, 0);
            ctx.quadraticCurveTo(-r * 0.18, -r * 0.18, 0, -r);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          const out =
            p.shape === 'rect'
              ? p.y > height + 25 || p.x < -30 || p.x > width + 30
              : p.y < -25 || p.x < -30 || p.x > width + 30;
          if (out) {
            nyCelebration[i] = spawnNewYearAmbient(false);
          }
        }

        if (frameTick % burstInterval === 0 && particles.length < 220) {
          spawnFireworkRocket();
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life++;

          if (p.shape === 'rocket') {
            if (p.trail) {
              p.trail.push({ x: p.x, y: p.y });
              if (p.trail.length > 8) p.trail.shift();
            }
            p.x += p.vx;
            p.y += p.vy;
            p.vy *= 0.99;

            // Draw glowing rocket tail
            if (p.trail && p.trail.length > 1) {
              ctx.save();
              ctx.strokeStyle = p.color;
              ctx.lineWidth = 2;
              ctx.lineCap = 'round';
              ctx.globalAlpha = 0.7;
              ctx.beginPath();
              ctx.moveTo(p.trail[0].x, p.trail[0].y);
              for (let t = 1; t < p.trail.length; t++) {
                ctx.lineTo(p.trail[t].x, p.trail[t].y);
              }
              ctx.stroke();
              ctx.restore();
            }

            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            if (p.y <= (p.targetY ?? height * 0.25) || p.life >= p.maxLife) {
              spawnFireworkBurst(p.x, p.y, p.color);
              particles.splice(i, 1);
            }
            continue;
          }

          if (p.trail) {
            p.trail.push({ x: p.x, y: p.y });
            if (p.trail.length > 5) p.trail.shift();
          }
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.04;
          p.vx *= 0.982;
          const progress = p.life / p.maxLife;
          const alpha = Math.max(0, 1 - progress);

          if (p.trail && p.trail.length > 1) {
            ctx.save();
            ctx.globalAlpha = alpha * 0.45;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(p.trail[0].x, p.trail[0].y);
            for (let t = 1; t < p.trail.length; t++) {
              ctx.lineTo(p.trail[t].x, p.trail[t].y);
            }
            ctx.stroke();
            ctx.restore();
          }

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - progress * 0.45), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
          }
        }
      } else if (animationType === 'COLOR_SPLASH') {
        // 1. Glossy colorful Holi water balloons, rainbow sparkles & fine gulal dust
        for (let i = 0; i < holiAmbient.length; i++) {
          const p = holiAmbient[i];
          p.life++;
          p.rotation += p.vRot;
          p.x += p.vx + Math.sin(frameTick * 0.03 + (p.phase || 0)) * 0.4;
          p.y += p.vy;

          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);

          if (p.shape === 'ornament') {
            // Glossy translucent Holi color water balloon with tiny knot & shine
            const r = p.size;
            const swing = Math.sin(frameTick * 0.06 + (p.phase || 0)) * 0.12;
            ctx.rotate(swing);
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 6;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, r * 0.84, r * 1.02, 0, 0, Math.PI * 2);
            ctx.fill();

            // Balloon knot at bottom
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.moveTo(0, r * 1.0);
            ctx.lineTo(-r * 0.22, r * 1.24);
            ctx.lineTo(r * 0.22, r * 1.24);
            ctx.closePath();
            ctx.fill();

            // Glossy white highlight arc
            ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
            ctx.beginPath();
            ctx.ellipse(-r * 0.28, -r * 0.34, r * 0.18, r * 0.3, -0.45, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'sparkle4') {
            const r = p.size;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 6;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.quadraticCurveTo(r * 0.2, -r * 0.2, r, 0);
            ctx.quadraticCurveTo(r * 0.2, r * 0.2, 0, r);
            ctx.quadraticCurveTo(-r * 0.2, r * 0.2, -r, 0);
            ctx.quadraticCurveTo(-r * 0.2, -r * 0.2, 0, -r);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          const out =
            p.shape === 'ornament'
              ? p.y < -35 || p.x < -35 || p.x > width + 35
              : p.y > height + 20 || p.x < -30 || p.x > width + 30;
          if (out) {
            holiAmbient[i] = spawnHoliAmbient(false);
          }
        }

        // 2. Alternate one by one: Airy Rainbow Gulal Powder Burst <-> Color Splash every 3–5 seconds
        const nowMs = performance.now();
        if (nowMs >= nextHoliBurstAt && holiParticles.length < 240) {
          if (holiNextIsPaintSplash) {
            spawnHoliPaintSplash();
          } else {
            spawnHoliSplash();
          }
          holiNextIsPaintSplash = !holiNextIsPaintSplash;
          nextHoliBurstAt = nowMs + 3000 + Math.random() * 2000;
        }

        for (let i = holiParticles.length - 1; i >= 0; i--) {
          const p = holiParticles[i];
          p.life++;
          const progress = p.life / p.maxLife;

          if (p.shape === 'gulal_cloud') {
            // Soft expanding radial watercolor gulal cloud
            p.x += p.vx;
            p.y += p.vy;
            const currentR = p.size + ((p.maxSize || 70) - p.size) * Math.min(1, progress * 1.4);
            const alpha =
              progress < 0.2
                ? (progress / 0.2) * p.alpha
                : Math.max(0, p.alpha * (1 - (progress - 0.2) / 0.8));

            ctx.save();
            ctx.globalAlpha = alpha;
            const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, currentR);
            grad.addColorStop(0, p.color);
            grad.addColorStop(0.55, p.color);
            grad.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, currentR, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.945;
            p.vy = p.vy * 0.945 + 0.04;
            p.rotation += p.vRot;
            const alpha = Math.max(0, p.alpha * (1 - progress));

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 6;
            if (p.shape === 'sparkle4') {
              const r = p.size * (1 - progress * 0.35);
              ctx.beginPath();
              ctx.moveTo(0, -r);
              ctx.quadraticCurveTo(r * 0.2, -r * 0.2, r, 0);
              ctx.quadraticCurveTo(r * 0.2, r * 0.2, 0, r);
              ctx.quadraticCurveTo(-r * 0.2, r * 0.2, -r, 0);
              ctx.quadraticCurveTo(-r * 0.2, -r * 0.2, 0, -r);
              ctx.closePath();
              ctx.fill();
            } else {
              ctx.beginPath();
              ctx.arc(0, 0, p.size * (1 - progress * 0.35), 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          if (p.life >= p.maxLife) {
            holiParticles.splice(i, 1);
          }
        }
      } else {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.life++;
          p.rotation += p.vRot;
          const sway = Math.sin(frameTick * 0.02 + (p.phase || 0)) * 0.45;
          p.x += p.vx + sway;
          p.y += p.vy;

          const twinkle =
            p.shape === 'star' || animationType === 'DIYA_SPARKLES'
              ? 0.55 + 0.45 * Math.sin(frameTick * 0.06 + (p.phase || 0))
              : 1;

          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * twinkle));
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;

          if (p.shape === 'diya') {
            // Warm glowing Diwali sky lantern / floating diya with flickering flame
            const flicker = 0.88 + 0.16 * Math.sin(frameTick * 0.16 + (p.phase || 0));
            const r = p.size;

            // Outer warm halo
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 18;
            const halo = ctx.createRadialGradient(0, -r * 0.2, 1, 0, -r * 0.2, r * 1.9);
            halo.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
            halo.addColorStop(0.5, 'rgba(249, 115, 22, 0.22)');
            halo.addColorStop(1, 'rgba(249, 115, 22, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(0, -r * 0.2, r * 1.9, 0, Math.PI * 2);
            ctx.fill();

            // Terracotta lamp bowl
            ctx.shadowBlur = 6;
            ctx.fillStyle = '#c2410c';
            ctx.beginPath();
            ctx.ellipse(0, r * 0.35, r * 0.85, r * 0.36, 0, 0, Math.PI);
            ctx.closePath();
            ctx.fill();

            // Golden teardrop flame
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.95 * flicker);
            ctx.quadraticCurveTo(r * 0.48, -r * 0.1, 0, r * 0.25);
            ctx.quadraticCurveTo(-r * 0.48, -r * 0.1, 0, -r * 0.95 * flicker);
            ctx.fill();

            // Bright flame core
            ctx.fillStyle = '#fef9c3';
            ctx.beginPath();
            ctx.ellipse(0, -r * 0.15, r * 0.16, r * 0.28 * flicker, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'indian_flag') {
            // Crisp miniature waving Indian National Flag with Ashoka Chakra
            const fw = p.size * 1.45;
            const fh = p.size * 0.96;
            const bandH = fh / 3;
            const wave = Math.sin(frameTick * 0.08 + (p.phase || 0)) * 1.4;

            ctx.shadowColor = 'rgba(0,0,0,0.18)';
            ctx.shadowBlur = 4;

            // Saffron top band
            ctx.fillStyle = '#FF9933';
            ctx.beginPath();
            ctx.moveTo(-fw / 2, -fh / 2);
            ctx.quadraticCurveTo(0, -fh / 2 + wave, fw / 2, -fh / 2 - wave * 0.5);
            ctx.lineTo(fw / 2, -fh / 2 + bandH - wave * 0.5);
            ctx.quadraticCurveTo(0, -fh / 2 + bandH + wave, -fw / 2, -fh / 2 + bandH);
            ctx.closePath();
            ctx.fill();

            // White middle band
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.moveTo(-fw / 2, -fh / 2 + bandH);
            ctx.quadraticCurveTo(0, -fh / 2 + bandH + wave, fw / 2, -fh / 2 + bandH - wave * 0.5);
            ctx.lineTo(fw / 2, -fh / 2 + bandH * 2 - wave * 0.5);
            ctx.quadraticCurveTo(0, -fh / 2 + bandH * 2 + wave, -fw / 2, -fh / 2 + bandH * 2);
            ctx.closePath();
            ctx.fill();

            // Green bottom band
            ctx.fillStyle = '#138808';
            ctx.beginPath();
            ctx.moveTo(-fw / 2, -fh / 2 + bandH * 2);
            ctx.quadraticCurveTo(0, -fh / 2 + bandH * 2 + wave, fw / 2, -fh / 2 + bandH * 2 - wave * 0.5);
            ctx.lineTo(fw / 2, fh / 2 - wave * 0.5);
            ctx.quadraticCurveTo(0, fh / 2 + wave, -fw / 2, fh / 2);
            ctx.closePath();
            ctx.fill();

            // Subtle border
            ctx.strokeStyle = 'rgba(0,0,0,0.12)';
            ctx.lineWidth = 0.6;
            ctx.strokeRect(-fw / 2, -fh / 2, fw, fh);

            // Ashoka Chakra in center
            const chakraR = bandH * 0.4;
            const chakraY = wave * 0.35;
            ctx.strokeStyle = '#000080';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.arc(0, chakraY, chakraR, 0, Math.PI * 2);
            ctx.stroke();
            for (let s = 0; s < 8; s++) {
              const a = (Math.PI * 2 * s) / 8;
              ctx.beginPath();
              ctx.moveTo(0, chakraY);
              ctx.lineTo(Math.cos(a) * chakraR, chakraY + Math.sin(a) * chakraR);
              ctx.stroke();
            }
          } else if (p.shape === 'tricolor_balloon') {
            // Glossy rising Saffron, White & India-Green celebration balloon with waving string
            const r = p.size;
            const swing = Math.sin(frameTick * 0.055 + (p.phase || 0)) * 0.12;
            ctx.rotate(swing);

            // Delicate waving string below balloon
            const strWave = Math.sin(frameTick * 0.1 + (p.phase || 0)) * r * 0.35;
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(0, r * 1.2);
            ctx.quadraticCurveTo(strWave, r * 1.95, -strWave * 0.5, r * 2.75);
            ctx.stroke();

            // Balloon body
            ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
            ctx.shadowBlur = 5;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, r * 0.82, r * 1.02, 0, 0, Math.PI * 2);
            ctx.fill();

            // Subtle outline so white balloons stay crisp on light theme
            ctx.shadowBlur = 0;
            if (p.color === '#FFFFFF') {
              ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }

            // Balloon knot
            ctx.fillStyle = p.color === '#FFFFFF' ? '#cbd5e1' : p.color;
            ctx.beginPath();
            ctx.moveTo(0, r * 1.0);
            ctx.lineTo(-r * 0.2, r * 1.22);
            ctx.lineTo(r * 0.2, r * 1.22);
            ctx.closePath();
            ctx.fill();

            // Specular highlight
            ctx.fillStyle = p.color === '#FFFFFF' ? 'rgba(148, 163, 184, 0.22)' : 'rgba(255, 255, 255, 0.55)';
            ctx.beginPath();
            ctx.ellipse(-r * 0.26, -r * 0.32, r * 0.16, r * 0.3, -0.42, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'ashoka_chakra') {
            // Crisp spinning Navy-Blue Ashoka Chakra emblem
            const r = p.size;
            ctx.strokeStyle = '#000080';
            ctx.lineWidth = Math.max(1.1, r * 0.15);
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();

            ctx.lineWidth = Math.max(0.7, r * 0.085);
            for (let s = 0; s < 12; s++) {
              const a = (Math.PI * 2 * s) / 12;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
              ctx.stroke();
            }

            ctx.fillStyle = '#000080';
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(1.2, r * 0.2), 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'rect') {
            // 3D tumbling confetti ribbon
            const flip = Math.cos(frameTick * 0.11 + (p.phase || 0));
            ctx.scale(1, Math.max(0.24, Math.abs(flip)));
            ctx.fillRect(-p.size * 0.6, -p.size * 0.3, p.size * 1.2, p.size * 0.6);
            if (p.color === '#ffffff' || p.color === '#FFFFFF') {
              ctx.strokeStyle = 'rgba(100, 116, 139, 0.3)';
              ctx.lineWidth = 0.6;
              ctx.strokeRect(-p.size * 0.6, -p.size * 0.3, p.size * 1.2, p.size * 0.6);
            }
          } else if (p.shape === 'onam_umbrella') {
            // Iconic Kerala Onam Muthukuda / Olakkuda (Mahabali royal ceremonial umbrella) with golden trim & tassels
            const r = p.size;
            const sway = Math.sin(frameTick * 0.055 + (p.phase || 0)) * 0.14;
            ctx.rotate(sway);

            // Wooden/golden umbrella handle
            ctx.strokeStyle = '#92400e';
            ctx.lineWidth = Math.max(1.2, r * 0.12);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.95);
            ctx.lineTo(0, r * 0.95);
            ctx.arc(-r * 0.18, r * 0.95, r * 0.18, 0, Math.PI, false);
            ctx.stroke();

            // Golden finial tip on top
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(0, -r * 0.96, r * 0.16, 0, Math.PI * 2);
            ctx.fill();

            // Ornate scalloped velvet canopy dome
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, -r * 0.02, r * 0.95, Math.PI, 0, false);
            ctx.closePath();
            ctx.fill();

            // Contrasting golden vertical panel ribs
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = Math.max(0.85, r * 0.09);
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.92);
            ctx.quadraticCurveTo(-r * 0.42, -r * 0.48, -r * 0.48, -r * 0.02);
            ctx.moveTo(0, -r * 0.92);
            ctx.quadraticCurveTo(r * 0.42, -r * 0.48, r * 0.48, -r * 0.02);
            ctx.stroke();

            // Golden kasavu lace border + hanging pearl/gold tassels along canopy rim
            ctx.fillStyle = '#facc15';
            ctx.fillRect(-r * 0.95, -r * 0.06, r * 1.9, r * 0.16);
            for (let t = -3; t <= 3; t++) {
              const tx = (t / 3.4) * r * 0.92;
              ctx.beginPath();
              ctx.arc(tx, r * 0.2, Math.max(1.0, r * 0.095), 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (p.shape === 'pookalam') {
            // Miniature Kerala Athapookalam (concentric floral rangoli mandala)
            const r = p.size;

            // Outer marigold orange petal ring (10 petals)
            ctx.fillStyle = '#f97316';
            for (let k = 0; k < 10; k++) {
              const a = (Math.PI * 2 * k) / 10;
              ctx.beginPath();
              ctx.arc(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.28, 0, Math.PI * 2);
              ctx.fill();
            }

            // Middle golden yellow ring
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
            ctx.fill();

            // Inner crimson/magenta floral ring (6 petals)
            ctx.fillStyle = '#e11d48';
            for (let k = 0; k < 6; k++) {
              const a = (Math.PI * 2 * k) / 6;
              ctx.beginPath();
              ctx.arc(Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34, r * 0.2, 0, Math.PI * 2);
              ctx.fill();
            }

            // White jasmine & green center dot
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#16a34a';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'konnappoo') {
            // Iconic Kerala Konnappoo (Golden Shower / Cassia fistula) hanging golden blossom cluster
            const r = p.size;
            const swing = Math.sin(frameTick * 0.05 + (p.phase || 0)) * 0.14;
            ctx.rotate(swing);

            // Slender curving green stem
            ctx.strokeStyle = '#15803d';
            ctx.lineWidth = Math.max(1.1, r * 0.11);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, -r * 1.35);
            ctx.quadraticCurveTo(r * 0.22, -r * 0.15, 0, r * 1.25);
            ctx.stroke();

            // Tiny green calyx leaf at top of stem
            ctx.fillStyle = '#16a34a';
            ctx.beginPath();
            ctx.ellipse(r * 0.28, -r * 1.15, r * 0.28, r * 0.12, -0.45, 0, Math.PI * 2);
            ctx.fill();

            // Cascading cluster of golden-yellow 5-petal Konnappoo blooms (fuller at top, tapering to buds)
            const blooms = [
              { x: -r * 0.36, y: -r * 0.72, br: r * 0.36, shade: '#fde047' },
              { x: r * 0.36, y: -r * 0.62, br: r * 0.35, shade: '#facc15' },
              { x: -r * 0.42, y: -r * 0.15, br: r * 0.34, shade: '#facc15' },
              { x: r * 0.38, y: -r * 0.05, br: r * 0.33, shade: '#fde047' },
              { x: 0, y: -r * 0.38, br: r * 0.38, shade: '#fef08a' },
              { x: -r * 0.26, y: r * 0.42, br: r * 0.29, shade: '#eab308' },
              { x: r * 0.26, y: r * 0.48, br: r * 0.28, shade: '#facc15' },
              { x: 0, y: r * 0.92, br: r * 0.23, shade: '#fde047' },
            ];

            ctx.shadowColor = 'rgba(234, 179, 8, 0.35)';
            ctx.shadowBlur = 5;

            for (const b of blooms) {
              ctx.fillStyle = b.shade;
              for (let k = 0; k < 5; k++) {
                const a = (Math.PI * 2 * k) / 5;
                ctx.beginPath();
                ctx.ellipse(
                  b.x + Math.cos(a) * b.br * 0.48,
                  b.y + Math.sin(a) * b.br * 0.48,
                  b.br * 0.44,
                  b.br * 0.32,
                  a,
                  0,
                  Math.PI * 2
                );
                ctx.fill();
              }
              // Delicate amber stamen dot
              ctx.fillStyle = '#d97706';
              ctx.beginPath();
              ctx.arc(b.x, b.y, b.br * 0.18, 0, Math.PI * 2);
              ctx.fill();
            }

            // Hanging bud tip
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#ca8a04';
            ctx.beginPath();
            ctx.arc(0, r * 1.28, r * 0.14, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'flower') {
            // 5-petal Pookalam blossom with golden center
            const r = p.size;
            const petalCount = 5;
            ctx.shadowColor = 'rgba(0,0,0,0.12)';
            ctx.shadowBlur = 4;
            ctx.fillStyle = p.color;
            for (let k = 0; k < petalCount; k++) {
              const a = (Math.PI * 2 * k) / petalCount;
              ctx.save();
              ctx.rotate(a);
              ctx.beginPath();
              ctx.ellipse(0, -r * 0.55, r * 0.38, r * 0.55, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            // Flower center stamen
            ctx.shadowBlur = 0;
            ctx.fillStyle = p.color === '#eab308' || p.color === '#facc15' ? '#ea580c' : '#fde047';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'leaf') {
            // Natural realistic green leaf with curved stem, two-tone blade shading, midrib & lateral veins
            const r = p.size;

            // Curved leaf stalk (petiole)
            ctx.strokeStyle = '#14532d';
            ctx.lineWidth = Math.max(0.9, r * 0.12);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-r * 1.32, r * 0.18);
            ctx.quadraticCurveTo(-r * 1.05, r * 0.06, -r * 0.82, 0);
            ctx.stroke();

            // Upper half of leaf blade (brighter sunlit green)
            const topGrad = ctx.createLinearGradient(-r * 0.85, -r * 0.6, r, 0);
            topGrad.addColorStop(0, '#16a34a');
            topGrad.addColorStop(0.55, '#22c55e');
            topGrad.addColorStop(1, '#4ade80');
            ctx.fillStyle = topGrad;
            ctx.beginPath();
            ctx.moveTo(-r * 0.85, 0);
            ctx.bezierCurveTo(-r * 0.45, -r * 0.78, r * 0.35, -r * 0.68, r * 1.05, 0);
            ctx.lineTo(-r * 0.85, 0);
            ctx.closePath();
            ctx.fill();

            // Lower half of leaf blade (deeper shaded green for 3D realism)
            const botGrad = ctx.createLinearGradient(-r * 0.85, r * 0.6, r, 0);
            botGrad.addColorStop(0, '#14532d');
            botGrad.addColorStop(0.55, '#15803d');
            botGrad.addColorStop(1, '#22c55e');
            ctx.fillStyle = botGrad;
            ctx.beginPath();
            ctx.moveTo(-r * 0.85, 0);
            ctx.bezierCurveTo(-r * 0.45, r * 0.78, r * 0.35, r * 0.68, r * 1.05, 0);
            ctx.lineTo(-r * 0.85, 0);
            ctx.closePath();
            ctx.fill();

            // Central midrib vein
            ctx.strokeStyle = 'rgba(220, 252, 231, 0.7)';
            ctx.lineWidth = Math.max(0.75, r * 0.085);
            ctx.beginPath();
            ctx.moveTo(-r * 0.82, 0);
            ctx.lineTo(r * 0.92, 0);
            ctx.stroke();

            // Delicate lateral veins branching from midrib
            ctx.strokeStyle = 'rgba(220, 252, 231, 0.42)';
            ctx.lineWidth = Math.max(0.5, r * 0.055);
            const veinStarts = [-0.42, -0.05, 0.32];
            for (const vx of veinStarts) {
              const span = (1 - Math.abs(vx) * 0.7) * r * 0.38;
              ctx.beginPath();
              ctx.moveTo(r * vx, 0);
              ctx.lineTo(r * vx + span * 0.75, -span);
              ctx.moveTo(r * vx, 0);
              ctx.lineTo(r * vx + span * 0.75, span);
              ctx.stroke();
            }
          } else if (p.shape === 'petal') {
            // Organic pointed floral petal
            const r = p.size;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.quadraticCurveTo(r * 0.7, -r * 0.2, 0, r * 0.85);
            ctx.quadraticCurveTo(-r * 0.7, -r * 0.2, 0, -r);
            ctx.closePath();
            ctx.fill();
          } else if (p.shape === 'kolam') {
            // Traditional Tamil Lotus / Pulli Kolam motif in turmeric gold & kumkum red
            const r = p.size;
            ctx.shadowColor = 'rgba(245, 158, 11, 0.25)';
            ctx.shadowBlur = 5;

            // 8-petal intricate kolam loops
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = Math.max(1.15, r * 0.13);
            for (let k = 0; k < 8; k++) {
              const a = (Math.PI * 2 * k) / 8;
              ctx.save();
              ctx.rotate(a);
              ctx.beginPath();
              ctx.moveTo(0, -r * 0.22);
              ctx.quadraticCurveTo(r * 0.38, -r * 0.62, 0, -r);
              ctx.quadraticCurveTo(-r * 0.38, -r * 0.62, 0, -r * 0.22);
              ctx.stroke();
              ctx.restore();
            }

            // Pulli (traditional kolam dots) around the outer ring
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#f59e0b';
            for (let k = 0; k < 8; k++) {
              const a = (Math.PI * 2 * k) / 8 + Math.PI / 8;
              ctx.beginPath();
              ctx.arc(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, Math.max(1, r * 0.11), 0, Math.PI * 2);
              ctx.fill();
            }

            // Festive turmeric yellow & kumkum red center bindu
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.15, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'jasmine') {
            // Pure white Mallipoo (Tamil jasmine) 6-petal star blossom with warm gold center
            const r = p.size;
            ctx.shadowColor = 'rgba(148, 163, 184, 0.45)';
            ctx.shadowBlur = 4;
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = 'rgba(203, 213, 225, 0.75)';
            ctx.lineWidth = 0.6;
            for (let k = 0; k < 6; k++) {
              const a = (Math.PI * 2 * k) / 6;
              ctx.save();
              ctx.rotate(a);
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.quadraticCurveTo(r * 0.34, -r * 0.52, 0, -r);
              ctx.quadraticCurveTo(-r * 0.34, -r * 0.52, 0, 0);
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'kite') {
            // Crisp, colorful 4-panel Indian Patang kite with graceful waving tail & bows
            const r = p.size;
            const accentMap: Record<string, string> = {
              '#f97316': '#fde047',
              '#ec4899': '#38bdf8',
              '#0ea5e9': '#facc15',
              '#ef4444': '#fde047',
              '#8b5cf6': '#f472b6',
              '#10b981': '#fde047',
            };
            const secondary = accentMap[p.color] || '#fde047';
            const tug = Math.sin(frameTick * 0.08 + (p.phase || 0)) * 0.11;
            ctx.rotate(tug);

            // Graceful S-curving tail ribbon
            const w1 = Math.sin(frameTick * 0.14 + (p.phase || 0)) * r * 0.42;
            const w2 = Math.cos(frameTick * 0.12 + (p.phase || 0)) * r * 0.36;
            ctx.strokeStyle = secondary;
            ctx.lineWidth = Math.max(1.2, r * 0.09);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, r * 1.15);
            ctx.bezierCurveTo(w1, r * 1.85, -w2, r * 2.55, w1 * 0.55, r * 3.25);
            ctx.stroke();

            // Cute tiny diamond bows along the tail
            const drawBow = (bx: number, by: number, col: string, bs: number) => {
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.moveTo(bx - bs, by - bs * 0.55);
              ctx.lineTo(bx + bs, by + bs * 0.55);
              ctx.lineTo(bx + bs, by - bs * 0.55);
              ctx.lineTo(bx - bs, by + bs * 0.55);
              ctx.closePath();
              ctx.fill();
            };
            drawBow(w1 * 0.45, r * 1.78, p.color, r * 0.24);
            drawBow(-w2 * 0.35, r * 2.48, secondary, r * 0.21);

            // 4-quadrant crisp diamond kite body
            ctx.shadowColor = 'rgba(0,0,0,0.16)';
            ctx.shadowBlur = 6;

            // Top-left & bottom-right quadrants (primary)
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(0, -r * 1.05);
            ctx.lineTo(-r * 0.88, -r * 0.08);
            ctx.lineTo(0, -r * 0.08);
            ctx.closePath();
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(0, -r * 0.08);
            ctx.lineTo(r * 0.88, -r * 0.08);
            ctx.lineTo(0, r * 1.05);
            ctx.closePath();
            ctx.fill();

            // Top-right & bottom-left quadrants (secondary contrast)
            ctx.shadowBlur = 0;
            ctx.fillStyle = secondary;
            ctx.beginPath();
            ctx.moveTo(0, -r * 1.05);
            ctx.lineTo(r * 0.88, -r * 0.08);
            ctx.lineTo(0, -r * 0.08);
            ctx.closePath();
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(0, -r * 0.08);
            ctx.lineTo(-r * 0.88, -r * 0.08);
            ctx.lineTo(0, r * 1.05);
            ctx.closePath();
            ctx.fill();

            // Crisp white outline & curved bamboo bow spar
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
            ctx.lineWidth = Math.max(0.85, r * 0.075);
            ctx.beginPath();
            ctx.moveTo(0, -r * 1.02);
            ctx.lineTo(0, r * 1.02);
            ctx.moveTo(-r * 0.85, -r * 0.08);
            ctx.quadraticCurveTo(0, -r * 0.42, r * 0.85, -r * 0.08);
            ctx.stroke();

            // Traditional triangular bottom tail fin
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(0, r * 1.02);
            ctx.lineTo(-r * 0.3, r * 1.38);
            ctx.lineTo(r * 0.3, r * 1.38);
            ctx.closePath();
            ctx.fill();
          } else if (p.shape === 'wheat_ear') {
            // Golden Pongal harvest paddy / wheat ear swaying in the breeze
            const r = p.size;
            const sway = Math.sin(frameTick * 0.06 + (p.phase || 0)) * 0.1;
            ctx.rotate(sway);

            // Slender golden stalk
            ctx.strokeStyle = '#ca8a04';
            ctx.lineWidth = Math.max(0.9, r * 0.1);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, r * 1.25);
            ctx.quadraticCurveTo(r * 0.15, 0, 0, -r * 1.15);
            ctx.stroke();

            // Paired golden rice/wheat grains tapering toward tip
            const rows = [
              { y: r * 0.55, gw: r * 0.24, gh: r * 0.42, shade: '#eab308' },
              { y: r * 0.12, gw: r * 0.23, gh: r * 0.4, shade: '#facc15' },
              { y: -r * 0.3, gw: r * 0.21, gh: r * 0.36, shade: '#fde047' },
              { y: -r * 0.68, gw: r * 0.17, gh: r * 0.3, shade: '#facc15' },
            ];
            for (const row of rows) {
              ctx.fillStyle = row.shade;
              // Left grain
              ctx.beginPath();
              ctx.ellipse(-r * 0.24, row.y, row.gw, row.gh, -0.45, 0, Math.PI * 2);
              ctx.fill();
              // Right grain
              ctx.beginPath();
              ctx.ellipse(r * 0.24, row.y - r * 0.06, row.gw, row.gh, 0.45, 0, Math.PI * 2);
              ctx.fill();
            }
            // Tip grain
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.ellipse(0, -r * 1.02, r * 0.15, r * 0.28, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'harvest_sun') {
            // Radiant golden Surya (Harvest Sun) emblem
            const r = p.size;
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 10;
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = Math.max(1.1, r * 0.18);
            ctx.lineCap = 'round';
            for (let ray = 0; ray < 8; ray++) {
              const a = (Math.PI * 2 * ray) / 8;
              ctx.beginPath();
              ctx.moveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
              ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
              ctx.stroke();
            }
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'crescent') {
            // Golden Eid Hilal (Crescent Moon) paired with a tiny twinkling star
            const r = p.size;
            ctx.shadowColor = 'rgba(245, 158, 11, 0.45)';
            ctx.shadowBlur = 8;

            const moonGrad = ctx.createLinearGradient(-r, -r, r, r);
            moonGrad.addColorStop(0, '#fde047');
            moonGrad.addColorStop(0.55, '#f59e0b');
            moonGrad.addColorStop(1, '#d97706');
            ctx.fillStyle = moonGrad;

            // Draw crisp crescent using two intersecting arcs
            ctx.beginPath();
            ctx.arc(0, 0, r, 0.35 * Math.PI, 1.65 * Math.PI, false);
            ctx.quadraticCurveTo(-r * 0.15, 0, Math.cos(0.35 * Math.PI) * r, Math.sin(0.35 * Math.PI) * r);
            ctx.closePath();
            ctx.fill();

            // Subtle crisp golden rim highlight
            ctx.shadowBlur = 0;
            ctx.strokeStyle = 'rgba(254, 249, 195, 0.75)';
            ctx.lineWidth = 0.7;
            ctx.stroke();

            // Tiny companion star nestled beside the crescent
            const starPulse = 0.75 + 0.25 * Math.sin(frameTick * 0.1 + (p.phase || 0));
            ctx.fillStyle = '#fbbf24';
            ctx.save();
            ctx.translate(r * 0.48, -r * 0.08);
            drawStar(0, 0, r * 0.28 * starPulse);
            ctx.restore();
          } else if (p.shape === 'lantern') {
            // Traditional glowing Fanoos (Eid / Ramadan lantern) swaying gently
            const r = p.size;
            const swing = Math.sin(frameTick * 0.055 + (p.phase || 0)) * 0.12;
            const flicker = 0.85 + 0.15 * Math.sin(frameTick * 0.14 + (p.phase || 0));
            ctx.rotate(swing);

            // Warm outer lantern glow
            const glow = ctx.createRadialGradient(0, r * 0.15, r * 0.1, 0, r * 0.15, r * 1.6);
            glow.addColorStop(0, `rgba(254, 240, 138, ${0.42 * flicker})`);
            glow.addColorStop(0.55, `rgba(245, 158, 11, ${0.16 * flicker})`);
            glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, r * 0.15, r * 1.6, 0, Math.PI * 2);
            ctx.fill();

            // Hanging golden loop & top finial
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = Math.max(0.9, r * 0.1);
            ctx.beginPath();
            ctx.moveTo(0, -r * 1.35);
            ctx.lineTo(0, -r * 0.92);
            ctx.stroke();

            // Domed lantern cap
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(-r * 0.52, -r * 0.42);
            ctx.quadraticCurveTo(0, -r * 1.05, r * 0.52, -r * 0.42);
            ctx.closePath();
            ctx.fill();

            // Glowing hexagonal glass body
            const glassGrad = ctx.createRadialGradient(0, r * 0.15, 0.5, 0, r * 0.15, r * 0.65);
            glassGrad.addColorStop(0, '#fef9c3');
            glassGrad.addColorStop(0.55, '#fbbf24');
            glassGrad.addColorStop(1, '#f59e0b');
            ctx.fillStyle = glassGrad;
            ctx.beginPath();
            ctx.moveTo(-r * 0.5, -r * 0.42);
            ctx.lineTo(r * 0.5, -r * 0.42);
            ctx.lineTo(r * 0.62, r * 0.15);
            ctx.lineTo(r * 0.42, r * 0.72);
            ctx.lineTo(-r * 0.42, r * 0.72);
            ctx.lineTo(-r * 0.62, r * 0.15);
            ctx.closePath();
            ctx.fill();

            // Ornate metallic frame ribs
            ctx.strokeStyle = p.color;
            ctx.lineWidth = Math.max(1, r * 0.12);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.42);
            ctx.lineTo(0, r * 0.72);
            ctx.stroke();

            // Base pedestal & golden tassel
            ctx.fillStyle = p.color;
            ctx.fillRect(-r * 0.46, r * 0.72, r * 0.92, r * 0.18);
            ctx.fillStyle = '#d97706';
            ctx.beginPath();
            ctx.moveTo(0, r * 0.9);
            ctx.lineTo(-r * 0.14, r * 1.28);
            ctx.lineTo(r * 0.14, r * 1.28);
            ctx.closePath();
            ctx.fill();
          } else if (p.shape === 'sparkle4') {
            // Crisp 4-point celestial diamond shimmer star
            const r = p.size;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 7;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.quadraticCurveTo(r * 0.18, -r * 0.18, r, 0);
            ctx.quadraticCurveTo(r * 0.18, r * 0.18, 0, r);
            ctx.quadraticCurveTo(-r * 0.18, r * 0.18, -r, 0);
            ctx.quadraticCurveTo(-r * 0.18, -r * 0.18, 0, -r);
            ctx.closePath();
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#fef9c3';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'star') {
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 8;
            drawStar(0, 0, p.size);
          } else if (p.shape === 'santa_face') {
            // Cheerful Santa Claus face/mask with red hat, white brim, pom-pom, rosy cheeks & fluffy beard
            const r = p.size;

            // Fluffy white beard
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.arc(0, r * 0.34, r * 0.68, 0, Math.PI, false);
            ctx.quadraticCurveTo(-r * 0.78, r * 0.45, -r * 0.52, r * 0.1);
            ctx.lineTo(r * 0.52, r * 0.1);
            ctx.quadraticCurveTo(r * 0.78, r * 0.45, r * 0.68, r * 0.34);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Warm rosy face
            ctx.fillStyle = '#fed7aa';
            ctx.beginPath();
            ctx.arc(0, r * 0.02, r * 0.54, 0, Math.PI * 2);
            ctx.fill();

            // Rosy cheeks
            ctx.fillStyle = 'rgba(244, 63, 94, 0.38)';
            ctx.beginPath();
            ctx.arc(-r * 0.28, r * 0.1, r * 0.13, 0, Math.PI * 2);
            ctx.arc(r * 0.28, r * 0.1, r * 0.13, 0, Math.PI * 2);
            ctx.fill();

            // Cute eyes
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.arc(-r * 0.18, -r * 0.04, Math.max(1, r * 0.08), 0, Math.PI * 2);
            ctx.arc(r * 0.18, -r * 0.04, Math.max(1, r * 0.08), 0, Math.PI * 2);
            ctx.fill();

            // Fluffy white mustache
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.ellipse(-r * 0.18, r * 0.22, r * 0.24, r * 0.12, -0.2, 0, Math.PI * 2);
            ctx.ellipse(r * 0.18, r * 0.22, r * 0.24, r * 0.12, 0.2, 0, Math.PI * 2);
            ctx.fill();

            // Cute red nose
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(0, r * 0.11, Math.max(1.2, r * 0.12), 0, Math.PI * 2);
            ctx.fill();

            // Iconic red pointed Santa hat
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.moveTo(-r * 0.58, -r * 0.26);
            ctx.quadraticCurveTo(0, -r * 1.25, r * 0.72, -r * 0.72);
            ctx.quadraticCurveTo(r * 0.4, -r * 0.55, r * 0.58, -r * 0.26);
            ctx.closePath();
            ctx.fill();

            // Fluffy white hat brim
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.roundRect(-r * 0.64, -r * 0.36, r * 1.28, r * 0.24, r * 0.12);
            ctx.fill();
            ctx.stroke();

            // White pom-pom at hat tip
            ctx.beginPath();
            ctx.arc(r * 0.74, -r * 0.68, r * 0.18, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else if (p.shape === 'xmas_balloon') {
            // Glossy rising festive Christmas balloon (red, emerald, gold) with waving string
            const r = p.size;
            const swing = Math.sin(frameTick * 0.055 + (p.phase || 0)) * 0.12;
            ctx.rotate(swing);

            const strWave = Math.sin(frameTick * 0.1 + (p.phase || 0)) * r * 0.35;
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(0, r * 1.2);
            ctx.quadraticCurveTo(strWave, r * 1.95, -strWave * 0.5, r * 2.75);
            ctx.stroke();

            ctx.shadowColor = 'rgba(0, 0, 0, 0.14)';
            ctx.shadowBlur = 5;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, r * 0.82, r * 1.02, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.moveTo(0, r * 1.0);
            ctx.lineTo(-r * 0.2, r * 1.22);
            ctx.lineTo(r * 0.2, r * 1.22);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.beginPath();
            ctx.ellipse(-r * 0.26, -r * 0.32, r * 0.16, r * 0.3, -0.42, 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'xmas_tree') {
            // Miniature decorated Christmas tree with golden star topper & festive ornaments
            const r = p.size;

            // Tree trunk
            ctx.fillStyle = '#78350f';
            ctx.fillRect(-r * 0.16, r * 0.65, r * 0.32, r * 0.38);

            // 3 layered evergreen tiers
            ctx.fillStyle = '#15803d';
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.25);
            ctx.lineTo(-r * 0.82, r * 0.72);
            ctx.lineTo(r * 0.82, r * 0.72);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#16a34a';
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.65);
            ctx.lineTo(-r * 0.66, r * 0.25);
            ctx.lineTo(r * 0.66, r * 0.25);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.moveTo(0, -r * 1.0);
            ctx.lineTo(-r * 0.46, -r * 0.2);
            ctx.lineTo(r * 0.46, -r * 0.2);
            ctx.closePath();
            ctx.fill();

            // Tiny red & gold ornament lights
            const dots = [
              { x: -r * 0.22, y: -r * 0.28, c: '#ef4444' },
              { x: r * 0.2, y: -r * 0.08, c: '#fde047' },
              { x: -r * 0.32, y: r * 0.32, c: '#fde047' },
              { x: r * 0.28, y: r * 0.44, c: '#ef4444' },
              { x: 0, y: r * 0.15, c: '#38bdf8' },
            ];
            for (const d of dots) {
              ctx.fillStyle = d.c;
              ctx.beginPath();
              ctx.arc(d.x, d.y, Math.max(1.1, r * 0.11), 0, Math.PI * 2);
              ctx.fill();
            }

            // Golden star topper
            ctx.fillStyle = '#fbbf24';
            drawStar(0, -r * 1.06, r * 0.24);
          } else if (p.shape === 'gift_box') {
            // Wrapped Christmas gift box with golden ribbon & bow
            const r = p.size;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.roundRect(-r * 0.72, -r * 0.58, r * 1.44, r * 1.24, r * 0.16);
            ctx.fill();

            // Golden cross ribbon
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(-r * 0.14, -r * 0.58, r * 0.28, r * 1.24);
            ctx.fillRect(-r * 0.72, -r * 0.1, r * 1.44, r * 0.26);

            // Cute golden bow loops on top
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = Math.max(1.2, r * 0.16);
            ctx.beginPath();
            ctx.ellipse(-r * 0.24, -r * 0.72, r * 0.24, r * 0.14, -0.35, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(r * 0.24, -r * 0.72, r * 0.24, r * 0.14, 0.35, 0, Math.PI * 2);
            ctx.stroke();
          } else if (p.shape === 'candy_cane') {
            // Classic hooked red & white Christmas candy cane
            const r = p.size;
            ctx.lineCap = 'round';
            // White base cane
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = Math.max(2.6, r * 0.34);
            ctx.beginPath();
            ctx.moveTo(0, r * 0.85);
            ctx.lineTo(0, -r * 0.35);
            ctx.arc(r * 0.32, -r * 0.35, r * 0.32, Math.PI, 0, false);
            ctx.stroke();

            // Crisp red stripes
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = Math.max(2.1, r * 0.28);
            ctx.setLineDash([r * 0.26, r * 0.26]);
            ctx.beginPath();
            ctx.moveTo(0, r * 0.85);
            ctx.lineTo(0, -r * 0.35);
            ctx.arc(r * 0.32, -r * 0.35, r * 0.32, Math.PI, 0, false);
            ctx.stroke();
            ctx.setLineDash([]);
          } else if (p.shape === 'snowflake') {
            // Razor-sharp delicate 6-pointed crystalline snowflake
            const r = p.size;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = Math.max(1.0, r * 0.14);
            ctx.lineCap = 'round';
            ctx.shadowBlur = 0;
            for (let arm = 0; arm < 6; arm++) {
              const a = (Math.PI * 2 * arm) / 6;
              const ex = Math.cos(a) * r;
              const ey = Math.sin(a) * r;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(ex, ey);
              ctx.stroke();

              // Tiny crystalline V-branches
              const bx = Math.cos(a) * (r * 0.58);
              const by = Math.sin(a) * (r * 0.58);
              const bLen = r * 0.3;
              ctx.beginPath();
              ctx.moveTo(bx, by);
              ctx.lineTo(bx + Math.cos(a + 0.55) * bLen, by + Math.sin(a + 0.55) * bLen);
              ctx.moveTo(bx, by);
              ctx.lineTo(bx + Math.cos(a - 0.55) * bLen, by + Math.sin(a - 0.55) * bLen);
              ctx.stroke();
            }
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(1, r * 0.18), 0, Math.PI * 2);
            ctx.fill();
          } else if (p.shape === 'ornament') {
            // Miniature festive Christmas bauble with gold cap & shine
            const r = p.size;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 6;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fill();

            // Gold cap
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(-r * 0.32, -r - r * 0.25, r * 0.64, r * 0.32);

            // Specular highlight dot
            ctx.fillStyle = 'rgba(255,255,255,0.65)';
            ctx.beginPath();
            ctx.arc(-r * 0.3, -r * 0.28, r * 0.24, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Respawn when out of viewport
          const outOfBounds =
            animationType === 'DIYA_SPARKLES' || animationType === 'STARS_CRESCENT'
              ? p.y < -25 || p.life > p.maxLife
              : p.shape === 'tricolor_balloon' || p.shape === 'xmas_balloon'
                ? p.y < -45 || p.x < -45 || p.x > width + 45
                : p.y > height + 30 || p.x < -45 || p.x > width + 45;

          if (outOfBounds) {
            particles[i] = spawnAmbientParticle(false);
          }
        }

        // Diwali rocket starburst fireworks (same engine as New Year) layered alongside floating diyas & sparkles
        if (animationType === 'DIYA_SPARKLES') {
          if (frameTick % burstInterval === 0 && diwaliSparks.length < 220) {
            spawnDiwaliRocket();
          }
          for (let i = diwaliSparks.length - 1; i >= 0; i--) {
            const p = diwaliSparks[i];
            p.life++;

            if (p.shape === 'rocket') {
              if (p.trail) {
                p.trail.push({ x: p.x, y: p.y });
                if (p.trail.length > 8) p.trail.shift();
              }
              p.x += p.vx;
              p.y += p.vy;
              p.vy *= 0.99;

              if (p.trail && p.trail.length > 1) {
                ctx.save();
                ctx.strokeStyle = p.color;
                ctx.lineWidth = 2;
                ctx.lineCap = 'round';
                ctx.globalAlpha = 0.7;
                ctx.beginPath();
                ctx.moveTo(p.trail[0].x, p.trail[0].y);
                for (let t = 1; t < p.trail.length; t++) {
                  ctx.lineTo(p.trail[t].x, p.trail[t].y);
                }
                ctx.stroke();
                ctx.restore();
              }

              ctx.save();
              ctx.fillStyle = '#ffffff';
              ctx.shadowColor = p.color;
              ctx.shadowBlur = 10;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();

              if (p.y <= (p.targetY ?? height * 0.25) || p.life >= p.maxLife) {
                spawnDiwaliFireworkBurst(p.x, p.y, p.color);
                diwaliSparks.splice(i, 1);
              }
              continue;
            }

            if (p.trail) {
              p.trail.push({ x: p.x, y: p.y });
              if (p.trail.length > 5) p.trail.shift();
            }
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.04;
            p.vx *= 0.982;
            const progress = p.life / p.maxLife;
            const alpha = Math.max(0, 1 - progress);

            if (p.trail && p.trail.length > 1) {
              ctx.save();
              ctx.globalAlpha = alpha * 0.45;
              ctx.strokeStyle = p.color;
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(p.trail[0].x, p.trail[0].y);
              for (let t = 1; t < p.trail.length; t++) {
                ctx.lineTo(p.trail[t].x, p.trail[t].y);
              }
              ctx.stroke();
              ctx.restore();
            }

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (1 - progress * 0.45), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            if (p.life >= p.maxLife) {
              diwaliSparks.splice(i, 1);
            }
          }
        }
      }

      animFrameId = requestAnimationFrame(render);
    };

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleVisibility = () => {
      isPaused = document.hidden;
    };

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibility);
    animFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [animationType, intensity, accentColor]);

  return (
    <>
      {animationType === 'FLORAL_PETALS' && (
        <OnamFestiveFrame displayDurationMs={displayMs} repeatIntervalMs={repeatMs} />
      )}
      {animationType === 'DIYA_SPARKLES' && (
        <DiwaliFestiveFrame displayDurationMs={displayMs} repeatIntervalMs={repeatMs} />
      )}
      {animationType === 'STARS_CRESCENT' && (
        <EidFestiveFrame displayDurationMs={displayMs} repeatIntervalMs={repeatMs} />
      )}
      {animationType === 'FIREWORKS' && (
        <NewYearFestiveFrame displayDurationMs={displayMs} repeatIntervalMs={repeatMs} />
      )}
      {animationType === 'SNOWFALL' && (
        <ChristmasFestiveFrame displayDurationMs={displayMs} repeatIntervalMs={repeatMs} />
      )}
      {animationType === 'TRICOLOR_CONFETTI' && (
        <TricolorFestiveFrame displayDurationMs={displayMs} repeatIntervalMs={repeatMs} />
      )}
      {animationType === 'PONGAL_KITES' && (
        <PongalFestiveFrame displayDurationMs={displayMs} repeatIntervalMs={repeatMs} />
      )}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`fixed inset-0 z-40 pointer-events-none w-full h-full transition-opacity duration-700 ${
          canvasVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </>
  );
}
