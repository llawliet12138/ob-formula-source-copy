import {
  getMarkdownBlock,
  getMathElements
} from "./formula-dom";
import { decorateFormulaElements } from "./formula-mapper";
import type { FormulaToken } from "./formula-parser";

export interface DecorateFormulaBlockResult {
  decorated: number;
  matched: boolean;
}

export function decorateFormulaBlockFromSection(
  element: HTMLElement,
  formulas: FormulaToken[]
): DecorateFormulaBlockResult {
  const roots = getMappingRoots(element);

  for (const root of roots) {
    const mathElements = getMathElements(root);
    if (mathElements.length === 0 || mathElements.length !== formulas.length) {
      continue;
    }

    const result = decorateFormulaElements(mathElements, formulas, {
      overwrite: true,
      requireExactCount: true
    });

    return {
      decorated: result.decorated,
      matched: true
    };
  }

  return {
    decorated: 0,
    matched: false
  };
}

function getMappingRoots(element: HTMLElement): HTMLElement[] {
  const roots: HTMLElement[] = [];
  const block = getMarkdownBlock(element);

  if (block !== null) {
    roots.push(block);
  }

  if (!roots.includes(element)) {
    roots.push(element);
  }

  return roots;
}
