import {
  deriveReasonCode,
  buildDeterministicFallback,
  validateExplanationInput,
  validateExplanationOutput,
  DEFAULT_TIMEOUT_MS,
  type ExplanationInputContract,
} from "./explanationService";
import {
  createSupabaseEdgeAdapter,
  type ExplanationAdapter,
} from "./explanationAdapter";

export type { ExplanationAdapter } from "./explanationAdapter";

export interface MockAvailabilityFacts {
  available: boolean;
  reason: string | null;
  roomName: string;
  startLabel: string;
  endLabel: string;
  durationMinutes: number;
}

export type MockExplanation =
  | { ok: true; explanation: string; source: "mock-ai" | "deterministic-fallback" }
  | { ok: false; error: string };

function isExplanationBody(
  value: unknown
): value is { explanation: string; source: string } {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.explanation === "string" &&
    v.explanation.length > 0 &&
    v.source === "mock-ai"
  );
}

function deterministicFallbackResult(
  sanitized: ExplanationInputContract
): MockExplanation {
  return {
    ok: true,
    explanation: buildDeterministicFallback(sanitized),
    source: "deterministic-fallback",
  };
}

export async function fetchMockExplanation(
  facts: MockAvailabilityFacts,
  adapter?: ExplanationAdapter | null
): Promise<MockExplanation> {
  const contract: ExplanationInputContract = {
    roomLabel: facts.roomName,
    startTime: facts.startLabel,
    endTime: facts.endLabel,
    isAvailable: facts.available,
    reasonCode: deriveReasonCode(facts.available, facts.reason),
    reasonMessage: facts.reason,
  };

  const inputCheck = validateExplanationInput(contract);
  if (!inputCheck.valid || !inputCheck.sanitized) {
    return {
      ok: false,
      error: inputCheck.error ?? "Invalid input parameters.",
    };
  }

  const sanitized = inputCheck.sanitized;
  const resolvedAdapter =
    adapter !== undefined
      ? adapter
      : createSupabaseEdgeAdapter({
          supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
          supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
        });

  if (!resolvedAdapter) {
    return deterministicFallbackResult(sanitized);
  }

  try {
    const body = await resolvedAdapter.requestExplanation(
      sanitized,
      DEFAULT_TIMEOUT_MS
    );

    if (!isExplanationBody(body)) {
      return deterministicFallbackResult(sanitized);
    }

    const outputCheck = validateExplanationOutput(
      body.explanation,
      sanitized.isAvailable
    );

    if (
      !outputCheck.valid ||
      outputCheck.explanation !== buildDeterministicFallback(sanitized)
    ) {
      return deterministicFallbackResult(sanitized);
    }

    return {
      ok: true,
      explanation: outputCheck.explanation,
      source: "mock-ai",
    };
  } catch {
    return deterministicFallbackResult(sanitized);
  }
}
