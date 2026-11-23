import { labelToMinutes } from "./booking";
import type { ExplanationInputContract } from "./explanationService";

/**
 * Focused Adapter interface decoupling explanation transport (Supabase Edge HTTP)
 * from validation and deterministic fallback orchestration in mockExplanation.ts.
 */
export interface ExplanationAdapter {
  requestExplanation(
    input: ExplanationInputContract,
    timeoutMs: number
  ): Promise<unknown>;
}

export interface SupabaseEdgeAdapterConfig {
  supabaseUrl: unknown;
  supabaseAnonKey: unknown;
  fetchImpl?: typeof fetch;
}

export interface ResolvedEdgeEndpoint {
  endpoint: string;
  anonKey: string;
}

/**
 * Validates and normalizes Supabase Edge Function configuration (Mitigation M1 / R-01).
 * Fails closed (returns null) when either value is missing, blank, non-HTTP(S),
 * contains embedded URL credentials, or cannot be parsed as a valid URL.
 */
export function resolveEdgeEndpoint(
  supabaseUrl: unknown,
  supabaseAnonKey: unknown
): ResolvedEdgeEndpoint | null {
  if (typeof supabaseUrl !== "string" || typeof supabaseAnonKey !== "string") {
    return null;
  }

  const trimmedUrl = supabaseUrl.trim();
  const trimmedKey = supabaseAnonKey.trim();
  if (trimmedUrl.length === 0 || trimmedKey.length === 0) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmedUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }

  if (parsed.username !== "" || parsed.password !== "") {
    return null;
  }

  const normalizedPath = parsed.pathname.replace(/\/+$/, "");
  const baseUrl = `${parsed.origin}${normalizedPath}`;
  return {
    endpoint: `${baseUrl}/functions/v1/explain-availability`,
    anonKey: trimmedKey,
  };
}

export function buildEdgeWirePayload(input: ExplanationInputContract) {
  const startMin = labelToMinutes(input.startTime);
  const endMin = labelToMinutes(input.endTime);
  const durationMinutes = Math.max(0, endMin - startMin);

  return {
    available: input.isAvailable,
    reason: input.reasonMessage ?? null,
    roomName: input.roomLabel,
    startLabel: input.startTime,
    endLabel: input.endTime,
    durationMinutes,
    roomLabel: input.roomLabel,
    startTime: input.startTime,
    endTime: input.endTime,
    isAvailable: input.isAvailable,
    reasonCode: input.reasonCode,
  };
}

export function createSupabaseEdgeAdapter(
  config: SupabaseEdgeAdapterConfig
): ExplanationAdapter | null {
  const resolved = resolveEdgeEndpoint(
    config.supabaseUrl,
    config.supabaseAnonKey
  );
  if (!resolved) {
    return null;
  }

  return {
    async requestExplanation(
      input: ExplanationInputContract,
      timeoutMs: number
    ): Promise<unknown> {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      const doFetch = config.fetchImpl ?? fetch;

      try {
        const response = await doFetch(resolved.endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${resolved.anonKey}`,
            apikey: resolved.anonKey,
          },
          body: JSON.stringify(buildEdgeWirePayload(input)),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        // Timeout guard stays active through JSON body parsing.
        return await response.json();
      } finally {
        clearTimeout(timeoutId);
      }
    },
  };
}
