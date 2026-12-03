import { corsHeaders } from "https://esm.sh/@supabase/supabase-js@2.95.0/cors";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";

import { signUpload } from "../_shared/objectStorage.ts";

const sanitizeObjectFileName = (fileName: string): string => {
  const trimmed = fileName.trim().replace(/[^a-zA-Z0-9._-]/g, "_");
  const withoutTraversal = trimmed.replace(/\.{2,}/g, ".").replace(/^\.+/, "");
  const safeName = withoutTraversal || "upload";
  return safeName.slice(0, 180);
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");

    // Require authenticated user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;

    const body = await req.json();
    const { fileName, contentType, kind } = body as {
      fileName?: string;
      contentType?: string;
      kind?: "video" | "thumbnail";
    };

    if (!fileName || typeof fileName !== "string" || fileName.length > 255) {
      return new Response(JSON.stringify({ error: "Invalid fileName" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const safeName = sanitizeObjectFileName(fileName);
    const folder = kind === "thumbnail" ? "thumbnails" : "videos";
    const extMatch = safeName.match(/\.([a-zA-Z0-9]{2,5})$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : kind === "thumbnail" ? "jpg" : "mp4";
    const base = safeName.replace(/\.[a-zA-Z0-9]{2,5}$/, "") || "upload";
    const shortId = crypto.randomUUID().replace(/-/g, "").slice(0, 6);
    // Title-based key (easy to find in the bucket), short suffix prevents collisions
    const objectKey = `${folder}/${base}-${shortId}.${ext}`;

    // Cloudflare R2 once connected; AWS until then so uploads never stop.
    const signed = await signUpload(objectKey);

    return new Response(
      JSON.stringify({
        upload_url: signed.url,
        method: signed.method,
        expires_in: signed.expiresIn,
        object_key: objectKey,
        public_url: signed.publicUrl,
        storage: signed.target,
        content_type: contentType ?? "application/octet-stream",
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Unknown error";
    console.error("s3-upload-url error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
