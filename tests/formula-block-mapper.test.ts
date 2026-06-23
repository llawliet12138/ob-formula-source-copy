import { describe, expect, it } from "vitest";
import { DATA_SOURCE } from "../src/formula-dom";
import { decorateFormulaBlockFromSection } from "../src/formula-block-mapper";
import type { FormulaToken } from "../src/formula-parser";

describe("decorateFormulaBlockFromSection", () => {
  it("maps formulas within the closest markdown block", () => {
    const block = document.createElement("div");
    block.classList.add("el-p");
    const formulaA = createMathElement();
    const formulaB = createMathElement();
    block.append(formulaA, formulaB);

    const child = document.createElement("span");
    formulaB.append(child);

    expect(decorateFormulaBlockFromSection(child, [createToken("$x$"), createToken("$y$")])).toEqual({
      decorated: 2,
      matched: true
    });
    expect(formulaA.dataset[DATA_SOURCE]).toBe("$x$");
    expect(formulaB.dataset[DATA_SOURCE]).toBe("$y$");
  });

  it("does not map when block formula count differs from section formula count", () => {
    const block = document.createElement("div");
    block.classList.add("el-p");
    const formula = createMathElement();
    block.append(formula);

    expect(decorateFormulaBlockFromSection(formula, [createToken("$x$"), createToken("$y$")])).toEqual({
      decorated: 0,
      matched: false
    });
    expect(formula.dataset[DATA_SOURCE]).toBeUndefined();
  });

  it("falls back to the post-processor root when no markdown block exists", () => {
    const root = document.createElement("span");
    root.classList.add("math");

    expect(decorateFormulaBlockFromSection(root, [createToken("$x$")])).toEqual({
      decorated: 1,
      matched: true
    });
    expect(root.dataset[DATA_SOURCE]).toBe("$x$");
  });
});

function createMathElement(): HTMLElement {
  const element = document.createElement("span");
  element.classList.add("math");
  return element;
}

function createToken(source: string): FormulaToken {
  return {
    body: source.slice(1, -1),
    delimiter: "$",
    display: false,
    end: source.length,
    source,
    start: 0
  };
}
