export type ConsentChoice = 'accepted' | 'declined';

type EventParam = string | number | boolean | undefined;

interface AnalyticsWindow {
  dataLayer?: unknown[][];
  gtag?: (command: string, targetOrName: string, params?: Record<string, unknown>) => void;
  [key: string]: unknown;
}

const CONSENT_STORAGE_KEY = 'spin-the-wheel:analytics-consent';
const GA_SCRIPT_ID = 'ga4-analytics-script';
const E2E_ID_GLOBAL = '__E2E_GA_MEASUREMENT_ID__';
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
  const runtimeId = analyticsWindow()?.[E2E_ID_GLOBAL];
  const configured = typeof runtimeId === 'string' ? runtimeId : import.meta.env.PUBLIC_GA_MEASUREMENT_ID;
  return typeof configured === 'string' ? configured.trim() : '';
}

export function canTrack(id: string, consent: ConsentChoice | null): boolean {
  return Boolean(id && consent === 'accepted');
}

export function gaDisableFlag(id: string): string {
  return `ga-disable-${id}`;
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
    // Storage may be disabled; the current page still honours the choice.
  }
}

export function trackEvent(name: string, params: Record<string, EventParam> = {}): void {
  const target = analyticsWindow();
  const id = measurementId();
  if (!target || !target.gtag || !canTrack(id, readConsent()) || !ALLOWED_EVENTS.has(name)) return;
  target.gtag('event', name, safeEventParams(params));
}

export function loadAnalytics(): void {
  const target = analyticsWindow();
  const id = measurementId();
  if (!target || typeof document === 'undefined' || !canTrack(id, readConsent())) return;

  target[gaDisableFlag(id)] = false;
  target.dataLayer ??= [];
  target.gtag ??= (...args) => {
    target.dataLayer!.push(args);
  };

  if (!document.getElementById(GA_SCRIPT_ID)) {
    const script = document.createElement('script');
    script.id = GA_SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(script);
  }

  target.gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  });
  target.gtag('config', id, { allow_google_signals: false, send_page_view: false });
  trackEvent('page_view', { page_path: window.location.pathname });
}

export function applyConsent(choice: ConsentChoice): void {
  writeConsent(choice);
  const id = measurementId();
  const target = analyticsWindow();
  if (target && id) target[gaDisableFlag(id)] = choice === 'declined';
  if (choice === 'accepted') loadAnalytics();
}

export function initializeAnalytics(): void {
  const id = measurementId();
  const target = analyticsWindow();
  const consent = readConsent();
  if (target && id && consent === 'declined') target[gaDisableFlag(id)] = true;
  if (consent === 'accepted') loadAnalytics();
}
