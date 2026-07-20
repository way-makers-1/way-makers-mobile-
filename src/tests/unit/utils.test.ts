import { describe, it, expect } from "vitest";
import { cn } from "../../lib/utils/cn";

describe("Utility cn Function tests", () => {
  it("should merge strings successfully", () => {
    const result = cn("class-a", "class-b");
    expect(result).toBe("class-a class-b");
  });

  it("should ignore falsy values", () => {
    const result = cn("class-a", null, undefined, false, "class-b");
    expect(result).toBe("class-a class-b");
  });

  it("should handle object condition toggles", () => {
    const result = cn("class-a", { "class-active": true, "class-hidden": false });
    expect(result).toBe("class-a class-active");
  });
});
