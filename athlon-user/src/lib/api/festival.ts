import { fetchClient } from './client';

export type FestivalAnimationType =
  | 'FIREWORKS'
  | 'DIYA_SPARKLES'
  | 'COLOR_SPLASH'
  | 'SNOWFALL'
  | 'TRICOLOR_CONFETTI'
  | 'FLORAL_PETALS'
  | 'PONGAL_KITES'
  | 'STARS_CRESCENT'
  | 'GOLDEN_CONFETTI';

export type FestivalIntensity = 'LOW' | 'MEDIUM' | 'HIGH';

export type FestivalEffectiveStatus =
  | 'LIVE_MANUAL'
  | 'LIVE_SCHEDULED'
  | 'SCHEDULED'
  | 'EXPIRED'
  | 'INACTIVE';

export interface FestivalAnimationDto {
  id: number;
  festivalUuid: string;
  code: string;
  name: string;
  greetingTitle: string;
  greetingSubtitle?: string | null;
  animationType: FestivalAnimationType;
  intensity: FestivalIntensity;
  accentColor?: string | null;
  showOnMarketplace: boolean;
  showOnUserHome: boolean;
  showGreetingBanner: boolean;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  heroBannerImageUrl?: string | null;
  frameDisplaySeconds?: number | null;
  frameRepeatMinutes?: number | null;
  animationDisplaySeconds?: number | null;
  animationRepeatMinutes?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  scheduleEnabled: boolean;
  isActive: boolean;
  isSystemPreset: boolean;
  effectiveStatus: FestivalEffectiveStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveFestivalAnimationPayload {
  code?: string;
  name: string;
  greetingTitle: string;
  greetingSubtitle?: string;
  animationType: FestivalAnimationType;
  intensity: FestivalIntensity;
  accentColor?: string;
  showOnMarketplace: boolean;
  showOnUserHome: boolean;
  showGreetingBanner: boolean;
  ctaLabel?: string;
  ctaUrl?: string;
  heroBannerImageUrl?: string | null;
  frameDisplaySeconds?: number | null;
  frameRepeatMinutes?: number | null;
  animationDisplaySeconds?: number | null;
  animationRepeatMinutes?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  scheduleEnabled?: boolean;
}

export interface ScheduleFestivalPayload {
  startDate: string | null;
  endDate: string | null;
  scheduleEnabled: boolean;
}

export const FESTIVAL_ANIMATION_OPTIONS: {
  value: FestivalAnimationType;
  label: string;
  emoji: string;
  desc: string;
}[] = [
  { value: 'FIREWORKS', label: 'Fireworks', emoji: '🎆', desc: 'Rising sparks bursting into festive fireworks' },
  { value: 'DIYA_SPARKLES', label: 'Diya Sparkles', emoji: '🪔', desc: 'Warm golden embers & glowing bokeh lights' },
  { value: 'COLOR_SPLASH', label: 'Color Splash (Holi)', emoji: '🎨', desc: 'Vibrant gulal color bursts & soft powder drift' },
  { value: 'SNOWFALL', label: 'Snowfall', emoji: '❄️', desc: 'Gentle layered snowflakes with soft sway' },
  { value: 'TRICOLOR_CONFETTI', label: 'Tricolor Confetti', emoji: '🇮🇳', desc: 'Saffron, white & green ribbons gently falling' },
  { value: 'FLORAL_PETALS', label: 'Onam Floral', emoji: '🌼', desc: 'Konnappoo clusters, Athapookalam rings, Muthukuda umbrellas & green leaves' },
  { value: 'PONGAL_KITES', label: 'Thai Pongal', emoji: '🌾', desc: 'Tamil Kolam motifs, marigold & jasmine blooms, mango leaves & Surya sparkles' },
  { value: 'STARS_CRESCENT', label: 'Stars & Lanterns', emoji: '🌙', desc: 'Twinkling golden stars & warm lantern glow' },
  { value: 'GOLDEN_CONFETTI', label: 'Golden Confetti', emoji: '🏆', desc: 'Celebratory gold & primary-accent confetti' },
];

export const FestivalService = {
  getActive: (surface: 'MARKETPLACE' | 'USER_HOME') =>
    fetchClient<{ success: boolean; data: FestivalAnimationDto | null; message?: string }>(
      `/api/identity/festivals/active?surface=${surface}`
    ),
};

export const AdminFestivalService = {
  getAll: () =>
    fetchClient<{ success: boolean; data: FestivalAnimationDto[]; message?: string }>(
      '/api/identity/admin/festivals'
    ),

  create: (payload: SaveFestivalAnimationPayload) =>
    fetchClient<{ success: boolean; data: FestivalAnimationDto; message?: string }>(
      '/api/identity/admin/festivals',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  update: (festivalUuid: string, payload: SaveFestivalAnimationPayload) =>
    fetchClient<{ success: boolean; data: FestivalAnimationDto; message?: string }>(
      `/api/identity/admin/festivals/${festivalUuid}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    ),

  schedule: (festivalUuid: string, payload: ScheduleFestivalPayload) =>
    fetchClient<{ success: boolean; data: FestivalAnimationDto; message?: string }>(
      `/api/identity/admin/festivals/${festivalUuid}/schedule`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  activate: (festivalUuid: string) =>
    fetchClient<{ success: boolean; data: FestivalAnimationDto; message?: string }>(
      `/api/identity/admin/festivals/${festivalUuid}/activate`,
      {
        method: 'POST',
      }
    ),

  deactivateAll: () =>
    fetchClient<{ success: boolean; data: null; message?: string }>(
      '/api/identity/admin/festivals/deactivate-all',
      {
        method: 'POST',
      }
    ),

  delete: (festivalUuid: string) =>
    fetchClient<{ success: boolean; data: null; message?: string }>(
      `/api/identity/admin/festivals/${festivalUuid}`,
      {
        method: 'DELETE',
      }
    ),

  uploadBanner: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return fetchClient<{ success: boolean; data: { url: string }; message?: string }>(
      '/api/identity/admin/festivals/upload-banner',
      {
        method: 'POST',
        body: formData,
      }
    );
  },
};
