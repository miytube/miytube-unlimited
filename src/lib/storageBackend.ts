import { isOnAws } from "../../supabase/functions/_shared/objectStorageConfig";

export type StorageBackend = "supabase" | "aws_s3" | "cloudflare" | "youtube" | "other" | "missing";

/**
 * Public hostnames that serve the Cloudflare R2 bucket. Keep in step with the
 * R2_PUBLIC_BASE_URL secret the backend functions use.
 */
export const CLOUDFLARE_MEDIA_HOSTS: string[] = ["media.miytube.com"];

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
};

export const isOnCloudflare = (url: string | null | undefined): boolean => {
  if (!url) return false;
  const host = hostOf(url);
  return host.endsWith(".r2.dev") || CLOUDFLARE_MEDIA_HOSTS.includes(host);
};

export const isOnLovableCloudStorage = (url: string | null | undefined): boolean =>
  !!url && url.includes("/storage/v1/object/");

/** Where a stored video or thumbnail address points. */
export const detectStorageBackend = (url: string | null | undefined): StorageBackend => {
  if (!url) return "missing";
  if (isOnLovableCloudStorage(url)) return "supabase";
  if (isOnCloudflare(url)) return "cloudflare";
  if (isOnAws(url)) return "aws_s3";
  if (url.includes("youtube.com") || url.includes("youtu.be")) return "youtube";
  return "other";
};

/** Already off Lovable Cloud and on bulk storage (either provider). */
export const isOnObjectStorage = (url: string | null | undefined): boolean => {
  const b = detectStorageBackend(url);
  return b === "aws_s3" || b === "cloudflare";
};

/** Edge functions answer failures with `{ error }`; surface that instead of the generic status text. */
export const functionErrorMessage = async (error: unknown): Promise<string> => {
  const ctx = (error as { context?: unknown })?.context;
  if (ctx instanceof Response) {
    try {
      const body = await ctx.clone().json();
      if (body?.error) return String(body.error);
    } catch {
      /* fall through */
    }
  }
  return error instanceof Error ? error.message : String(error);
};

export type MoveResult = { id: string; status: "migrated" | "skipped" | "failed"; message?: string; newUrl?: string };

/** One row's outcome of an admin move; throws unless the file really landed on Cloudflare. */
export const assertMoved = (result: MoveResult | undefined): MoveResult => {
  if (!result) throw new Error("No response");
  if (result.status !== "migrated") throw new Error(result.message || `Video was ${result.status}`);
  return result;
};
