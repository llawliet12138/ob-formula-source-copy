import { describe, expect, it } from "vitest";
import {
  DATA_BODY,
  DATA_DISPLAY,
  DATA_SOURCE,
  FORMULA_CLASS,
  decorateFormulaElement,
  findFormulaElement,
  findMathElement,
  getFormulaCopyText,
  getUndecoratedMathElements,
  markMathElements
} from "../src/formula-dom";
import type { FormulaToken } from "../src/formula-parser";

describe("formula DOM helpers", () => {
  it("decorates formula elements with copy metadata", () => {
    const element = document.createElement("span");

    decorateFormulaElement(element, createToken("$x+1$", "x+1"));

    expect(element.classList.contains(FORMULA_CLASS)).toBe(true);
    expect(element.dataset[DATA_SOURCE]).toBe("$x+1$");
    expect(element.dataset[DATA_BODY]).toBe("x+1");
    expect(element.dataset[DATA_DISPLAY]).toBe("false");
    expect(element.getAttribute("tabindex")).toBeNull();
    expect(element.getAttribute("aria-label")).toBe("Formula: x+1");
  });

  it("does not overwrite existing formula metadata by default", () => {
    const element = document.createElement("span");

    expect(decorateFormulaElement(element, createToken("$x$", "x"))).toBe(true);
    expect(decorateFormulaElement(element, createToken("$y$", "y"))).toBe(false);

    expect(element.dataset[DATA_SOURCE]).toBe("$x$");
  });

  it("can overwrite formula metadata when requested", () => {
    const element = document.createElement("span");
    decorateFormulaElement(element, createToken("$x$", "x"));

    expect(decorateFormulaElement(element, createToken("$y$", "y"), { overwrite: true })).toBe(true);

    expect(element.dataset[DATA_SOURCE]).toBe("$y$");
  });

  it("finds the closest decorated formula from nested targets", () => {
    const formula = document.createElement("span");
    formula.classList.add(FORMULA_CLASS);
    const child = document.createElement("span");
    formula.append(child);

    expect(findFormulaElement(child)).toBe(formula);
    expect(findFormulaElement(document.createTextNode("x"))).toBeNull();
  });

  it("finds undecorated rendered math elements for click selection", () => {
    const wrapper = document.createElement("span");
    wrapper.classList.add("math");
    const mjx = document.createElement("mjx-container");
    const child = document.createElement("span");
    mjx.append(child);
    wrapper.append(mjx);

    expect(findMathElement(child)).toBe(wrapper);
  });

  it("prefers a decorated formula when finding math elements", () => {
    const formula = document.createElement("span");
    decorateFormulaElement(formula, createToken("$x$", "x"));
    const child = document.createElement("span");
    formula.append(child);

    expect(findMathElement(child)).toBe(formula);
  });

  it("returns the source with delimiters when available", () => {
    const formula = document.createElement("span");
    formula.dataset[DATA_SOURCE] = "\\(x\\)";
    formula.dataset[DATA_BODY] = "x";

    expect(getFormulaCopyText(formula)).toBe("\\(x\\)");
  });

  it("falls back to body when source is unavailable", () => {
    const formula = document.createElement("span");
    formula.dataset[DATA_BODY] = "x";

    expect(getFormulaCopyText(formula)).toBe("x");
  });

  it("returns null when neither source nor body is present", () => {
    const formula = document.createElement("span");

    expect(getFormulaCopyText(formula)).toBeNull();
  });

  it("returns undecorated top-level math elements only", () => {
    const root = document.createElement("div");
    const wrapper = document.createElement("span");
    wrapper.classList.add("math");
    const nested = document.createElement("mjx-container");
    wrapper.append(nested);

    const decorated = document.createElement("span");
    decorated.classList.add("math");
    decorateFormulaElement(decorated, createToken("$decorated$", "decorated"));

    const standalone = document.createElement("mjx-container");

    root.append(wrapper, decorated, standalone);

    expect(getUndecoratedMathElements(root)).toEqual([wrapper, standalone]);
  });

  it("includes the root itself when the root is a math element", () => {
    const root = document.createElement("span");
    root.classList.add("math");
    const nested = document.createElement("mjx-container");
    root.append(nested);

    expect(getUndecoratedMathElements(root)).toEqual([root]);
  });

  it("marks all rendered math elements as selectable even without source", () => {
    const root = document.createElement("div");
    const formula = document.createElement("mjx-container");
    formula.classList.add("MathJax");
    root.append(formula);

    markMathElements(root);

    expect(formula.classList.contains(FORMULA_CLASS)).toBe(true);
    expect(formula.dataset[DATA_SOURCE]).toBeUndefined();
  });
});

function createToken(source: string, body: string): FormulaToken {
  return {
    body,
    delimiter: "$",
    display: false,
    end: source.length,
    source,
    start: 0
  };
}
