import { describe, expect, it } from "vitest";
import { availability, groupByMonth, plural, seatsText, slugify, timeRange } from "@/lib/format";

const base = { status: "registration_open" as const, capacity_limit: 50, waitlist_enabled: true };

describe("availability", () => {
  it("classifies seat states", () => {
    expect(availability({ ...base, free_spots: 30 })).toBe("open");
    expect(availability({ ...base, free_spots: 4 })).toBe("few");
    expect(availability({ ...base, free_spots: 0 })).toBe("waitlist");
    expect(availability({ ...base, free_spots: 0, waitlist_enabled: false })).toBe("full");
    expect(availability({ ...base, status: "registration_closed", free_spots: 10 })).toBe("closed");
  });

  it("renders seats text with Russian plurals", () => {
    expect(seatsText({ ...base, free_spots: 1 })).toBe("1 место из 50");
    expect(seatsText({ ...base, free_spots: 22 })).toBe("22 места из 50");
    expect(seatsText({ ...base, free_spots: 11 })).toBe("11 мест из 50");
    expect(seatsText({ ...base, free_spots: 0 })).toMatch(/лист ожидания/);
  });
});

describe("helpers", () => {
  it("plural", () => {
    expect([1, 2, 5, 11, 21, 104].map((n) => plural(n, ["билет", "билета", "билетов"]))).toEqual(["билет", "билета", "билетов", "билетов", "билет", "билета"]);
  });

  it("slugify transliterates Cyrillic", () => {
    expect(slugify("День карьеры ФПМИ 2027")).toBe("den-karery-fpmi-2027");
    expect(slugify("  AI & Web!  ")).toBe("ai-web");
  });

  it("timeRange in Minsk time", () => {
    expect(timeRange("2026-12-12T11:00:00Z", "2026-12-12T15:00:00Z")).toBe("14:00–18:00");
  });

  it("groups by month preserving order", () => {
    const groups = groupByMonth([{ start_time: "2026-12-05T09:00:00Z" }, { start_time: "2026-12-12T09:00:00Z" }, { start_time: "2027-01-22T15:00:00Z" }]);
    expect(groups.map((g) => [g.label, g.items.length])).toEqual([["Декабрь 2026", 2], ["Январь 2027", 1]]);
  });
});
