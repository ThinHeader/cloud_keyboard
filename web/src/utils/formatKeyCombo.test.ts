import { describe, expect, it } from "vitest";
import { formatKeyCombo } from "./formatKeyCombo";

describe("formatKeyCombo", () => {
  it("formats single key", () => {
    expect(formatKeyCombo("KeyA", [])).toBe("KeyA");
  });

  it("formats modifier combination", () => {
    expect(formatKeyCombo("KeyC", ["ControlLeft"])).toBe("ControlLeft + KeyC");
  });
});
