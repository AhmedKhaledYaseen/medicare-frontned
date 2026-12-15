import { describe, expect, test } from "vitest";
import { parsePositiveId } from "../ids";

describe("parsePositiveId", () => {
  test("parses positive integer strings and rejects zero, negative, trailing chars, decimals, or whitespace", () => {
    expect(parsePositiveId("1")).toBe(1);
    expect(parsePositiveId("42")).toBe(42);
    expect(parsePositiveId("0")).toBeNull();
    expect(parsePositiveId("-5")).toBeNull();
    expect(parsePositiveId("1abc")).toBeNull();
    expect(parsePositiveId("1.5")).toBeNull();
    expect(parsePositiveId("")).toBeNull();
    expect(parsePositiveId(" 5 ")).toBeNull();
  });
});
