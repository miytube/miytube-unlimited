// Where uploaded media lives. Pure helpers (no Deno/npm imports) so the app's
// tests can import them too.

export const AWS_PUBLIC_BASE = "https://miytube.s3.us-east-1.amazonaws.com";
export const DEFAULT_R2_BUCKET = "miytube";

export type StorageTarget = "r2" | "aws_s3";

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  /** Public https origin (+ optional path) that serves the bucket, no trailing slash. */
  publicBase: string;
}

type EnvGet = (name: string) => string | undefined;

const clean = (v: string | undefined) => (v ?? "").trim();

/** Accepts a bare account id or the full "https://<id>.r2.cloudflarestorage.com" endpoint. */
const parseAccountId = (raw: string): string => {
  const m = raw.toLowerCase().match(/[0-9a-f]{32}/);
  return m ? m[0] : "";
};

const parsePublicBase = (raw: string): string => {
  if (!raw) return "";
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const u = new URL(withScheme);
    if (u.protocol !== "https:") return "";
    // The private S3 endpoint is not a public address; links to it would 403.
    if (u.hostname.endsWith(".r2.cloudflarestorage.com")) return "";
    return `${u.origin}${u.pathname}`.replace(/\/+$/, "");
  } catch {
    return "";
  }
};

/** Cloudflare R2 is used only when every required value is present and valid. */
export function readR2Config(get: EnvGet): R2Config | null {
  const accountId = parseAccountId(clean(get("R2_ACCOUNT_ID")));
  const accessKeyId = clean(get("R2_ACCESS_KEY_ID"));
  const secretAccessKey = clean(get("R2_SECRET_ACCESS_KEY"));
  const publicBase = parsePublicBase(clean(get("R2_PUBLIC_BASE_URL")));
  const bucket = clean(get("R2_BUCKET")) || DEFAULT_R2_BUCKET;
  if (!accountId || !accessKeyId || !secretAccessKey || !publicBase) return null;
  return { accountId, accessKeyId, secretAccessKey, bucket, publicBase };
}

export const storageTarget = (cfg: R2Config | null): StorageTarget => (cfg ? "r2" : "aws_s3");

const encodeKey = (objectKey: string) =>
  objectKey.replace(/^\/+/, "").split("/").map(encodeURIComponent).join("/");

/** The address viewers load a stored file from. */
export function publicUrlFor(cfg: R2Config | null, objectKey: string): string {
  return `${cfg ? cfg.publicBase : AWS_PUBLIC_BASE}/${encodeKey(objectKey)}`;
}

/** The private R2 endpoint an upload is signed against. */
export function r2ObjectEndpoint(cfg: R2Config, objectKey: string): string {
  return `https://${cfg.accountId}.r2.cloudflarestorage.com/${cfg.bucket}/${encodeKey(objectKey)}`;
}

export const isOnAws = (url: string) => url.includes("amazonaws.com") || url.includes(".s3.");

export const isOnR2 = (url: string, cfg: R2Config | null) => {
  try {
    const host = new URL(url).hostname;
    if (host.endsWith(".r2.dev")) return true;
    return !!cfg && url.startsWith(`${cfg.publicBase}/`);
  } catch {
    return false;
  }
};

/** Already on bulk object storage (either provider), so it needs no move. */
export const isOnObjectStorage = (url: string, cfg: R2Config | null) => isOnAws(url) || isOnR2(url, cfg);
