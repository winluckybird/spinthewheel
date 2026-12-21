export const CONSENT_STORAGE_KEY = 'spin-the-wheel:analytics-consent';
export const GA_DISABLE_PREFIX = 'ga-disable-';
export const E2E_MEASUREMENT_ID_GLOBAL = '__E2E_GA_MEASUREMENT_ID__';

export type ConsentChoice = 'accepted' | 'declined';

type EventParam = string | number | boolean | undefined;

interface AnalyticsWindow {
  dataLayer?: unknown[][];
  gtag?: (command: string, commandTarget: string, params?: Record<string, unknown>) => void;
  [key: string]: unknown;
}

interface AnalyticsContext {
  global: AnalyticsWindow;
  id: string;
  consent: ConsentChoice | null;
  enabled: boolean;
}

const GA_SCRIPT_ID = 'ga4-analytics-script';
const ALLOWED_EVENTS = new Set(['page_view', 'wheel_spin', 'preset_select', 'projector_mode']);
const ALLOWED_PARAMS = new Set(['page_path', 'wheel_id', 'preset_id', 'enabled', 'count']);

function analyticsWindow(): AnalyticsWindow | null {
  return typeof window === 'undefined' ? null : (window as unknown as AnalyticsWindow);
}

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function measurementId(): string {
  const devOverride = import.meta.env.DEV ? analyticsWindow()?.[E2E_MEASUREMENT_ID_GLOBAL] : undefined;
  const configured = typeof devOverride === 'string' ? devOverride : import.meta.env.PUBLIC_GA_MEASUREMENT_ID;
  return typeof configured === 'string' ? configured.trim() : '';
}

export function canTrack(id: string, consent: ConsentChoice | null): boolean {
  return Boolean(id && consent === 'accepted');
}

export function gaDisableFlag(id: string): string {
  return `${GA_DISABLE_PREFIX}${id}`;
}

export function safeEventParams(params: Record<string, EventParam>): Record<string, string | number | boolean> {
  const safe: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (!ALLOWED_PARAMS.has(key) || value === undefined) continue;
    if (typeof value === 'string') {
      if (value.length > 0 && value.length <= 100) safe[key] = value;
    } else if (typeof value === 'boolean') {
      safe[key] = value;
    } else if (Number.isFinite(value)) {
      safe[key] = value;
    }
  }
  return safe;
}

export function readConsent(): ConsentChoice | null {
  const value = storage()?.getItem(CONSENT_STORAGE_KEY);
  return value === 'accepted' || value === 'declined' ? value : null;
}

function writeConsent(choice: ConsentChoice): void {
  try {
    storage()?.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    return;
  }
}

function currentContext(): AnalyticsContext | null {
  const global = analyticsWindow();
  if (!global) return null;
  const id = measurementId();
  const consent = readConsent();
  return { global, id, consent, enabled: canTrack(id, consent) };
}

export function trackEvent(name: string, params: Record<string, EventParam> = {}): void {
  const context = currentContext();
  if (!context?.enabled || !context.global.gtag || !ALLOWED_EVENTS.has(name)) return;
  context.global.gtag('event', name, safeEventParams(params));
}

export function loadAnalytics(): void {
  const context = currentContext();
  if (!context?.enabled || typeof document === 'undefined') return;
  const { global, id } = context;

  global[gaDisableFlag(id)] = false;
  global.dataLayer ??= [];
  global.gtag ??= (...args) => {
    global.dataLayer!.push(args);
  };

  if (!document.getElementById(GA_SCRIPT_ID)) {
    const script = document.createElement('script');
    script.id = GA_SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(script);
  }

  global.gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  });
  global.gtag('config', id, { allow_google_signals: false, send_page_view: false });
  trackEvent('page_view', { page_path: window.location.pathname });
}

export function applyConsent(choice: ConsentChoice): void {
  writeConsent(choice);
  const context = currentContext();
  if (context?.id) context.global[gaDisableFlag(context.id)] = choice === 'declined';
  if (choice === 'accepted') loadAnalytics();
}

export function initializeAnalytics(): void {
  const context = currentContext();
  if (context?.id && context.consent === 'declined') context.global[gaDisableFlag(context.id)] = true;
  if (context?.consent === 'accepted') loadAnalytics();
}
