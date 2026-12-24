import { expect, test, type Page } from '@playwright/test';
import { isExternalRequest } from './support/helpers';

interface Tone {
  frequency: number;
  duration: number;
}

interface AudioProbe {
  tones: Tone[];
  contexts: AudioContext[];
  closes: number;
}

declare global {
  interface Window {
    __wheelAudio?: AudioProbe;
  }
}

const installAudioProbe = () => {
  const probe: AudioProbe = { tones: [], contexts: [], closes: 0 };
  window.__wheelAudio = probe;
  const NativeAudioContext = window.AudioContext;
  if (!NativeAudioContext) return;

  class ProbedAudioContext extends NativeAudioContext {
    constructor(...args: ConstructorParameters<typeof NativeAudioContext>) {
      super(...args);
      probe.contexts.push(this);
    }

    createOscillator(): OscillatorNode {
      const context = this;
      const oscillator = super.createOscillator();
      const start = oscillator.start.bind(oscillator);
      const stop = oscillator.stop.bind(oscillator);
      const setValueAtTime = oscillator.frequency.setValueAtTime.bind(oscillator.frequency);
      let scheduledFrequency = oscillator.frequency.value;
      oscillator.frequency.setValueAtTime = (value, startTime) => {
        scheduledFrequency = value;
        return setValueAtTime(value, startTime);
      };
      oscillator.start = (when?: number) => {
        probe.tones.push({ frequency: scheduledFrequency, duration: 0 });
        return start(when);
      };
      oscillator.stop = (when?: number) => {
        const last = probe.tones[probe.tones.length - 1];
        if (last && last.duration === 0) last.duration = Math.max(0, (when ?? context.currentTime) - context.currentTime);
        return stop(when);
      };
      return oscillator;
    }

    close(): Promise<void> {
      probe.closes += 1;
      return super.close();
    }
  }

  window.AudioContext = ProbedAudioContext;
};

const OPTIONS = ['Alice', 'Bob', 'Charlie', 'Diana', 'Evan', 'Fiona', 'George', 'Hannah'];

async function prepareSpin(page: Page, duration = '2000'): Promise<void> {
  await page.getByLabel('Options (one per line)').fill(OPTIONS.join('\n'));
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.locator('[data-wheel-spin-duration]').selectOption(duration);
  await page.locator('[data-wheel-spin-revolutions]').selectOption('3');
  await page.locator('[data-wheel-spin-easing]').selectOption('linear');
  await expect(page.getByRole('status')).toHaveText('Choose options and spin');
}

async function spinAndWait(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(page.getByRole('status')).toHaveText(new RegExp(`^(${OPTIONS.join('|')})$`), { timeout: 8000 });
}

async function tones(page: Page): Promise<Tone[]> {
  return page.evaluate(() => window.__wheelAudio?.tones ?? []);
}

test('crossing slices plays short ticks and stopping plays a distinct finish sound with no external requests', async ({ page, baseURL }) => {
  const external: string[] = [];
  const pageErrors: string[] = [];
  page.on('request', (request) => {
    if (isExternalRequest(request.url(), baseURL)) external.push(request.url());
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.addInitScript(installAudioProbe);
  await page.goto('/en/name-wheel/');
  await prepareSpin(page);

  await spinAndWait(page);

  const played = await tones(page);
  const ticks = played.filter((tone) => tone.duration < 0.06);
  const finish = played.filter((tone) => tone.duration >= 0.06);
  expect(ticks.length).toBeGreaterThanOrEqual(2);
  expect(finish.length).toBeGreaterThanOrEqual(1);
  expect(new Set(finish.map((tone) => tone.frequency)).has(ticks[0].frequency)).toBe(false);
  expect(external).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test('mute gates both ticking and finish sound while keeping aria-pressed and accessible name stable', async ({ page, baseURL }) => {
  const external: string[] = [];
  const pageErrors: string[] = [];
  page.on('request', (request) => {
    if (isExternalRequest(request.url(), baseURL)) external.push(request.url());
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.addInitScript(installAudioProbe);
  await page.goto('/en/name-wheel/');

  const mute = page.getByRole('button', { name: 'Mute' });
  await expect(mute).toHaveAttribute('aria-pressed', 'false');
  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  await expect(mute).toHaveText('Mute');
  await prepareSpin(page, '1000');

  await spinAndWait(page);
  expect(await tones(page)).toEqual([]);
  expect(await page.evaluate(() => window.__wheelAudio?.contexts.length ?? 0)).toBe(0);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Mute' })).toHaveAttribute('aria-pressed', 'true');
  await prepareSpin(page, '1000');
  await spinAndWait(page);
  expect(await tones(page)).toEqual([]);

  await page.getByRole('button', { name: 'Mute' }).click();
  await expect(page.getByRole('button', { name: 'Mute' })).toHaveAttribute('aria-pressed', 'false');
  await prepareSpin(page, '1000');
  await spinAndWait(page);
  expect((await tones(page)).length).toBeGreaterThanOrEqual(2);
  expect(external).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test('AudioContext is released when the page is left', async ({ page }) => {
  await page.addInitScript(installAudioProbe);
  await page.goto('/en/name-wheel/');
  await prepareSpin(page, '1000');
  await spinAndWait(page);
  expect(await page.evaluate(() => window.__wheelAudio?.contexts.length ?? 0)).toBeGreaterThan(0);

  await page.evaluate(() => {
    window.addEventListener('pagehide', () => {
      const probe = window.__wheelAudio;
      if (probe) sessionStorage.setItem('wheel-audio-cleanup', JSON.stringify({ contexts: probe.contexts.length, closes: probe.closes }));
    });
  });
  await page.goto('/en/');

  const cleanup = await page.evaluate(() => sessionStorage.getItem('wheel-audio-cleanup'));
  expect(cleanup).toBeTruthy();
  const { contexts, closes } = JSON.parse(cleanup!);
  expect(contexts).toBeGreaterThan(0);
  expect(closes).toBeGreaterThanOrEqual(contexts);
});
