import { describe, expect, it } from "vitest";
import { mapFormulaSourcesByIndex } from "../src/formula-index-mapper";
import { parseMarkdownFormulas } from "../src/formula-parser";

describe("mapFormulaSourcesByIndex", () => {
  it("maps each rendered formula to its source by order", () => {
    const first = document.createElement("span");
    const second = document.createElement("span");
    const formulas = parseMarkdownFormulas("text $x$ and $$y$$ end");

    const map = mapFormulaSourcesByIndex([first, second], formulas);

    expect(map.get(first)).toBe("$x$");
    expect(map.get(second)).toBe("$$y$$");
  });

  it("returns an empty map when counts do not match", () => {
    const only = document.createElement("span");
    const formulas = parseMarkdownFormulas("$x$ and $y$");

    const map = mapFormulaSourcesByIndex([only], formulas);

    expect(map.get(only)).toBeUndefined();
  });

  it("returns an empty map when there are no rendered formulas", () => {
    const formulas = parseMarkdownFormulas("$x$");

    const map = mapFormulaSourcesByIndex([], formulas);

    expect(map).toBeInstanceOf(WeakMap);
  });
});
