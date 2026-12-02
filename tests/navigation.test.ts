import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/navigation";

describe("safeNext (BUG-02: open redirect)", () => {
  it.each([
    ["/tickets", "/tickets"],
    ["/events/ev-1?tab=schedule#top", "/events/ev-1?tab=schedule#top"],
    ["/organizer/events/ev-1", "/organizer/events/ev-1"],
  ])("keeps internal path %s", (input, expected) => {
    expect(safeNext(input)).toBe(expected);
  });

  it.each([
    [null],
    [undefined],
    [""],
    ["tickets"],
    ["https://evil.example"],
    ["//evil.example"],
    ["/\\evil.example"],
    ["/\t/evil.example"],
    ["/\n/evil.example"],
    ["javascript:alert(1)"],
  ])("falls back to / for %j", (input) => {
    expect(safeNext(input)).toBe("/");
  });
});
