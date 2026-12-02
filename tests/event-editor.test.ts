import { describe, expect, it } from "vitest";
import { placeServerErrors } from "@/components/organizer/EventEditor";

describe("placeServerErrors (BUG-03)", () => {
  it("keeps errors of fields that have an inline message", () => {
    expect(placeServerErrors({ title: "Слишком коротко", capacity_limit: "Мало" })).toEqual({ title: "Слишком коротко", capacity_limit: "Мало" });
  });

  it("translates the tags limit into a readable message", () => {
    expect(placeServerErrors({ tags: "List should have at most 10 items after validation, not 11" })).toEqual({ tags: "Не больше 10 тем" });
  });

  it("shows errors of fields without an inline slot above the form instead of dropping them", () => {
    expect(placeServerErrors({ venue_id: "Площадка не найдена", cover: "Неизвестная обложка" })).toEqual({
      form: "Проверьте данные: Площадка не найдена; Неизвестная обложка",
    });
  });
});
