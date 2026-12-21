/** Owner approved sitewide native Watch pre-roll; other players must not pass an adVideoId. */
export const GOOGLE_VIDEO_ADS: { tagUrl: string; allNativeWatchVideos: boolean; approvedVideoIds: readonly string[] } = {
  tagUrl: 'https://pubads.g.doubleclick.net/gampad/live/ads?iu=/22673549097/MiyTube_Watch_Preroll&description_url=https%3A%2F%2Fmiytube.com&tfcd=0&npa=0&sz=640x480&gdfp_req=1&unviewed_position_start=1&output=vast&env=vp&impl=s&correlator=',
  approvedVideoIds: ['upload-1797355050892-0c9c8978'],
  allNativeWatchVideos: true,
};

export function isGooglePrerollApproved(videoId?: string): boolean {
  return !!videoId && (GOOGLE_VIDEO_ADS.allNativeWatchVideos || GOOGLE_VIDEO_ADS.approvedVideoIds.includes(videoId));
}

export function validGoogleVideoTag(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && url.hostname === 'pubads.g.doubleclick.net' &&
      (url.pathname === '/gampad/ads' || url.pathname === '/gampad/live/ads') && !!url.searchParams.get('iu');
  } catch { return false; }
}

export function canRequestPreroll(tag: string, approved: boolean, consent: boolean): boolean {
  return approved && consent && validGoogleVideoTag(tag);
}

type Listener = (event: ManagerLoadedEvent) => void;
interface Events { addEventListener(type: string, listener: Listener): void; }
interface Manager extends Events {
  init(width: number, height: number, mode: string): void;
  start(): void;
  resize(width: number, height: number, mode: string): void;
  setVolume(volume: number): void;
  destroy(): void;
}
interface ManagerLoadedEvent { getAdsManager(video: HTMLVideoElement, settings: object): Manager; }
interface Display { initialize(): void; destroy(): void; }
interface Request {
  adTagUrl: string; linearAdSlotWidth: number; linearAdSlotHeight: number;
  nonLinearAdSlotWidth: number; nonLinearAdSlotHeight: number; vastLoadTimeout: number;
  setAdWillAutoPlay(value: boolean): void; setAdWillPlayMuted(value: boolean): void;
}
interface Loader extends Events { requestAds(request: Request): void; destroy(): void; }
export interface ImaSdk {
  AdDisplayContainer: new (overlay: HTMLElement, video: HTMLVideoElement) => Display;
  AdsLoader: new (display: Display) => Loader;
  AdsRequest: new () => Request;
  AdsRenderingSettings: new () => { restoreCustomPlaybackStateOnAdBreakComplete: boolean };
  AdsManagerLoadedEvent: { Type: { ADS_MANAGER_LOADED: string } };
  AdErrorEvent: { Type: { AD_ERROR: string } };
  AdEvent: { Type: { CONTENT_PAUSE_REQUESTED: string; CONTENT_RESUME_REQUESTED: string; ALL_ADS_COMPLETED: string; STARTED: string } };
  ViewMode: { NORMAL: string };
}
export function currentIma(): ImaSdk | undefined {
  return (window as unknown as { google?: { ima?: ImaSdk } }).google?.ima;
}
let sdkPromise: Promise<ImaSdk> | undefined;
export function loadIma(): Promise<ImaSdk> {
  if (currentIma()) return Promise.resolve(currentIma()!);
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://imasdk.googleapis.com/js/sdkloader/ima3.js';
    script.async = true;
    const timer = setTimeout(fail, 5000);
    function fail() { clearTimeout(timer); script.remove(); sdkPromise = undefined; reject(new Error('Video ad SDK unavailable')); }
    script.onerror = fail;
    script.onload = () => { clearTimeout(timer); const sdk = currentIma(); if (sdk) resolve(sdk); else fail(); };
    document.head.appendChild(script);
  });
  return sdkPromise;
}

/** Construct and start synchronously inside the viewer's Play click (required on mobile). */
export function startGooglePreroll(sdk: ImaSdk, video: HTMLVideoElement, overlay: HTMLElement,
  tag: string, onFinish: () => void, onStarted: () => void) {
  let manager: Manager | undefined;
  let display: Display | undefined;
  let loader: Loader | undefined;
  let ended = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const dispose = () => {
    if (ended) return;
    ended = true;
    clearTimeout(timer);
    manager?.destroy(); loader?.destroy(); display?.destroy();
  };
  const finish = () => { if (ended) return; dispose(); onFinish(); };
  const size = () => ({ width: overlay.clientWidth || 640, height: overlay.clientHeight || 360 });
  try {
    display = new sdk.AdDisplayContainer(overlay, video);
    display.initialize();
    loader = new sdk.AdsLoader(display);
    timer = setTimeout(finish, 8000); // No-fill/blocked/slow ad must never trap content.
    loader.addEventListener(sdk.AdErrorEvent.Type.AD_ERROR, finish);
    loader.addEventListener(sdk.AdsManagerLoadedEvent.Type.ADS_MANAGER_LOADED, event => {
      if (ended) return;
      try {
        const settings = new sdk.AdsRenderingSettings();
        settings.restoreCustomPlaybackStateOnAdBreakComplete = true;
        manager = event.getAdsManager(video, settings);
        manager.addEventListener(sdk.AdErrorEvent.Type.AD_ERROR, finish);
        manager.addEventListener(sdk.AdEvent.Type.CONTENT_PAUSE_REQUESTED, () => video.pause());
        manager.addEventListener(sdk.AdEvent.Type.CONTENT_RESUME_REQUESTED, finish);
        manager.addEventListener(sdk.AdEvent.Type.ALL_ADS_COMPLETED, finish);
        manager.addEventListener(sdk.AdEvent.Type.STARTED, () => { clearTimeout(timer); onStarted(); });
        manager.setVolume(video.muted ? 0 : video.volume);
        const { width, height } = size();
        manager.init(width, height, sdk.ViewMode.NORMAL);
        manager.start();
      } catch { finish(); }
    });
    const request = new sdk.AdsRequest();
    request.adTagUrl = tag;
    const { width, height } = size();
    request.linearAdSlotWidth = width; request.linearAdSlotHeight = height;
    request.nonLinearAdSlotWidth = width; request.nonLinearAdSlotHeight = Math.round(height / 3);
    request.vastLoadTimeout = 5000;
    request.setAdWillAutoPlay(false);
    request.setAdWillPlayMuted(video.muted || video.volume === 0);
    loader.requestAds(request);
  } catch { finish(); }
  return {
    dispose,
    finish,
    resize: () => { if (!ended && manager) { const { width, height } = size(); manager.resize(width, height, sdk.ViewMode.NORMAL); } },
  };
}
