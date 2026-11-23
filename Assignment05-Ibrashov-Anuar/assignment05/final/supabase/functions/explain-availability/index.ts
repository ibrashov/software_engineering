import { explainMock } from "../_shared/explainMock.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const MAX_BODY_BYTES = 4096;
const MAX_BOOKING_MINUTES = 120;

interface ExplainRequest {
  available: boolean;
  reason: string | null;
  roomName: string;
  startLabel: string;
  endLabel: string;
  durationMinutes: number;
}

const timeLabel = /^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/;

function minutes(label: string): number {
  const [hours, mins] = label.split(":").map(Number);
  return hours * 60 + mins;
}

function sanitizeControlChars(value: string): string {
  let out = "";
  let prevWhitespace = false;

  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code === 0x09 || code === 0x0a || code === 0x0d) {
      if (!prevWhitespace) {
        out += " ";
        prevWhitespace = true;
      }
    } else if (code < 0x20 || code === 0x7f) {
      // Drop non-printable ASCII control characters
    } else {
      out += value[i];
      prevWhitespace = false;
    }
  }

  return out.trim();
}

function normalizeRequest(body: unknown): ExplainRequest | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return null;

  const raw = body as Record<string, unknown>;
  const available = raw.available ?? raw.isAvailable;
  const room = raw.roomName ?? raw.roomLabel;
  const startLabel = raw.startLabel ?? raw.startTime;
  const endLabel = raw.endLabel ?? raw.endTime;
  const rawReason = ("reason" in raw ? raw.reason : raw.reasonMessage) ?? null;
  if (
    typeof available !== "boolean" ||
    typeof room !== "string" || room.length > 100 ||
    typeof startLabel !== "string" || !timeLabel.test(startLabel) ||
    typeof endLabel !== "string" || !timeLabel.test(endLabel) ||
    (rawReason !== null && (typeof rawReason !== "string" || rawReason.length > 300))
  ) return null;

  const roomName = sanitizeControlChars(room);
  const reason = rawReason === null ? null : sanitizeControlChars(rawReason);
  const durationMinutes = Math.max(0, minutes(endLabel) - minutes(startLabel));
  if (
    !roomName ||
    ("durationMinutes" in raw && raw.durationMinutes !== durationMinutes) ||
    (available && (reason !== null || durationMinutes === 0 || durationMinutes > MAX_BOOKING_MINUTES))
  ) return null;

  return { available, reason, roomName, startLabel, endLabel, durationMinutes };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  try {
    const contentLengthHeader = req.headers.get("content-length");
    if (contentLengthHeader !== null) {
      const declaredBytes = Number(contentLengthHeader);
      if (Number.isFinite(declaredBytes) && declaredBytes > MAX_BODY_BYTES) {
        return new Response(
          JSON.stringify({ error: `Request body exceeds ${MAX_BODY_BYTES}-byte limit.` }),
          { status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
    }

    const rawText = await req.text();
    if (new TextEncoder().encode(rawText).length > MAX_BODY_BYTES) {
      return new Response(
        JSON.stringify({ error: `Request body exceeds ${MAX_BODY_BYTES}-byte limit.` }),
        { status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    let body: unknown;
    try {
      body = JSON.parse(rawText);
    } catch {
      return new Response(
        JSON.stringify({ error: "Request body must be valid JSON." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const reqFacts = normalizeRequest(body);
    if (!reqFacts) {
      return new Response(
        JSON.stringify({ error: "Invalid request body: expected availability facts." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const explanation = explainMock(reqFacts);
    return new Response(
      JSON.stringify({ explanation, source: "mock-ai" as const }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("explain-availability error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
