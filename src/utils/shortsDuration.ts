export const SHORTS_MAX_SECONDS = 60;

/**
 * Browser metadata can include a few milliseconds of container padding.
 * Treat clips that round to 60 seconds as Shorts, while rejecting anything
 * that rounds to 61 seconds or more.
 */
export const isWithinShortsDuration = (seconds: number): boolean =>
  Number.isFinite(seconds) && seconds > 0 && Math.round(seconds) <= SHORTS_MAX_SECONDS;
