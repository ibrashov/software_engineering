import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchMockExplanation, type MockAvailabilityFacts } from "./mockExplanation";
import {
  createSupabaseEdgeAdapter,
  resolveEdgeEndpoint,
  type ExplanationAdapter,
} from "./explanationAdapter";
import { explainMock } from "./mockExplain";

afterEach(() => vi.unstubAllEnvs());
afterEach(() => vi.unstubAllGlobals());

const AVAILABLE_FACTS: MockAvailabilityFacts = {
  available: true,
  reason: null,
  roomName: "Library Study Room B-12",
  startLabel: "11:00",
  endLabel: "12:00",
  durationMinutes: 60,
};

it("falls back when the adapter adds an unsupported detail to an available result", async () => {
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.invalid");
  vi.stubEnv("VITE_SUPABASE_ANON_KEY", "demo");
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({
    explanation: "Library Study Room B-12 is free from 11:00 to 12:00. The room has a projector.",
    source: "mock-ai",
  })));

  const result = await fetchMockExplanation(AVAILABLE_FACTS);

  expect(result).toMatchObject({ ok: true, source: "deterministic-fallback" });
});

describe("resolveEdgeEndpoint (Mitigation M1 / R-01)", () => {
  it("normalizes trailing slashes and whitespace on valid HTTP(S) URLs", () => {
    expect(
      resolveEdgeEndpoint("  https://demo.supabase.co///  ", "  public-anon-key  ")
    ).toEqual({
      endpoint: "https://demo.supabase.co/functions/v1/explain-availability",
      anonKey: "public-anon-key",
    });
  });

  it("returns null for blank, whitespace, relative, non-HTTP(S), or credentialed URLs", () => {
    expect(resolveEdgeEndpoint("", "demo")).toBeNull();
    expect(resolveEdgeEndpoint("   ", "demo")).toBeNull();
    expect(resolveEdgeEndpoint("https://demo.supabase.co", "   ")).toBeNull();
    expect(resolveEdgeEndpoint("/relative/path", "demo")).toBeNull();
    expect(resolveEdgeEndpoint("javascript:alert(1)", "demo")).toBeNull();
    expect(resolveEdgeEndpoint("https://user:pass@demo.supabase.co", "demo")).toBeNull();
  });
});

describe("fetchMockExplanation client & ExplanationAdapter behavior", () => {
  it("fails closed to deterministic fallback with zero fetch calls when env vars are blank", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "   ");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "demo");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const result = await fetchMockExplanation(AVAILABLE_FACTS);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result).toEqual({
      ok: true,
      explanation: explainMock(AVAILABLE_FACTS),
      source: "deterministic-fallback",
    });
  });

  it("fails closed to deterministic fallback with zero fetch calls when URL scheme is invalid", async () => {
    vi.stubEnv("VITE_SUPABASE_URL", "ftp://example.invalid");
    vi.stubEnv("VITE_SUPABASE_ANON_KEY", "demo");
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const result = await fetchMockExplanation(AVAILABLE_FACTS);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result).toMatchObject({ ok: true, source: "deterministic-fallback" });
  });

  it("returns mock-ai when injected adapter returns exact approved explanation", async () => {
    const adapter: ExplanationAdapter = {
      requestExplanation: vi.fn(async () => ({
        explanation: explainMock(AVAILABLE_FACTS),
        source: "mock-ai",
      })),
    };

    const result = await fetchMockExplanation(AVAILABLE_FACTS, adapter);

    expect(result).toEqual({
      ok: true,
      explanation: explainMock(AVAILABLE_FACTS),
      source: "mock-ai",
    });
  });

  it("falls back deterministically when HTTP adapter receives HTTP 500", async () => {
    const fetchMock = vi.fn<typeof fetch>(
      async () => new Response("Internal Error", { status: 500 })
    );
    const adapter = createSupabaseEdgeAdapter({
      supabaseUrl: "https://example.invalid/",
      supabaseAnonKey: "demo",
      fetchImpl: fetchMock,
    });

    const result = await fetchMockExplanation(AVAILABLE_FACTS, adapter);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://example.invalid/functions/v1/explain-availability"
    );
    expect(result).toMatchObject({ ok: true, source: "deterministic-fallback" });
  });

  it("falls back deterministically when adapter returns malformed response body", async () => {
    const adapter: ExplanationAdapter = {
      requestExplanation: vi.fn(async () => ({ unexpected: true })),
    };

    const result = await fetchMockExplanation(AVAILABLE_FACTS, adapter);

    expect(result).toMatchObject({ ok: true, source: "deterministic-fallback" });
  });

  it("falls back deterministically when adapter rejects due to network or timeout error", async () => {
    const adapter: ExplanationAdapter = {
      requestExplanation: vi.fn(async () => {
        throw new Error("Request timed out");
      }),
    };

    const result = await fetchMockExplanation(AVAILABLE_FACTS, adapter);

    expect(result).toMatchObject({ ok: true, source: "deterministic-fallback" });
  });

  it("rejects semantically inconsistent facts without invoking the adapter", async () => {
    const adapter: ExplanationAdapter = {
      requestExplanation: vi.fn(),
    };

    const result = await fetchMockExplanation(
      {
        ...AVAILABLE_FACTS,
        available: true,
        startLabel: "10:00",
        endLabel: "15:00",
        durationMinutes: 300,
      },
      adapter
    );

    expect(adapter.requestExplanation).not.toHaveBeenCalled();
    expect(result.ok).toBe(false);
  });
});
