import { describe, expect, it } from "vitest";
import { DATA_SOURCE } from "../src/formula-dom";
import { decorateFormulaElements } from "../src/formula-mapper";
import type { FormulaToken } from "../src/formula-parser";

describe("decorateFormulaElements", () => {
  it("maps the available pairs by default even when counts differ", () => {
    const elements = [document.createElement("span")];
    const formulas = [createToken("$x$"), createToken("$y$")];

    expect(decorateFormulaElements(elements, formulas)).toEqual({
      decorated: 1,
      skipped: 0
    });
    expect(elements[0].dataset[DATA_SOURCE]).toBe("$x$");
  });

  it("skips mapping when exact counts are required and counts differ", () => {
    const elements = [document.createElement("span")];
    const formulas = [createToken("$x$"), createToken("$y$")];

    expect(decorateFormulaElements(elements, formulas, { requireExactCount: true })).toEqual({
      decorated: 0,
      skipped: 1
    });
    expect(elements[0].dataset[DATA_SOURCE]).toBeUndefined();
  });

  it("maps formulas in order when counts match", () => {
    const elements = [document.createElement("span"), document.createElement("span")];
    const formulas = [createToken("$x$"), createToken("$y$")];

    expect(decorateFormulaElements(elements, formulas, { requireExactCount: true })).toEqual({
      decorated: 2,
      skipped: 0
    });
    expect(elements.map((element) => element.dataset[DATA_SOURCE])).toEqual(["$x$", "$y$"]);
  });

  it("overwrites stale section metadata during full-preview mapping", () => {
    const element = document.createElement("span");
    decorateFormulaElements([element], [createToken("$old$")]);

    decorateFormulaElements([element], [createToken("$new$")], {
      overwrite: true,
      requireExactCount: true
    });

    expect(element.dataset[DATA_SOURCE]).toBe("$new$");
  });
});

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
