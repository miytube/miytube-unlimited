import { useCallback, useEffect, useRef, useState } from 'react';
import { CONSENT_CHANGE_EVENT, getStoredConsent } from '@/utils/consent';
import { canRequestPreroll, GOOGLE_VIDEO_ADS, loadIma, startGooglePreroll, type ImaSdk } from '@/lib/googlePreroll';

export function useGooglePreroll(videoRef: React.RefObject<HTMLVideoElement>, source: string, videoId?: string) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const sdk = useRef<ImaSdk>();
  const session = useRef<ReturnType<typeof startGooglePreroll>>();
  const attempted = useRef(false);
  const [active, setActive] = useState(false);
  const [started, setStarted] = useState(false);
  const approved = !!videoId && GOOGLE_VIDEO_ADS.approvedVideoIds.includes(videoId);
  useEffect(() => {
    let cancelled = false;
    attempted.current = false;
    sdk.current = undefined;
    setActive(false); setStarted(false);
    const prepare = () => {
      // Require explicit consent conservatively; a certified Google CMP is a live-launch prerequisite.
      if (!canRequestPreroll(GOOGLE_VIDEO_ADS.tagUrl, approved, getStoredConsent() === 'granted')) {
        sdk.current = undefined;
        session.current?.finish();
        return;
      }
      void loadIma().then(value => {
        if (!cancelled && getStoredConsent() === 'granted') sdk.current = value;
      }).catch(() => {}); // SDK failure never disables the content player.
    };
    prepare();
    window.addEventListener(CONSENT_CHANGE_EVENT, prepare);
    const resize = () => session.current?.resize();
    const observer = new ResizeObserver(resize);
    if (overlayRef.current) observer.observe(overlayRef.current);
    return () => {
      cancelled = true;
      window.removeEventListener(CONSENT_CHANGE_EVENT, prepare);
      observer.disconnect();
      session.current?.dispose(); session.current = undefined;
    };
  }, [approved, source]);

  const interceptPlay = useCallback(() => {
    if (active) return true;
    const video = videoRef.current, overlay = overlayRef.current;
    if (!video || !overlay || !video.paused || attempted.current) return false;
    attempted.current = true;
    if (!sdk.current || !canRequestPreroll(GOOGLE_VIDEO_ADS.tagUrl, approved, getStoredConsent() === 'granted')) return false;
    setActive(true);
    session.current = startGooglePreroll(sdk.current, video, overlay, GOOGLE_VIDEO_ADS.tagUrl, () => {
      setActive(false); setStarted(false);
      void video.play().catch(() => {}); // A further Play click retries if browser policy blocks resume.
    }, () => setStarted(true));
    return true;
  }, [active, approved, videoRef]);
  return { overlayRef, active, started, interceptPlay };
}
