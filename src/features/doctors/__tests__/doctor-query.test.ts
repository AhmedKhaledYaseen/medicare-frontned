import { describe, expect, test } from "vitest";
import { buildDoctorQueryString } from "../query";

describe("buildDoctorQueryString", () => {
  test("serializes defined non-empty filter params and omits blank values", () => {
    expect(buildDoctorQueryString({})).toBe("");
    expect(
      buildDoctorQueryString({
        specialization: "Cardiology",
        search: "  ",
        page: 2,
        pageSize: 12,
      })
    ).toBe("?specialization=Cardiology&page=2&pageSize=12");
  });
});
