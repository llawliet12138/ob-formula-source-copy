import {
  getFormulaCopyText,
  getMarkdownBlock,
  getMathElements
} from "./formula-dom";
import { decorateFormulaElements } from "./formula-mapper";
import { parseMarkdownFormulas } from "./formula-parser";

export type SectionTextLookup = (element: HTMLElement) => string | null;

export function resolveFormulaCopyText(
  formula: HTMLElement,
  lookupSectionText: SectionTextLookup
): string | null {
  let triedSectionSource = false;

  for (const root of getCandidateRoots(formula, lookupSectionText)) {
    const sectionText = lookupSectionText(root);
    if (sectionText === null) {
      continue;
    }

    const formulas = parseMarkdownFormulas(sectionText);
    if (formulas.length === 0) {
      continue;
    }

    triedSectionSource = true;

    const mathElements = getMathElements(root);
    const formulaIndex = findFormulaIndex(mathElements, formula);

    if (formulaIndex === -1 || mathElements.length !== formulas.length) {
      continue;
    }

    decorateFormulaElements(mathElements, formulas, {
      overwrite: true,
      requireExactCount: true
    });

    return getFormulaCopyText(mathElements[formulaIndex]);
  }

  if (triedSectionSource) {
    return null;
  }

  return getFormulaCopyText(formula);
}

function getCandidateRoots(
  formula: HTMLElement,
  lookupSectionText: SectionTextLookup
): HTMLElement[] {
  const roots: HTMLElement[] = [];
  const block = getMarkdownBlock(formula);

  for (let current: HTMLElement | null = formula; current !== null; current = current.parentElement) {
    if (lookupSectionText(current) !== null) {
      roots.push(current);
    }
  }

  if (block !== null && !roots.includes(block)) {
    roots.push(block);
  }

  if (!roots.includes(formula)) {
    roots.push(formula);
  }

  return roots;
}

function findFormulaIndex(mathElements: HTMLElement[], formula: HTMLElement): number {
  return mathElements.findIndex((element) => {
    return element === formula || element.contains(formula) || formula.contains(element);
  });
}
