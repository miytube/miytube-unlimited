/// <reference types="node" />
import { describe, test as it } from "node:test";
import assert from "node:assert/strict";
import {
  isOnObjectStorage as serverIsOnObjectStorage,
  publicUrlFor,
  r2ObjectEndpoint,
  readR2Config,
  storageTarget,
} from "../../supabase/functions/_shared/objectStorageConfig";
import { detectStorageBackend } from "./storageBackend";

const ACCOUNT = "0123456789abcdef0123456789abcdef";
const env = (values: Record<string, string>) => (name: string) => values[name];
const full = {
  R2_ACCOUNT_ID: ACCOUNT,
  R2_ACCESS_KEY_ID: "key-id",
  R2_SECRET_ACCESS_KEY: "secret",
  R2_PUBLIC_BASE_URL: "https://media.example.com/",
};

describe("stored videos go to Cloudflare, not AWS", () => {
  it("sends uploads to Cloudflare once it is fully connected", () => {
    const cfg = readR2Config(env(full));
    assert.equal(storageTarget(cfg), "r2");
    assert.equal(cfg?.bucket, "miytube");
    assert.equal(publicUrlFor(cfg, "videos/My_Clip-abc123.mp4"), "https://media.example.com/videos/My_Clip-abc123.mp4");
    assert.equal(r2ObjectEndpoint(cfg!, "videos/My_Clip-abc123.mp4"), `https://${ACCOUNT}.r2.cloudflarestorage.com/miytube/videos/My_Clip-abc123.mp4`);
  });

  it("stays on AWS while any Cloudflare value is missing", () => {
    for (const missing of Object.keys(full)) {
      const partial = { ...full, [missing]: "" };
      const cfg = readR2Config(env(partial));
      assert.equal(cfg, null, missing);
      assert.equal(storageTarget(cfg), "aws_s3");
    }
    assert.equal(publicUrlFor(null, "videos/a.mp4"), "https://miytube.s3.us-east-1.amazonaws.com/videos/a.mp4");
  });

  it("accepts the pasted endpoint as the account and a bare public host", () => {
    const cfg = readR2Config(
      env({
        ...full,
        R2_ACCOUNT_ID: `https://${ACCOUNT}.r2.cloudflarestorage.com`,
        R2_PUBLIC_BASE_URL: "media.example.com",
      }),
    );
    assert.equal(cfg?.accountId, ACCOUNT);
    assert.equal(cfg?.publicBase, "https://media.example.com");
  });

  it("rejects the private endpoint or plain http as the public address", () => {
    assert.equal(readR2Config(env({ ...full, R2_PUBLIC_BASE_URL: `https://${ACCOUNT}.r2.cloudflarestorage.com/miytube` })), null);
    assert.equal(readR2Config(env({ ...full, R2_PUBLIC_BASE_URL: "http://media.example.com" })), null);
  });

  it("does not move a video that is already on AWS or Cloudflare", () => {
    const cfg = readR2Config(env(full));
    assert.equal(serverIsOnObjectStorage("https://miytube.s3.us-east-1.amazonaws.com/videos/a.mp4", cfg), true);
    assert.equal(serverIsOnObjectStorage("https://media.example.com/videos/a.mp4", cfg), true);
    assert.equal(serverIsOnObjectStorage("https://x.supabase.co/storage/v1/object/public/videos/u/a.mp4", cfg), false);
  });

  it("labels each storage home in the admin", () => {
    assert.equal(detectStorageBackend("https://x.supabase.co/storage/v1/object/public/videos/u/a.mp4"), "supabase");
    assert.equal(detectStorageBackend("https://miytube.s3.us-east-1.amazonaws.com/videos/a.mp4"), "aws_s3");
    assert.equal(detectStorageBackend("https://pub-123.r2.dev/videos/a.mp4"), "cloudflare");
    assert.equal(detectStorageBackend(null), "missing");
  });

  it("recognizes the production media domain without accepting look-alike hosts", () => {
    assert.equal(detectStorageBackend("https://media.miytube.com/videos/a.mp4"), "cloudflare");
    assert.equal(detectStorageBackend("https://media.miytube.com.example.org/videos/a.mp4"), "other");
  });
});
