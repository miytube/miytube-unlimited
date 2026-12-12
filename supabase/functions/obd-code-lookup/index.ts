import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { GatewayError, streamResponse } from "npm:@lovable.dev/ai-gateway@0.2.1";
import type {} from "../_shared/ai-gateway/models.d.ts";
import { z } from "npm:zod@3";
import { GENERIC_VEHICLE, OBD_SEVERITIES, isValidObdCode, normalizeObdCode, obdVehicleSlug, slugPart } from "../_shared/obdCodes.ts";

/**
 * Writes the report for a check-engine code once and saves it, so every later visitor reads the saved copy.
 * A vehicle is accepted only when NHTSA lists that model for that year, which keeps the set of reports finite.
 */
const MODEL = "openai/gpt-5.4-mini";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const Body = z.object({
  code: z.string().min(5).max(8),
  year: z.number().int().min(1990).max(2027).optional(),
  make: z.string().trim().min(1).max(40).regex(/^[\p{L}\p{N} .&'-]+$/u).optional(),
  modelSlug: z.string().min(1).max(60).regex(/^[a-z0-9-]+$/).optional(),
});

const text = (max: number) => z.string().trim().min(1).max(max);
const Report = z.object({
  title: text(200),
  severity: z.enum(OBD_SEVERITIES),
  requires_certified_shop: z.boolean(),
  shop_verdict_reason: text(700),
  diy_difficulty: z.number().int().min(1).max(10),
  repair_component: text(60),
  common_causes: z.array(z.object({ cause: text(200), parts: z.string().trim().max(200) })).min(1).max(6),
  estimated_diy_cost: text(60),
  estimated_shop_cost: text(60),
  steps: z.array(text(400)).min(2).max(10),
});

const string = { type: "string" } as const;
const REPORT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["title", "severity", "requires_certified_shop", "shop_verdict_reason", "diy_difficulty", "repair_component", "common_causes", "estimated_diy_cost", "estimated_shop_cost", "steps"],
  properties: {
    title: string,
    severity: { type: "string", enum: [...OBD_SEVERITIES] },
    requires_certified_shop: { type: "boolean" },
    shop_verdict_reason: string,
    diy_difficulty: { type: "integer" },
    repair_component: string,
    common_causes: {
      type: "array",
      items: { type: "object", additionalProperties: false, required: ["cause", "parts"], properties: { cause: string, parts: string } },
    },
    estimated_diy_cost: string,
    estimated_shop_cost: string,
    steps: { type: "array", items: string },
  },
};

const INSTRUCTIONS = `You are a master automotive technician writing a short, practical report on one OBD-II trouble code for a car owner.
Fields:
- title: the standard definition of the code, e.g. "Catalyst System Efficiency Below Threshold (Bank 1)".
- severity: "Low" when the car is safe to keep driving, "Moderate" when it drives but needs service soon, "Critical" when the driver should stop driving to avoid damage or danger.
- requires_certified_shop: true when a correct fix usually needs shop-level diagnostics, programming, calibration or special tools.
- shop_verdict_reason: two or three sentences on whether a home mechanic can fix it or it needs a shop, and why.
- diy_difficulty: 1 (anyone) to 10 (professional only).
- repair_component: the main part involved, two or three plain words, e.g. "catalytic converter".
- common_causes: the 3 to 5 most likely causes, most likely first; "parts" names the part or tool needed, or is empty.
- estimated_diy_cost and estimated_shop_cost: typical US price ranges such as "$20 - $150".
- steps: 4 to 8 short steps to diagnose and fix it, cheapest checks first.
Rules: plain English, no markdown. Never invent a definition. If the code is manufacturer-specific and no vehicle is given, say so in the title and describe its most common meaning. If you do not know the code, title it "Undefined or manufacturer-specific code" and tell the owner to read it with the maker's scan tool.`;

interface NhtsaModel { Make_Name?: string; Model_Name?: string }

/** The model's real name when NHTSA lists it for that make and year; null when it does not. */
async function resolveModel(year: number, make: string, modelSlug: string): Promise<string | null> {
  const lists = await Promise.all(["car", "mpv", "truck"].map(async (type) => {
    const url = `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(make)}/modelyear/${year}/vehicletype/${type}?format=json`;
    const response = await fetch(url);
    const body = await response.json().catch(() => null);
    if (!body) throw new Error(`NHTSA model list failed (${response.status})`);
    return (body.Results ?? []) as NhtsaModel[];
  }));
  const match = lists.flat().find((row) => slugPart(row.Model_Name ?? "") === modelSlug && slugPart(row.Make_Name ?? "") === slugPart(make));
  return match?.Model_Name?.trim() || null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "That request is not valid.", fields: parsed.error.flatten().fieldErrors }, 400);
  const { year, make, modelSlug } = parsed.data;
  const code = normalizeObdCode(parsed.data.code);
  if (!isValidObdCode(code)) return json({ error: "A trouble code is a letter (P, B, C or U) followed by four characters, like P0420." }, 400);
  const vehicleParts = [year, make, modelSlug].filter((part) => part !== undefined).length;
  if (vehicleParts !== 0 && vehicleParts !== 3) return json({ error: "Send the year, make and model together, or none of them." }, 400);

  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const hasVehicle = vehicleParts === 3;
    const vehicleSlug = hasVehicle ? `${year}-${slugPart(make!)}-${modelSlug}` : GENERIC_VEHICLE;
    const saved = () => admin.from("obd_codes_cache").select("*").eq("code", code).eq("vehicle_slug", vehicleSlug).maybeSingle();

    const existing = await saved();
    if (existing.error) throw existing.error;
    if (existing.data) return json({ report: existing.data, cached: true });

    let vehicleLabel: string | null = null;
    if (hasVehicle) {
      let modelName: string | null;
      try {
        modelName = await resolveModel(year!, make!, modelSlug!);
      } catch (error) {
        console.error("obd-code-lookup: NHTSA check failed", error);
        return json({ error: "We could not confirm that vehicle with NHTSA just now. Try again, or look the code up without a vehicle." }, 503);
      }
      if (!modelName || obdVehicleSlug(year!, make!, modelName) !== vehicleSlug) {
        return json({ error: "NHTSA does not list that vehicle. Pick it from the year, make and model lists." }, 404);
      }
      vehicleLabel = `${year} ${make} ${modelName}`;
    }

    const stream = await streamResponse({
      model: MODEL,
      instructions: INSTRUCTIONS,
      input: [{ role: "user", content: `Trouble code: ${code}\nVehicle: ${vehicleLabel ?? "not given (write for most cars)"}` }],
      text: { format: { type: "json_schema", name: "obd_code_report", schema: REPORT_SCHEMA, strict: true } },
    });
    let output = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") output += event.delta;
    }

    let candidate: unknown = null;
    try { candidate = JSON.parse(output); } catch { /* handled below */ }
    const report = Report.safeParse(candidate);
    if (!report.success) {
      console.error("obd-code-lookup: unusable report", code, report.error.flatten().fieldErrors);
      return json({ error: "The report for that code could not be written. Please try again." }, 502);
    }

    const { steps, ...fields } = report.data;
    const inserted = await admin.from("obd_codes_cache").upsert({
      ...fields,
      code,
      vehicle_slug: vehicleSlug,
      vehicle_label: vehicleLabel,
      diagnostic_steps_markdown: steps.map((step, index) => `${index + 1}. ${step.replace(/\s+/g, " ")}`).join("\n"),
      miytube_search_tag: code,
    }, { onConflict: "code,vehicle_slug", ignoreDuplicates: true });
    if (inserted.error) throw inserted.error;

    const fresh = await saved();
    if (fresh.error || !fresh.data) throw fresh.error ?? new Error("Saved report not found");
    return json({ report: fresh.data, cached: false });
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("obd-code-lookup: gateway error", error.code, error.httpStatus, error.ids);
      if (error.httpStatus === 402) return json({ error: "New code reports are paused for now. Saved reports still open." }, 402);
      if (error.httpStatus === 429) return json({ error: "Too many new lookups right now. Try again in a minute." }, 429);
      return json({ error: "The report for that code could not be written. Please try again." }, 502);
    }
    console.error("obd-code-lookup failed", error);
    return json({ error: "Something went wrong looking up that code." }, 500);
  }
});
