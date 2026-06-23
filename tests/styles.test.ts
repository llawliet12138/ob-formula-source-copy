import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("plugin styles", () => {
  it("does not add hover reactions or selected borders to formulas", () => {
    const styles = readFileSync("styles.css", "utf8");

    expect(styles).not.toContain(".formula-source-copy-math:hover");
    expect(styles).not.toContain("cursor:");
    expect(styles).not.toContain("outline:");
  });
});
