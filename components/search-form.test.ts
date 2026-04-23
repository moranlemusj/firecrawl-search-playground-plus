import { describe, expect, test } from "vitest";
import {
  isoToMdy,
  mdyToIso,
  selectValueToTimeFilter,
  timeFilterToSelectValue,
} from "./search-form";

describe("isoToMdy / mdyToIso round-trip", () => {
  test("ISO → MDY", () => {
    expect(isoToMdy("2024-01-15")).toBe("01/15/2024");
  });
  test("MDY → ISO", () => {
    expect(mdyToIso("01/15/2024")).toBe("2024-01-15");
  });
  test("round-trip preserves value", () => {
    expect(mdyToIso(isoToMdy("2026-12-31"))).toBe("2026-12-31");
    expect(isoToMdy(mdyToIso("03/07/2026"))).toBe("03/07/2026");
  });
  test("empty string stays empty", () => {
    expect(isoToMdy("")).toBe("");
    expect(mdyToIso("")).toBe("");
  });
  test("malformed input returns empty (no silent coercion)", () => {
    expect(isoToMdy("not-a-date")).toBe("");
    expect(mdyToIso("bogus")).toBe("");
  });
});

describe("timeFilterToSelectValue", () => {
  test("any → 'any'", () => {
    expect(timeFilterToSelectValue({ kind: "any" })).toBe("any");
  });
  test("preset → its value", () => {
    expect(timeFilterToSelectValue({ kind: "preset", value: "w" })).toBe("w");
    expect(timeFilterToSelectValue({ kind: "preset", value: "y" })).toBe("y");
  });
  test("custom → 'custom'", () => {
    expect(
      timeFilterToSelectValue({ kind: "custom", from: "", to: "" }),
    ).toBe("custom");
  });
});

describe("selectValueToTimeFilter", () => {
  test("'any' → any kind", () => {
    expect(selectValueToTimeFilter("any", { kind: "any" })).toEqual({
      kind: "any",
    });
  });
  test("preset letter → preset kind", () => {
    expect(selectValueToTimeFilter("w", { kind: "any" })).toEqual({
      kind: "preset",
      value: "w",
    });
  });
  test("'custom' from non-custom initializes empty range", () => {
    expect(selectValueToTimeFilter("custom", { kind: "any" })).toEqual({
      kind: "custom",
      from: "",
      to: "",
    });
  });
  test("'custom' from existing custom preserves the dates", () => {
    const current = { kind: "custom", from: "01/01/2024", to: "12/31/2024" } as const;
    expect(selectValueToTimeFilter("custom", current)).toEqual(current);
  });
});
