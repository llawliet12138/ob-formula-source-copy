import {
  DecorateFormulaElementOptions,
  decorateFormulaElement
} from "./formula-dom";
import type { FormulaToken } from "./formula-parser";

export interface DecorateFormulaElementsOptions extends DecorateFormulaElementOptions {
  requireExactCount?: boolean;
}

export interface DecorateFormulaElementsResult {
  decorated: number;
  skipped: number;
}

export function decorateFormulaElements(
  elements: HTMLElement[],
  formulas: FormulaToken[],
  options: DecorateFormulaElementsOptions = {}
): DecorateFormulaElementsResult {
  if (options.requireExactCount === true && elements.length !== formulas.length) {
    return {
      decorated: 0,
      skipped: elements.length
    };
  }

  const pairCount = Math.min(elements.length, formulas.length);
  let decorated = 0;

  for (let index = 0; index < pairCount; index += 1) {
    if (decorateFormulaElement(elements[index], formulas[index], options)) {
      decorated += 1;
    }
  }

  return {
    decorated,
    skipped: elements.length - decorated
  };
}
