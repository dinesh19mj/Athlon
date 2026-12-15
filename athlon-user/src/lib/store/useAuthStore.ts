import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AuthService } from '../api/auth';

export type Subscription = 'PLAYER' | 'ORGANIZER' | 'ACADEMY' | 'COURT' | 'CLUB' | 'COACH';

type AuthState = {
  isAuthenticated: boolean;
  subscriptions: Subscription[];
  userEmail: string | null;
  userPhone: string | null;
  token: string | null;
  userId: string | null;
  userUuid: string | null;
  role: string | null;
  platformRoles: string[];
  login: (identifier: string, token: string, userId: string, userUuid: string, role?: string, platformRoles?: string[]) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  setUserEmail: (email: string | null) => void;
  setSubscriptions: (subs: Subscription[]) => void;
  isSuperAdmin: () => boolean;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      isAuthenticated: false,
      subscriptions: ['PLAYER'],
      userEmail: null,
      userPhone: null,
      token: null,
      userId: null,
      userUuid: null,
      role: null,
      platformRoles: [],

  login: async (identifier: string, token: string, userId: string, userUuid: string, role?: string, platformRoles?: string[]) => {
    try {
      if (typeof window !== 'undefined') {
        const { useWorkspaceStore } = require('./useWorkspaceStore');
        useWorkspaceStore.getState().clearWorkspace();
      }
    } catch {}

    const trimmedIdentifier = (identifier || '').trim();
    const isEmail = trimmedIdentifier.includes('@');
    const lowerIdentifier = trimmedIdentifier.toLowerCase();
    
    let subs: Subscription[] = ['PLAYER'];
    if (lowerIdentifier.includes('organizer')) subs.push('ORGANIZER');
    if (lowerIdentifier.includes('academy')) subs.push('ACADEMY');
    if (lowerIdentifier.includes('club')) subs.push('CLUB');
    if (lowerIdentifier.includes('coach') || lowerIdentifier.includes('trainer')) subs.push('COACH');
    if (lowerIdentifier.includes('court') || lowerIdentifier.includes('venue')) subs.push('COURT');
    
    // Determine effective role dynamically from backend
    const effectiveRole = role || 'USER';
    const effectivePlatformRoles = platformRoles && platformRoles.length > 0 
      ? platformRoles 
      : (effectiveRole === 'PLATFORM_SUPER_ADMIN' ? ['PLATFORM_SUPER_ADMIN'] : []);

    set({
      isAuthenticated: true,
      userEmail: isEmail ? trimmedIdentifier : null,
      userPhone: isEmail ? null : trimmedIdentifier,
      token: token,
      userId: userId,
      userUuid: userUuid,
      role: effectiveRole,
      platformRoles: effectivePlatformRoles,
      subscriptions: subs,
    });
  },
  
  register: async (data: any) => {
    try {
      if (typeof window !== 'undefined') {
        const { useWorkspaceStore } = require('./useWorkspaceStore');
        useWorkspaceStore.getState().clearWorkspace();
      }
    } catch {}

    try {
      await AuthService.register(data);
    } catch (error) {
      console.warn('API Register failed, proceeding with local simulation', error);
    }
    
    const email = data.email || null;
    const phone = data.phoneNumber || data.phone || null;
    const lowerEmail = (email || '').toLowerCase();
    
    let subs: Subscription[] = ['PLAYER'];
    if (lowerEmail.includes('organizer')) subs.push('ORGANIZER');
    if (lowerEmail.includes('academy')) subs.push('ACADEMY');
    if (lowerEmail.includes('club')) subs.push('CLUB');
    if (lowerEmail.includes('coach') || lowerEmail.includes('trainer')) subs.push('COACH');
    if (lowerEmail.includes('court') || lowerEmail.includes('venue')) subs.push('COURT');
    
    set({
      isAuthenticated: true,
      userEmail: email,
      userPhone: phone,
      subscriptions: subs,
    });
  },
  logout: () => {
    try {
      if (typeof window !== 'undefined') {
        const { useWorkspaceStore } = require('./useWorkspaceStore');
        useWorkspaceStore.getState().clearWorkspace();
      }
    } catch {
      // Ignore if circular dependency during initial hydration
    }
    set({
      isAuthenticated: false,
      subscriptions: ['PLAYER'],
      userEmail: null,
      userPhone: null,
      token: null,
      userId: null,
      userUuid: null,
      role: null,
      platformRoles: [],
    });
  },
  setUserEmail: (email) =>
    set({
      userEmail: email,
    }),
  setSubscriptions: (subs) =>
    set({
      subscriptions: subs,
    }),
  isSuperAdmin: () => {
    const state = get();
    if (state.role === 'PLATFORM_SUPER_ADMIN') {
      return true;
    }
    if (Array.isArray(state.platformRoles) && state.platformRoles.includes('PLATFORM_SUPER_ADMIN')) {
      return true;
    }
    if (state.token) {
      try {
        const payloadBase64 = state.token.split('.')[1];
        if (payloadBase64) {
          const payload = JSON.parse(atob(payloadBase64));
          if (payload.role === 'PLATFORM_SUPER_ADMIN') return true;
          if (Array.isArray(payload.platformRoles) && payload.platformRoles.includes('PLATFORM_SUPER_ADMIN')) return true;
        }
      } catch {}
    }
    return false;
  },
  }),
  {
    name: 'auth-storage', // name of item in the storage (must be unique)
  }
));
