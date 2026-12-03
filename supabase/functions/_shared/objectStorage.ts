import { AwsClient } from "npm:aws4fetch@1.0.20";
import {
  publicUrlFor,
  r2ObjectEndpoint,
  readR2Config,
  storageTarget,
  type R2Config,
  type StorageTarget,
} from "./objectStorageConfig.ts";

const GATEWAY_URL = "https://connector-gateway.lovable.dev";
const UPLOAD_URL_TTL_SECONDS = 900;

export class StorageNotConnectedError extends Error {
  constructor() {
    super(
      "Cloudflare storage isn't connected yet. Add the R2 keys and the bucket's public address, then try again.",
    );
    this.name = "StorageNotConnectedError";
  }
}

export const getR2Config = (): R2Config | null => readR2Config((name) => Deno.env.get(name));

export interface SignedUpload {
  url: string;
  method: string;
  expiresIn: number;
  publicUrl: string;
  target: StorageTarget;
}

async function signR2(cfg: R2Config, objectKey: string): Promise<SignedUpload> {
  const client = new AwsClient({
    accessKeyId: cfg.accessKeyId,
    secretAccessKey: cfg.secretAccessKey,
    service: "s3",
    region: "auto",
  });
  const endpoint = new URL(r2ObjectEndpoint(cfg, objectKey));
  endpoint.searchParams.set("X-Amz-Expires", String(UPLOAD_URL_TTL_SECONDS));
  const signed = await client.sign(new Request(endpoint, { method: "PUT" }), {
    aws: { signQuery: true },
  });
  return {
    url: signed.url,
    method: "PUT",
    expiresIn: UPLOAD_URL_TTL_SECONDS,
    publicUrl: publicUrlFor(cfg, objectKey),
    target: "r2",
  };
}

async function signAws(objectKey: string): Promise<SignedUpload> {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  const AWS_S3_API_KEY = Deno.env.get("AWS_S3_API_KEY");
  if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");
  if (!AWS_S3_API_KEY) throw new Error("AWS_S3_API_KEY not configured");
  const resp = await fetch(`${GATEWAY_URL}/api/v1/sign_storage_url?provider=aws_s3&mode=write`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "X-Connection-Api-Key": AWS_S3_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ object_path: objectKey }),
  });
  if (!resp.ok) throw new Error(`Sign failed [${resp.status}]: ${await resp.text()}`);
  const data = await resp.json();
  return {
    url: data.url,
    method: data.method ?? "PUT",
    expiresIn: data.expires_in ?? UPLOAD_URL_TTL_SECONDS,
    publicUrl: publicUrlFor(null, objectKey),
    target: "aws_s3",
  };
}

/**
 * Signed PUT for one object. Goes to Cloudflare R2 when it is connected.
 * `requireR2` refuses instead of quietly falling back to AWS.
 */
export async function signUpload(
  objectKey: string,
  opts: { requireR2?: boolean } = {},
): Promise<SignedUpload> {
  const cfg = getR2Config();
  if (storageTarget(cfg) === "r2") return signR2(cfg!, objectKey);
  if (opts.requireR2) throw new StorageNotConnectedError();
  return signAws(objectKey);
}
