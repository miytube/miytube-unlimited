/** Check-engine code rules shared by the lookup function and the site, so both accept the same codes and vehicle addresses. */
export const OBD_SEVERITIES = ["Low", "Moderate", "Critical"] as const;
export type ObdSeverity = (typeof OBD_SEVERITIES)[number];

/** The saved report for a code that was looked up without a vehicle. */
export const GENERIC_VEHICLE = "generic";

export const normalizeObdCode = (value: string): string => value.replace(/[\s-]/g, "").toUpperCase();
/** One system letter (P, B, C or U), a digit 0-3, then three hex characters: P0420, U0100, P0A80. */
export const isValidObdCode = (value: string): boolean => /^[PBCU][0-3][0-9A-F]{3}$/.test(normalizeObdCode(value));

export const slugPart = (value: string): string =>
  value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
export const obdVehicleSlug = (year: number, make: string, model: string): string =>
  `${year}-${slugPart(make)}-${slugPart(model)}`;
