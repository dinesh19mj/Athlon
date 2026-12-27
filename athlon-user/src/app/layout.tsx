import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import StoreProvider from "@/components/providers/StoreProvider";
import { AntdProvider } from "@/components/providers/AntdProvider";
import { AthlonThemeProvider } from "@/providers/athlon-theme-provider";
import {
  ATHLON_THEMES,
  ATHLON_LIGHT_THEMES,
  DEFAULT_THEME_KEY,
  THEME_STORAGE_KEY,
  DEFAULT_THEME_MODE,
  DEFAULT_MOBILE_THEME_MODE,
  THEME_MODE_STORAGE_KEY,
  THEME_MODE_MOBILE_STORAGE_KEY,
  THEME_MODE_DESKTOP_STORAGE_KEY,
  SEMANTIC_COLORS,
} from "@/config/theme";
import { PWAInstallPrompt } from "@/components/pwa/PWAInstallPrompt";
import { MobileSplashScreen } from "@/components/pwa/MobileSplashScreen";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: "Athlon Tournament Portal",
  description: "The tournament experience, elevated.",
  applicationName: "Athlon",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Athlon",
    startupImage: ["/icons/first-page.png"],
  },
  other: {
    'mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'default',
    'msapplication-navbutton-color': '#F5F7F5',
    'msapplication-TileColor': '#F5F7F5',
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icons/web-favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/web-favicon-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: '#F5F7F5',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

// Inline script: apply full theme token matrix before hydration to prevent flash
const themeInitScript = `
(function() {
  try {
    var isMobile = window.innerWidth < 768;
    var storageKey = '${THEME_STORAGE_KEY}';
    var defaultKey = '${DEFAULT_THEME_KEY}';
    var mobileModeKey = '${THEME_MODE_MOBILE_STORAGE_KEY}';
    var desktopModeKey = '${THEME_MODE_STORAGE_KEY}';
    var desktopAltModeKey = '${THEME_MODE_DESKTOP_STORAGE_KEY}';
    var defaultMode = isMobile ? '${DEFAULT_MOBILE_THEME_MODE}' : '${DEFAULT_THEME_MODE}';
    var darkThemes = ${JSON.stringify(ATHLON_THEMES)};
    var lightThemes = ${JSON.stringify(ATHLON_LIGHT_THEMES)};
    var semantic = ${JSON.stringify(SEMANTIC_COLORS)};

    var savedKey = localStorage.getItem(storageKey);
    var savedMode = null;
    if (isMobile) {
      savedMode = localStorage.getItem(mobileModeKey);
    } else {
      savedMode = localStorage.getItem(desktopAltModeKey) || localStorage.getItem(desktopModeKey);
    }
    var mode = (savedMode === 'light' || savedMode === 'dark') ? savedMode : defaultMode;
    var activeDict = mode === 'light' ? lightThemes : darkThemes;
    var t = (savedKey && activeDict[savedKey]) ? activeDict[savedKey] : activeDict[defaultKey];
    var c = t.colors;
    var root = document.documentElement;

    // Sync all mobile status bar & system navigation bar meta tags with active theme
    // Note: mutate in-place (never remove React-managed <meta> nodes) to avoid hydration removeChild errors
    var existingMetas = document.querySelectorAll('meta[name="theme-color"]');
    if (existingMetas.length > 0) {
      for (var i = 0; i < existingMetas.length; i++) {
        existingMetas[i].removeAttribute('media');
        existingMetas[i].setAttribute('content', c.background);
      }
    } else {
      var m = document.createElement('meta');
      m.name = 'theme-color';
      m.content = c.background;
      document.head.appendChild(m);
    }

    var appleStatus = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (appleStatus) {
      appleStatus.setAttribute('content', mode === 'dark' ? 'black-translucent' : 'default');
    }
    var msNav = document.querySelector('meta[name="msapplication-navbutton-color"]');
    if (msNav) {
      msNav.setAttribute('content', c.background);
    }

    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem('athlon_mobile_splash_shown') === '1') {
      root.dataset.splashDone = '1';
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

    // Effects
    root.style.setProperty('--athlon-shadow', c.shadow);
    root.style.setProperty('--athlon-glow', c.glow);

    // Charts
    root.style.setProperty('--athlon-chart-primary', c.chartPrimary);
    root.style.setProperty('--athlon-chart-secondary', c.chartSecondary);
    root.style.setProperty('--athlon-chart-tertiary', c.chartTertiary);

    // Semantic — invariant
    root.style.setProperty('--athlon-success', semantic.success);
    root.style.setProperty('--athlon-info', semantic.info);
    root.style.setProperty('--athlon-warning', semantic.warning);
    root.style.setProperty('--athlon-error', semantic.error);
    root.style.setProperty('--athlon-live', semantic.live);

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
      root.style.setProperty('--sport-skel-halo-1', 'radial-gradient(circle, ' + c.primary + ' 0%, rgba(52, 211, 153, 0.3) 40%, transparent 75%)');
      root.style.setProperty('--sport-skel-halo-opacity-1', '0.35');
      root.style.setProperty('--sport-skel-halo-2', 'radial-gradient(circle, ' + c.primaryLight + ' 0%, rgba(34, 197, 94, 0.2) 50%, transparent 80%)');
      root.style.setProperty('--sport-skel-halo-opacity-2', '0.18');
      root.style.setProperty('--sport-skel-spark', c.primary);
      root.style.setProperty('--sport-skel-spark-opacity', '0.6');
      root.classList.add('light');
      root.classList.remove('dark');
    } else {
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
  } catch(e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.className} dark min-h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script id="athlon-theme-init" dangerouslySetInnerHTML={{ __html: themeInitScript }} suppressHydrationWarning />
        <style>{`html[data-splash-done="1"] #athlon-mobile-splash { display: none !important; }`}</style>
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground" suppressHydrationWarning>
        <MobileSplashScreen />
        <StoreProvider>
          <AthlonThemeProvider>
            <AntdProvider>
              {children}
              <PWAInstallPrompt />
            </AntdProvider>
          </AthlonThemeProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
