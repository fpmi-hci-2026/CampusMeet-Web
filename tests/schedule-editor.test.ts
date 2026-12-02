import { describe, expect, it } from "vitest";
import { newSessionTimes } from "@/components/organizer/ScheduleEditor";
import { fromLocalInput } from "@/lib/datetime";

describe("newSessionTimes (BUG-05)", () => {
  it("gives a new programme item one hour from the event start", () => {
    const { start, end } = newSessionTimes({ start_time: "2027-03-04T16:00:00Z", end_time: "2027-03-04T20:00:00Z" });
    expect(fromLocalInput(start)).toBe("2027-03-04T16:00:00Z");
    expect(fromLocalInput(end)).toBe("2027-03-04T17:00:00Z");
  });

  it("never ends after the event itself", () => {
    const { start, end } = newSessionTimes({ start_time: "2027-03-04T16:00:00Z", end_time: "2027-03-04T16:30:00Z" });
    expect(fromLocalInput(end)).toBe("2027-03-04T16:30:00Z");
    expect(fromLocalInput(end) > fromLocalInput(start)).toBe(true);
  });
});
