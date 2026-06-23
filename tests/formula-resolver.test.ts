import { describe, expect, it } from "vitest";
import { DATA_SOURCE, decorateFormulaElement } from "../src/formula-dom";
import { resolveFormulaCopyText, type SectionTextLookup } from "../src/formula-resolver";
import type { FormulaToken } from "../src/formula-parser";

describe("resolveFormulaCopyText", () => {
  it("resolves the clicked formula by index within its markdown block", () => {
    const block = document.createElement("div");
    block.classList.add("el-p");
    const first = createMathElement();
    const second = createMathElement();
    block.append(first, second);

    const lookup = createLookup([[block, "A $x$ and $y$"]]);

    expect(resolveFormulaCopyText(second, lookup)).toBe("$y$");
    expect(first.dataset[DATA_SOURCE]).toBe("$x$");
    expect(second.dataset[DATA_SOURCE]).toBe("$y$");
  });

  it("tries a parent block after a formula-level section text mismatch", () => {
    const block = document.createElement("div");
    block.classList.add("el-p");
    const first = createMathElement();
    const second = createMathElement();
    block.append(first, second);

    const lookup = createLookup([
      [second, "A $x$ and $y$"],
      [block, "A $x$ and $y$"]
    ]);

    expect(resolveFormulaCopyText(second, lookup)).toBe("$y$");
  });

  it("does not fall back to stale metadata when section text was available but mismatched", () => {
    const block = document.createElement("div");
    block.classList.add("el-p");
    const formula = createMathElement();
    block.append(formula);
    decorateFormulaElement(formula, createToken("$stale$"));

    const lookup = createLookup([[block, "A $x$ and $y$"]]);

    expect(resolveFormulaCopyText(formula, lookup)).toBeNull();
  });

  it("falls back to existing metadata when no section text is available", () => {
    const formula = createMathElement();
    decorateFormulaElement(formula, createToken("$x$"));

    expect(resolveFormulaCopyText(formula, () => null)).toBe("$x$");
  });
});

function createLookup(entries: Array<[HTMLElement, string]>): SectionTextLookup {
  const map = new WeakMap<HTMLElement, string>();
  entries.forEach(([element, sectionText]) => {
    map.set(element, sectionText);
  });

  return (element) => map.get(element) ?? null;
}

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
