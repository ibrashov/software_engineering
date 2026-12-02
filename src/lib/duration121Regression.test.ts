import { describe, it, expect } from "vitest";
import {
  MAX_BOOKING_MINUTES,
  checkAvailability,
  type Booking,
  type RoomState,
} from "@/lib/booking";
import {
  buildAuthoritativeFacts,
  getAvailabilityExplanation,
} from "@/lib/explanationService";

const NOW = 540; // 09:00 fixed demo clock

function makeFictionalRoom(overrides: Partial<RoomState> = {}): RoomState {
  const bookings: Booking[] = [{ start: 600, end: 660 }]; // 10:00-11:00
  return {
    name: "Library Study Room B-12",
    blocked: false,
    ...overrides,
    bookings: (overrides.bookings ?? bookings).map((b) => ({ ...b })),
  };
}

describe("Issue #2 — Dedicated 121-Minute Regression & Explanation Parity", () => {
  it("R121-01: 120 minutes is accepted while 121 minutes is rejected with exact duration feedback", () => {
    const room = makeFictionalRoom();
    const snapshot = room.bookings.map((b) => ({ ...b }));

    const atCap = checkAvailability(room, NOW, 660, 660 + MAX_BOOKING_MINUTES);
    expect(atCap).toEqual({ available: true });

    const overByOne = checkAvailability(
      room,
      NOW,
      660,
      660 + MAX_BOOKING_MINUTES + 1
    );
    expect(overByOne).toEqual({
      available: false,
      reason: "Booking cannot exceed 120 minutes (requested 121 minutes).",
    });

    expect(room.bookings).toEqual(snapshot);
  });

  it("R121-02: 121-minute authoritative facts map to EXCEEDS_DURATION and valid Mock AI explanation", async () => {
    const room = makeFictionalRoom();
    const { result, contract } = buildAuthoritativeFacts(room, NOW, 660, 781);

    expect(result.available).toBe(false);
    expect(contract.isAvailable).toBe(false);
    expect(contract.reasonCode).toBe("EXCEEDS_DURATION");
    expect(contract.reasonMessage).toBe(
      "Booking cannot exceed 120 minutes (requested 121 minutes)."
    );

    const explanation = await getAvailabilityExplanation(contract);
    expect(explanation.explanation).toContain("at most 120 minutes");
    expect(explanation.explanation).toContain("121 minutes");
  });
});
