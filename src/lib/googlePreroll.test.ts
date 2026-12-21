import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { canRequestPreroll, isGooglePrerollApproved, startGooglePreroll, validGoogleVideoTag, GOOGLE_VIDEO_ADS, type ImaSdk } from './googlePreroll';
const tag = 'https://pubads.g.doubleclick.net/gampad/ads?iu=/123/test';
function fixture() {
  const loaderEvents: Record<string, Function> = {}, managerEvents: Record<string, Function> = {};
  let finished = 0, started = 0, destroyed = 0, requests = 0, paused = 0;
  const manager = { addEventListener: (t: string, cb: Function) => { managerEvents[t] = cb; }, destroy: () => destroyed++, init() {}, start() {}, resize() {}, setVolume() {} };
  const sdk = {
    AdDisplayContainer: class { initialize() {} destroy() {} },
    AdsLoader: class { addEventListener(t: string, cb: Function) { loaderEvents[t] = cb; } requestAds() { requests++; } destroy() {} },
    AdsRequest: class { setAdWillAutoPlay() {} setAdWillPlayMuted() {} },
    AdsRenderingSettings: class {},
    AdsManagerLoadedEvent: { Type: { ADS_MANAGER_LOADED: 'loaded' } },
    AdErrorEvent: { Type: { AD_ERROR: 'error' } },
    AdEvent: { Type: { CONTENT_PAUSE_REQUESTED: 'pause', CONTENT_RESUME_REQUESTED: 'resume', ALL_ADS_COMPLETED: 'complete', STARTED: 'start' } },
    ViewMode: { NORMAL: 'normal' },
  } as unknown as ImaSdk;
  const controller = startGooglePreroll(sdk, { pause: () => paused++, volume: 1, muted: false } as unknown as HTMLVideoElement,
    { clientWidth: 800, clientHeight: 450 } as HTMLElement, tag, () => finished++, () => started++);
  return { controller, loaderEvents, managerEvents, load: () => loaderEvents.loaded({ getAdsManager: () => manager }),
    counts: () => ({ finished, started, destroyed, requests, paused }) };
}
describe('Google video pre-roll safeguards', () => {
  test('uses the owner-supplied live tag with the approved sitewide native watch rollout', () => {
    assert.equal(new URL(GOOGLE_VIDEO_ADS.tagUrl).pathname, '/gampad/live/ads');
    assert.deepEqual(GOOGLE_VIDEO_ADS.approvedVideoIds, ['upload-1797355050892-0c9c8978']);
    assert.equal(GOOGLE_VIDEO_ADS.allNativeWatchVideos, true);
    assert.equal(canRequestPreroll(GOOGLE_VIDEO_ADS.tagUrl, true, true), true);
  });
  test('accepts native watch IDs beyond the original pilot, including UUID IDs', () => {
    assert.equal(isGooglePrerollApproved('upload-another-native-video'), true);
    assert.equal(isGooglePrerollApproved('04e77c44-c381-4d76-a81d-754f371108c5'), true);
  });
  test('excludes players without a watch-only adVideoId (embeds, shorts feed and previews)', () => {
    assert.equal(isGooglePrerollApproved(), false);
    assert.equal(isGooglePrerollApproved(''), false);
  });
  test('sitewide native videos still require consent', () => {
    assert.equal(canRequestPreroll(GOOGLE_VIDEO_ADS.tagUrl, isGooglePrerollApproved('upload-another-native-video'), false), false);
  });
  test('accepts Google standard and live VAST tag paths', () => {
    assert.equal(validGoogleVideoTag(tag), true);
    assert.equal(validGoogleVideoTag(GOOGLE_VIDEO_ADS.tagUrl), true);
  });
  test('requires both explicit consent and rights approval', () => {
    assert.equal(canRequestPreroll(tag, true, true), true);
    assert.equal(canRequestPreroll(tag, false, true), false);
    assert.equal(canRequestPreroll(tag, true, false), false);
  });
  test('rejects invalid, insecure and look-alike ad hosts', () => {
    for (const bad of ['', 'https://pubads.g.doubleclick.net.evil.test/gampad/ads?iu=x', tag.replace('https:', 'http:'), 'javascript:alert(1)', 'https://pubads.g.doubleclick.net/gampad/ads', 'https://pubads.g.doubleclick.net/gampad/live/ads']) assert.equal(validGoogleVideoTag(bad), false);
  });
  test('no-fill resumes content exactly once', () => {
    const f = fixture(); f.loaderEvents.error(); f.loaderEvents.error();
    assert.equal(f.counts().finished, 1);
  });
  test('ad pause/start/resume lifecycle releases content and destroys manager', () => {
    const f = fixture(); f.load(); f.managerEvents.pause(); f.managerEvents.start(); f.managerEvents.resume(); f.managerEvents.complete();
    assert.deepEqual(f.counts(), { finished: 1, started: 1, destroyed: 1, requests: 1, paused: 1 });
  });
  test('manager error falls back without trapping the video', () => {
    const f = fixture(); f.load(); f.managerEvents.error(); assert.equal(f.counts().finished, 1);
  });
  test('navigation teardown prevents late ad responses and content resume', () => {
    const f = fixture(); f.controller.dispose(); f.load();
    assert.equal(f.counts().finished, 0); assert.deepEqual(Object.keys(f.managerEvents), []);
  });
  test('request timeout releases the video', async () => {
    const original = globalThis.setTimeout;
    let timeout: Function | undefined;
    globalThis.setTimeout = ((cb: Function) => { timeout = cb; return 1; }) as unknown as typeof setTimeout;
    try { const f = fixture(); timeout!(); assert.equal(f.counts().finished, 1); } finally { globalThis.setTimeout = original; }
  });
});
