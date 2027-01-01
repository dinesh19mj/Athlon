'use client';

import React, { useEffect, useState } from 'react';
import { FestivalAnimationDto, FestivalService } from '@/lib/api/festival';
import { FestivalAnimationLayer } from './FestivalAnimationLayer';

interface FestivalExperienceProps {
  surface: 'MARKETPLACE' | 'USER_HOME';
  bannerContainerClassName?: string;
  onFestivalLoaded?: (festival: FestivalAnimationDto | null) => void;
}

export function FestivalExperience({
  surface,
  onFestivalLoaded,
}: FestivalExperienceProps) {
  const [festival, setFestival] = useState<FestivalAnimationDto | null>(null);

  useEffect(() => {
    let active = true;
    async function loadActiveFestival() {
      try {
        const res = await FestivalService.getActive(surface);
        const data = res?.success && res.data ? res.data : null;
        if (active) {
          setFestival(data);
          onFestivalLoaded?.(data);
        }
      } catch {
        // Silently ignore so home pages never break if festival endpoint is unavailable
        if (active) {
          onFestivalLoaded?.(null);
        }
      }
    }
    loadActiveFestival();
    return () => {
      active = false;
    };
  }, [surface]);

  if (!festival) return null;

  return (
    <FestivalAnimationLayer
      animationType={festival.animationType}
      intensity={festival.intensity}
      accentColor={festival.accentColor}
      frameDisplaySeconds={festival.frameDisplaySeconds}
      frameRepeatMinutes={festival.frameRepeatMinutes}
      animationDisplaySeconds={festival.animationDisplaySeconds}
      animationRepeatMinutes={festival.animationRepeatMinutes}
    />
  );
}
