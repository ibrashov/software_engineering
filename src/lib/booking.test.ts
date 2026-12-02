import { describe, it, expect } from "vitest";
import {
  checkAvailability,
  labelToMinutes,
  type Booking,
  type RoomState,
} from "@/lib/booking";

const NOW = 540;

function cloneBookings(bookings: Booking[]): Booking[] {
  return bookings.map((b) => ({ ...b }));
}

function makeRoom(overrides: Partial<RoomState> = {}): RoomState {
  const defaultBookings: Booking[] = [{ start: 600, end: 660 }];
  const sourceBookings = overrides.bookings ?? defaultBookings;
  return {
    name: "Library Study Room B-12",
    blocked: false,
    ...overrides,
    bookings: cloneBookings(sourceBookings),
  };
}

function snapshotBookings(bookings: Booking[]): Booking[] {
  return bookings.map((b) => ({ ...b }));
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

describe("checkAvailability", () => {
  it("T01: 660-720 => available", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 660, 720);
    expect(result.available).toBe(true);
    expect(room.bookings).toEqual(before);
  });

  it("T02: 540-570 => not available (start not later than current time)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 540, 570);
    expect(result.available).toBe(false);
    expect(result).not.toHaveProperty("reason", undefined);
    if (!result.available) {
      expect(result.reason).toBe(
        "Booking must be in the future — current time is 09:00."
      );
    }
    expect(room.bookings).toEqual(before);
  });

  it("T03: 720-720 => not available (start equals end)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 720, 720);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe("Start time must be before end time.");
    }
    expect(room.bookings).toEqual(before);
  });

  it("T04: 750-720 => not available (start after end)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 750, 720);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe("Start time must be before end time.");
    }
    expect(room.bookings).toEqual(before);
  });

  it("T05: 1380-1441 => not available (end out of day range)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 1380, 1441);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe(
        "Times must stay within the 00:00–24:00 range (0–1440 minutes)."
      );
    }
    expect(room.bookings).toEqual(before);
  });

  it("T06: 720-840 => available (exactly 120 min)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 720, 840);
    expect(result.available).toBe(true);
    expect(room.bookings).toEqual(before);
  });

  it("T07: 720-841 => not available (exceeds 120 min)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 720, 841);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toContain("Booking cannot exceed 120 minutes");
      expect(result.reason).toBe(
        "Booking cannot exceed 120 minutes (requested 121 minutes)."
      );
    }
    expect(room.bookings).toEqual(before);
  });

  it("T08: 570-600 => available (touching start endpoint)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 570, 600);
    expect(result.available).toBe(true);
    expect(room.bookings).toEqual(before);
  });

  it("T09: 630-690 => not available (overlaps middle of booking)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 630, 690);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe(
        "Requested time overlaps an existing booking (10:00–11:00). Touching endpoints are allowed."
      );
    }
    expect(room.bookings).toEqual(before);
  });

  it("T10: 570-690 => not available (overlaps existing booking)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 570, 690);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe(
        "Requested time overlaps an existing booking (10:00–11:00). Touching endpoints are allowed."
      );
    }
    expect(room.bookings).toEqual(before);
  });

  it("T11: 615-645 => not available (inside existing booking)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 615, 645);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe(
        "Requested time overlaps an existing booking (10:00–11:00). Touching endpoints are allowed."
      );
    }
    expect(room.bookings).toEqual(before);
  });

  it("T12: 600-660 => not available (exact match of booking)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 600, 660);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe(
        "Requested time overlaps an existing booking (10:00–11:00). Touching endpoints are allowed."
      );
    }
    expect(room.bookings).toEqual(before);
  });

  it("T13: 660-720 with blocked room => not available", () => {
    const room = makeRoom({ blocked: true });
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 660, 720);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe("Room is blocked.");
    }
    expect(room.bookings).toEqual(before);
  });

  it("T14: 630-690 with no bookings => available", () => {
    const room = makeRoom({ bookings: [] });
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 630, 690);
    expect(result.available).toBe(true);
    expect(room.bookings).toEqual(before);
  });

  it("T15: 720-780 with two non-overlapping bookings => available, bookings unchanged", () => {
    const room = makeRoom({
      bookings: [
        { start: 900, end: 960 },
        { start: 600, end: 660 },
      ],
    });
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 720, 780);
    expect(result.available).toBe(true);
    expect(room.bookings).toEqual(before);
    expect(room.bookings.length).toBe(2);
    expect(room.bookings[0]).toEqual({ start: 900, end: 960 });
    expect(room.bookings[1]).toEqual({ start: 600, end: 660 });
  });

  it("T16: 1439-1440 => available (last minute of the day)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 1439, 1440);
    expect(result.available).toBe(true);
    expect(room.bookings).toEqual(before);
  });

  it("T17: 720-780 overlaps second booking => not available", () => {
    const room = makeRoom({
      bookings: [
        { start: 600, end: 660 },
        { start: 750, end: 810 },
      ],
    });
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 720, 780);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe(
        "Requested time overlaps an existing booking (12:30–13:30). Touching endpoints are allowed."
      );
    }
    expect(room.bookings).toEqual(before);
  });

  it("T18: -30 to 30 => not available (negative start, out of day range)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, -30, 30);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe(
        "Times must stay within the 00:00–24:00 range (0–1440 minutes)."
      );
    }
    expect(room.bookings).toEqual(before);
  });

  it("T19: 541-600 => available (start one minute after current time)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 541, 600);
    expect(result.available).toBe(true);
    expect(room.bookings).toEqual(before);
  });

  it("T20: 420-480 => not available (start already in the past)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 420, 480);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe(
        "Booking must be in the future — current time is 09:00."
      );
    }
    expect(room.bookings).toEqual(before);
  });

  it("T21: deep-frozen fixture => checks run without mutation attempts", () => {
    const bookings = deepFreeze(cloneBookings([{ start: 600, end: 660 }]));
    const room = deepFreeze({ name: "Library Study Room B-12", blocked: false, bookings });
    expect(checkAvailability(room, NOW, 660, 720)).toEqual({ available: true });
    expect(checkAvailability(room, NOW, 630, 690)).toEqual({
      available: false,
      reason:
        "Requested time overlaps an existing booking (10:00–11:00). Touching endpoints are allowed.",
    });
    expect(room.bookings).toEqual([{ start: 600, end: 660 }]);
  });

  it("T22: NaN start => not available (nonfinite input rejected, fixtures unchanged)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, NaN, 600);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe("Start, end, and current times must be valid finite numbers.");
    }
    expect(room.bookings).toEqual(before);
  });

  it("T23: Infinity start => not available (nonfinite input rejected, fixtures unchanged)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, Infinity, 600);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe("Start, end, and current times must be valid finite numbers.");
    }
    expect(room.bookings).toEqual(before);
  });

  it("T24: -Infinity start => not available (nonfinite input rejected, fixtures unchanged)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, -Infinity, 600);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe("Start, end, and current times must be valid finite numbers.");
    }
    expect(room.bookings).toEqual(before);
  });

  it("T25: NaN end => not available (nonfinite input rejected, fixtures unchanged)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 600, NaN);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe("Start, end, and current times must be valid finite numbers.");
    }
    expect(room.bookings).toEqual(before);
  });

  it("T26: Infinity end => not available (nonfinite input rejected, fixtures unchanged)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 600, Infinity);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe("Start, end, and current times must be valid finite numbers.");
    }
    expect(room.bookings).toEqual(before);
  });

  it("T27: -Infinity end => not available (nonfinite input rejected, fixtures unchanged)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NOW, 600, -Infinity);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe("Start, end, and current times must be valid finite numbers.");
    }
    expect(room.bookings).toEqual(before);
  });

  it("T28: NaN currentTime => not available (nonfinite input rejected, fixtures unchanged)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, NaN, 660, 720);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe("Start, end, and current times must be valid finite numbers.");
    }
    expect(room.bookings).toEqual(before);
  });

  it("T29: Infinity currentTime => not available (nonfinite input rejected, fixtures unchanged)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, Infinity, 660, 720);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe("Start, end, and current times must be valid finite numbers.");
    }
    expect(room.bookings).toEqual(before);
  });

  it("T30: -Infinity currentTime => not available (nonfinite input rejected, fixtures unchanged)", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);
    const result = checkAvailability(room, -Infinity, 660, 720);
    expect(result.available).toBe(false);
    if (!result.available) {
      expect(result.reason).toBe("Start, end, and current times must be valid finite numbers.");
    }
    expect(room.bookings).toEqual(before);
  });
});

describe("Practice #13 regression suite (Issue #1 & Issue #2)", () => {
  it("T31: 0, 120, and 121-minute boundaries preserve booking data and show explicit 121-minute feedback", () => {
    const room = deepFreeze(makeRoom());

    const zeroDuration = checkAvailability(room, NOW, 660, 660);
    expect(zeroDuration).toEqual({
      available: false,
      reason: "Start time must be before end time.",
    });

    const exactCap = checkAvailability(room, NOW, 660, 780);
    expect(exactCap).toEqual({ available: true });

    const overCap121 = checkAvailability(room, NOW, 660, 781);
    expect(overCap121).toEqual({
      available: false,
      reason: "Booking cannot exceed 120 minutes (requested 121 minutes).",
    });

    expect(room.bookings).toEqual([{ start: 600, end: 660 }]);
  });

  it("T32: duration feedback reports exact requested minutes for UI quarter-hour selection (135 min) and preserves overlap/blocked/adjacent behavior", () => {
    const room = makeRoom();
    const before = snapshotBookings(room.bookings);

    const overCap135 = checkAvailability(
      room,
      NOW,
      labelToMinutes("11:00"),
      labelToMinutes("13:15")
    );
    expect(overCap135).toEqual({
      available: false,
      reason: "Booking cannot exceed 120 minutes (requested 135 minutes).",
    });

    expect(checkAvailability(room, NOW, 630, 690)).toEqual({
      available: false,
      reason:
        "Requested time overlaps an existing booking (10:00–11:00). Touching endpoints are allowed.",
    });
    expect(checkAvailability(room, NOW, 660, 720)).toEqual({ available: true });
    expect(
      checkAvailability(makeRoom({ blocked: true }), NOW, 660, 720)
    ).toEqual({
      available: false,
      reason: "Room is blocked.",
    });
    expect(room.bookings).toEqual(before);
  });
});
