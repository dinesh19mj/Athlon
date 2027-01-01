import { fetchClient } from './client';

export type HeroBannerCategory =
  | 'ADVERTISEMENT'
  | 'ANNOUNCEMENT'
  | 'PROMOTION'
  | 'IMPORTANT_NOTICE'
  | 'EVENT';

export type HeroBannerAudience = 'ALL' | 'PLAYERS' | 'ORGANIZATIONS';

export type HeroBannerEffectiveStatus = 'LIVE' | 'SCHEDULED' | 'EXPIRED' | 'PAUSED';

export interface HeroBannerDto {
  id: number;
  bannerUuid: string;
  title: string;
  subtitle?: string | null;
  category: HeroBannerCategory;
  badgeLabel?: string | null;
  imageUrl: string;
  ctaUrl?: string | null;
  openInNewTab: boolean;
  showOnMarketplace: boolean;
  showOnUserHome: boolean;
  targetAudience: HeroBannerAudience;
  displayOrder: number;
  displaySeconds: number;
  isActive: boolean;
  scheduleEnabled: boolean;
  startDate?: string | null;
  endDate?: string | null;
  impressionsCount: number;
  clicksCount: number;
  effectiveStatus: HeroBannerEffectiveStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaveHeroBannerPayload {
  title?: string;
  subtitle?: string;
  category: HeroBannerCategory;
  badgeLabel?: string;
  imageUrl: string;
  ctaUrl?: string;
  openInNewTab: boolean;
  showOnMarketplace: boolean;
  showOnUserHome: boolean;
  targetAudience: HeroBannerAudience;
  displayOrder?: number;
  displaySeconds: number;
  isActive: boolean;
  scheduleEnabled: boolean;
  startDate?: string | null;
  endDate?: string | null;
}

export const HERO_BANNER_CATEGORY_OPTIONS: {
  value: HeroBannerCategory;
  label: string;
  badgeDefault: string;
  accent: string;
}[] = [
  { value: 'ADVERTISEMENT', label: 'Advertisement', badgeDefault: 'Sponsored', accent: '#f59e0b' },
  { value: 'ANNOUNCEMENT', label: 'Announcement', badgeDefault: 'Announcement', accent: '#0ea5e9' },
  { value: 'PROMOTION', label: 'Promotion / Offer', badgeDefault: 'Offer', accent: '#10b981' },
  { value: 'IMPORTANT_NOTICE', label: 'Important Notice', badgeDefault: 'Important', accent: '#ef4444' },
  { value: 'EVENT', label: 'Event Highlight', badgeDefault: 'Featured Event', accent: '#8b5cf6' },
];

export interface HeroSettingsDto {
  showIntroVideo: boolean;
  introVideoSeconds: number;
  show3DSportsAnimation: boolean;
  sports3DSeconds: number;
  showAthlonCard: boolean;
  athlonCardSeconds: number;
}

export const HeroBannerService = {
  getSettings: () =>
    fetchClient<{ success: boolean; data: HeroSettingsDto; message?: string }>(
      '/api/identity/banners/settings',
      { cache: 'no-store' }
    ),

  getActive: (surface: 'MARKETPLACE' | 'USER_HOME') =>
    fetchClient<{ success: boolean; data: HeroBannerDto[]; message?: string }>(
      `/api/identity/banners/active?surface=${surface}`,
      { cache: 'no-store' }
    ),

  trackClick: (bannerUuid: string) =>
    fetchClient<{ success: boolean; data: null }>(
      `/api/identity/banners/${bannerUuid}/click`,
      { method: 'POST' }
    ).catch(() => null),

  trackImpression: (bannerUuid: string) =>
    fetchClient<{ success: boolean; data: null }>(
      `/api/identity/banners/${bannerUuid}/impression`,
      { method: 'POST' }
    ).catch(() => null),
};

export const AdminHeroBannerService = {
  getSettings: () =>
    fetchClient<{ success: boolean; data: HeroSettingsDto; message?: string }>(
      '/api/identity/admin/banners/settings'
    ),

  updateSettings: (payload: HeroSettingsDto) =>
    fetchClient<{ success: boolean; data: HeroSettingsDto; message?: string }>(
      '/api/identity/admin/banners/settings',
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    ),

  getAll: () =>
    fetchClient<{ success: boolean; data: HeroBannerDto[]; message?: string }>(
      '/api/identity/admin/banners'
    ),

  uploadImage: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return fetchClient<{ success: boolean; data: { url: string }; message?: string }>(
      '/api/identity/admin/banners/upload-image',
      {
        method: 'POST',
        body: formData,
      }
    );
  },

  create: (payload: SaveHeroBannerPayload) =>
    fetchClient<{ success: boolean; data: HeroBannerDto; message?: string }>(
      '/api/identity/admin/banners',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  update: (bannerUuid: string, payload: SaveHeroBannerPayload) =>
    fetchClient<{ success: boolean; data: HeroBannerDto; message?: string }>(
      `/api/identity/admin/banners/${bannerUuid}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    ),

  toggleActive: (bannerUuid: string) =>
    fetchClient<{ success: boolean; data: HeroBannerDto; message?: string }>(
      `/api/identity/admin/banners/${bannerUuid}/toggle`,
      {
        method: 'PATCH',
      }
    ),

  reorder: (orderedUuids: string[]) =>
    fetchClient<{ success: boolean; data: null; message?: string }>(
      '/api/identity/admin/banners/reorder',
      {
        method: 'PATCH',
        body: JSON.stringify(orderedUuids),
      }
    ),

  delete: (bannerUuid: string) =>
    fetchClient<{ success: boolean; data: null; message?: string }>(
      `/api/identity/admin/banners/${bannerUuid}`,
      {
        method: 'DELETE',
      }
    ),
};
