import type { AthlonTheme, ThemeKey, ThemeMode } from './theme-types';
import { ATHLON_THEMES, ATHLON_LIGHT_THEMES, THEME_ORDER, getAthlonTheme } from './athlon-themes';
import {
  DEFAULT_THEME_KEY,
  DEFAULT_THEME_MODE,
  DEFAULT_MOBILE_THEME_MODE,
  THEME_STORAGE_KEY,
  THEME_MODE_STORAGE_KEY,
  THEME_MODE_MOBILE_STORAGE_KEY,
  THEME_MODE_DESKTOP_STORAGE_KEY,
} from './theme-constants';

type ThemeListener = (theme: AthlonTheme, mode: ThemeMode) => void;

class ThemeController {
  private static instance: ThemeController;
  private currentTheme: AthlonTheme;
  private currentMode: ThemeMode;
  private listeners: Set<ThemeListener> = new Set();
  private mediaQueryList: MediaQueryList | null = null;
  private mediaQueryListener: ((e: MediaQueryListEvent | MediaQueryList) => void) | null = null;

  private constructor() {
    // Always initialize with DEFAULT_THEME_MODE so SSR and initial client hydration match;
    // initializeTheme() (called in useEffect after hydration) applies viewport/saved mode.
    this.currentMode = DEFAULT_THEME_MODE;
    this.currentTheme = getAthlonTheme(DEFAULT_THEME_KEY, this.currentMode);
  }

  static getInstance(): ThemeController {
    if (!ThemeController.instance) {
      ThemeController.instance = new ThemeController();
    }
    return ThemeController.instance;
  }

  getCurrentTheme(): AthlonTheme {
    return this.currentTheme;
  }

  getMode(): ThemeMode {
    return this.currentMode;
  }

  getAvailableThemes(mode: ThemeMode = this.currentMode): AthlonTheme[] {
    return THEME_ORDER.map((k) => getAthlonTheme(k, mode));
  }

  setTheme(key: ThemeKey, mode: ThemeMode = this.currentMode): void {
    this.currentMode = mode;
    const theme = getAthlonTheme(key, mode);
    if (!theme) return;
    this.currentTheme = theme;
    this.applyThemeCSSVariables(theme, mode);
    if (typeof window !== 'undefined') {
      const isMobile = window.innerWidth < 768;
      localStorage.setItem(THEME_STORAGE_KEY, key);
      if (isMobile) {
        localStorage.setItem(THEME_MODE_MOBILE_STORAGE_KEY, mode);
      } else {
        localStorage.setItem(THEME_MODE_STORAGE_KEY, mode);
        localStorage.setItem(THEME_MODE_DESKTOP_STORAGE_KEY, mode);
      }
    }
    this.listeners.forEach((fn) => fn(theme, mode));
  }

  setMode(mode: ThemeMode): void {
    this.setTheme(this.currentTheme.key, mode);
  }

  applyThemeCSSVariables(theme: AthlonTheme, mode: ThemeMode = this.currentMode): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const c = theme.colors;
    const s = theme.semantic;

    // Sync browser & mobile status/gesture bar colors with active theme
    // Mutate in-place (never remove React-managed <meta> nodes) to avoid React hydration removeChild errors
    const existingMetas = document.querySelectorAll('meta[name="theme-color"]');
    if (existingMetas.length > 0) {
      existingMetas.forEach((el) => {
        el.removeAttribute('media');
        el.setAttribute('content', c.background);
      });
    } else {
      const m = document.createElement('meta');
      m.name = 'theme-color';
      m.content = c.background;
      document.head.appendChild(m);
    }

    const appleStatus = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (appleStatus) {
      appleStatus.setAttribute('content', mode === 'dark' ? 'black-translucent' : 'default');
    }
    const msNav = document.querySelector('meta[name="msapplication-navbutton-color"]');
    if (msNav) {
      msNav.setAttribute('content', c.background);
    }

    root.style.backgroundColor = c.background;
    root.style.colorScheme = mode;

    // Backgrounds & Surfaces
    root.style.setProperty('--athlon-background', c.background);
    root.style.setProperty('--athlon-background-secondary', c.backgroundSecondary);
    root.style.setProperty('--athlon-surface', c.surface);
    root.style.setProperty('--athlon-surface-hover', c.surfaceHover);
    root.style.setProperty('--athlon-surface-active', c.surfaceActive);
    root.style.setProperty('--athlon-card', c.card);
    root.style.setProperty('--athlon-card-hover', c.cardHover);
    root.style.setProperty('--athlon-card-elevated', c.cardElevated);

    // Borders
    root.style.setProperty('--athlon-border', c.border);
    root.style.setProperty('--athlon-border-strong', c.borderStrong);
    root.style.setProperty('--athlon-border-subtle', c.borderSubtle);

    // Primary
    root.style.setProperty('--athlon-primary', c.primary);
    root.style.setProperty('--athlon-primary-hover', c.primaryHover);
    root.style.setProperty('--athlon-primary-active', c.primaryActive);
    root.style.setProperty('--athlon-primary-light', c.primaryLight);
    root.style.setProperty('--athlon-primary-dark', c.primaryDark);
    root.style.setProperty('--athlon-primary-soft', c.primarySoft);
    root.style.setProperty('--athlon-primary-muted', c.primaryMuted);
    root.style.setProperty('--athlon-primary-glow', c.primaryGlow);
    root.style.setProperty('--athlon-primary-foreground', c.primaryForeground);

    // Typography
    root.style.setProperty('--athlon-text', c.text);
    root.style.setProperty('--athlon-text-secondary', c.textSecondary);
    root.style.setProperty('--athlon-text-muted', c.textMuted);
    root.style.setProperty('--athlon-text-disabled', c.textDisabled);

    // Icons
    root.style.setProperty('--athlon-icon', c.icon);
    root.style.setProperty('--athlon-icon-muted', c.iconMuted);
    root.style.setProperty('--athlon-icon-active', c.iconActive);

    // Inputs
    root.style.setProperty('--athlon-input', c.inputBackground);
    root.style.setProperty('--athlon-input-border', c.inputBorder);
    root.style.setProperty('--athlon-input-focus', c.inputFocus);

    // Navigation & Layout
    root.style.setProperty('--athlon-navigation', c.navigationBackground);
    root.style.setProperty('--athlon-navigation-active', c.navigationActive);
    root.style.setProperty('--athlon-navigation-hover', c.navigationHover);
    root.style.setProperty('--athlon-header', c.headerBackground);
    root.style.setProperty('--athlon-sidebar', c.sidebarBackground);
    root.style.setProperty('--athlon-panel', c.panelBackground);

    // Gradients
    root.style.setProperty('--athlon-gradient-start', c.gradientStart);
    root.style.setProperty('--athlon-gradient-middle', c.gradientMiddle);
    root.style.setProperty('--athlon-gradient-end', c.gradientEnd);

    // Visual Effects
    root.style.setProperty('--athlon-shadow', c.shadow);
    root.style.setProperty('--athlon-glow', c.glow);

    // Charts
    root.style.setProperty('--athlon-chart-primary', c.chartPrimary);
    root.style.setProperty('--athlon-chart-secondary', c.chartSecondary);
    root.style.setProperty('--athlon-chart-tertiary', c.chartTertiary);

    // Semantic
    root.style.setProperty('--athlon-success', s.success);
    root.style.setProperty('--athlon-info', s.info);
    root.style.setProperty('--athlon-warning', s.warning);
    root.style.setProperty('--athlon-error', s.error);
    root.style.setProperty('--athlon-live', s.live);

    // Sport Card Skeleton Blueprint tokens
    if (mode === 'light') {
      root.style.setProperty('--sport-skel-stroke', c.primary);
      root.style.setProperty('--sport-skel-fill', c.primarySoft);
      root.style.setProperty('--sport-skel-fill-solid', c.primary);
      root.style.setProperty('--sport-skel-dot', c.primary);
      root.style.setProperty('--sport-skel-dot-opacity', '0.14');
      root.style.setProperty('--sport-skel-turf', c.primary);
      root.style.setProperty('--sport-skel-turf-opacity', '0.035');
      root.style.setProperty('--sport-skel-beam', c.primary);
      root.style.setProperty('--sport-skel-beam-opacity', '0.25');
      root.style.setProperty('--sport-skel-rail', c.primary);
      root.style.setProperty('--sport-skel-rail-opacity', '0.75');
      root.style.setProperty('--sport-skel-text', c.primary);
      root.style.setProperty('--sport-skel-halo-1', `radial-gradient(circle, ${c.primary} 0%, rgba(52, 211, 153, 0.3) 40%, transparent 75%)`);
      root.style.setProperty('--sport-skel-halo-opacity-1', '0.35');
      root.style.setProperty('--sport-skel-halo-2', `radial-gradient(circle, ${c.primaryLight} 0%, rgba(34, 197, 94, 0.2) 50%, transparent 80%)`);
      root.style.setProperty('--sport-skel-halo-opacity-2', '0.18');
      root.style.setProperty('--sport-skel-spark', c.primary);
      root.style.setProperty('--sport-skel-spark-opacity', '0.6');
      root.classList.add('light');
      root.classList.remove('dark');
    } else {
      // In dark mode: use card's slate-grey palette to preserve text contrast
      root.style.setProperty('--sport-skel-stroke', '#475569');
      root.style.setProperty('--sport-skel-fill', 'rgba(255, 255, 255, 0.03)');
      root.style.setProperty('--sport-skel-fill-solid', '#334155');
      root.style.setProperty('--sport-skel-dot', '#334155');
      root.style.setProperty('--sport-skel-dot-opacity', '0.22');
      root.style.setProperty('--sport-skel-turf', '#1E293B');
      root.style.setProperty('--sport-skel-turf-opacity', '0.05');
      root.style.setProperty('--sport-skel-beam', '#334155');
      root.style.setProperty('--sport-skel-beam-opacity', '0.14');
      root.style.setProperty('--sport-skel-rail', '#334155');
      root.style.setProperty('--sport-skel-rail-opacity', '0.35');
      root.style.setProperty('--sport-skel-text', '#64748B');
      root.style.setProperty('--sport-skel-halo-1', 'radial-gradient(circle, rgba(255, 255, 255, 0.04) 0%, transparent 70%)');
      root.style.setProperty('--sport-skel-halo-opacity-1', '0.08');
      root.style.setProperty('--sport-skel-halo-2', 'radial-gradient(circle, rgba(255, 255, 255, 0.02) 0%, transparent 70%)');
      root.style.setProperty('--sport-skel-halo-opacity-2', '0.04');
      root.style.setProperty('--sport-skel-spark', '#475569');
      root.style.setProperty('--sport-skel-spark-opacity', '0.2');
      root.classList.add('dark');
      root.classList.remove('light');
    }
  }

  initializeTheme(): void {
    if (typeof window === 'undefined') return;
    const isMobile = window.innerWidth < 768;
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeKey | null;

    let mode: ThemeMode;
    if (isMobile) {
      const savedMobileMode = localStorage.getItem(THEME_MODE_MOBILE_STORAGE_KEY) as ThemeMode | null;
      if (savedMobileMode === 'light' || savedMobileMode === 'dark') {
        mode = savedMobileMode;
      } else {
        // Mobile view default: light mode with algae green
        mode = DEFAULT_MOBILE_THEME_MODE;
      }
    } else {
      const savedDesktopMode = (localStorage.getItem(THEME_MODE_DESKTOP_STORAGE_KEY) || localStorage.getItem(THEME_MODE_STORAGE_KEY)) as ThemeMode | null;
      if (savedDesktopMode === 'light' || savedDesktopMode === 'dark') {
        mode = savedDesktopMode;
      } else {
        // Desktop view default: dark mode with algae green
        mode = DEFAULT_THEME_MODE;
      }
    }

    const key = saved && ATHLON_THEMES[saved] ? saved : DEFAULT_THEME_KEY;
    this.currentMode = mode;
    this.currentTheme = getAthlonTheme(key, mode);
    this.applyThemeCSSVariables(this.currentTheme, mode);
    this.setupResizeListener();
  }

  private setupResizeListener(): void {
    if (typeof window === 'undefined' || this.mediaQueryList) return;
    try {
      this.mediaQueryList = window.matchMedia('(max-width: 767px)');
      this.mediaQueryListener = (e: MediaQueryListEvent | MediaQueryList) => {
        const isMobile = 'matches' in e ? e.matches : window.innerWidth < 768;
        let targetMode: ThemeMode;
        if (isMobile) {
          const savedMobile = localStorage.getItem(THEME_MODE_MOBILE_STORAGE_KEY) as ThemeMode | null;
          targetMode = (savedMobile === 'light' || savedMobile === 'dark') ? savedMobile : DEFAULT_MOBILE_THEME_MODE;
        } else {
          const savedDesktop = (localStorage.getItem(THEME_MODE_DESKTOP_STORAGE_KEY) || localStorage.getItem(THEME_MODE_STORAGE_KEY)) as ThemeMode | null;
          targetMode = (savedDesktop === 'light' || savedDesktop === 'dark') ? savedDesktop : DEFAULT_THEME_MODE;
        }

        if (targetMode !== this.currentMode) {
          this.currentMode = targetMode;
          this.currentTheme = getAthlonTheme(this.currentTheme.key, targetMode);
          this.applyThemeCSSVariables(this.currentTheme, targetMode);
          this.listeners.forEach((fn) => fn(this.currentTheme, targetMode));
        }
      };

      if (this.mediaQueryList.addEventListener) {
        this.mediaQueryList.addEventListener('change', this.mediaQueryListener);
      } else {
        (this.mediaQueryList as unknown as { addListener: (cb: (e: MediaQueryListEvent | MediaQueryList) => void) => void }).addListener(this.mediaQueryListener);
      }
    } catch {
      // ignore
    }
  }

  subscribe(fn: ThemeListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
}

export const themeController = ThemeController.getInstance();
