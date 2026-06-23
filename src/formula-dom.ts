import type { FormulaToken } from "./formula-parser";

export const FORMULA_SELECTOR = [
  "mjx-container",
  ".MathJax",
  ".math",
  ".math-inline",
  ".math-block",
  "[class*='math-inline']",
  "[class*='math-block']"
].join(",");

export const FORMULA_CLASS = "formula-source-copy-math";
export const HIGHLIGHT_CLASS = "formula-source-copy-selected";
export const DATA_BODY = "formulaSourceCopyBody";
export const DATA_DISPLAY = "formulaSourceCopyDisplay";
export const DATA_SOURCE = "formulaSourceCopySource";
export const MARKDOWN_BLOCK_SELECTOR = [
  ".el-p",
  ".el-div",
  ".el-li",
  ".el-table",
  ".el-blockquote",
  ".el-callout",
  ".el-pre",
  ".el-heading",
  ".el-h1",
  ".el-h2",
  ".el-h3",
  ".el-h4",
  ".el-h5",
  ".el-h6"
].join(",");

export interface DecorateFormulaElementOptions {
  overwrite?: boolean;
}

export function decorateFormulaElement(
  element: HTMLElement,
  token: FormulaToken,
  options: DecorateFormulaElementOptions = {}
): boolean {
  if (!options.overwrite && hasFormulaSource(element)) {
    return false;
  }

  markFormulaElement(element);
  element.dataset[DATA_BODY] = token.body;
  element.dataset[DATA_DISPLAY] = token.display ? "true" : "false";
  element.dataset[DATA_SOURCE] = token.source;
  element.setAttribute("aria-label", `Formula: ${token.body.trim()}`);

  return true;
}

export function markFormulaElement(element: HTMLElement): void {
  element.classList.add(FORMULA_CLASS);
}

export function findFormulaElement(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) {
    return null;
  }

  return target.closest<HTMLElement>(`.${FORMULA_CLASS}`);
}

export function findMathElement(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) {
    return null;
  }

  const element = target.closest<HTMLElement>(`.${FORMULA_CLASS}, ${FORMULA_SELECTOR}`);
  if (element === null) {
    return null;
  }

  return element.closest<HTMLElement>(`.${FORMULA_CLASS}`) ?? getTopLevelMathElement(element);
}

export function getFormulaCopyText(element: HTMLElement): string | null {
  const source = element.dataset[DATA_SOURCE];
  const body = element.dataset[DATA_BODY];

  return source ?? body ?? null;
}

export function getMathElements(root: HTMLElement): HTMLElement[] {
  const elements = [
    ...(root.matches(FORMULA_SELECTOR) ? [root] : []),
    ...Array.from(root.querySelectorAll<HTMLElement>(FORMULA_SELECTOR))
  ];

  return elements.filter((element) => (element.parentElement?.closest(FORMULA_SELECTOR) ?? null) === null);
}

export function getUndecoratedMathElements(root: HTMLElement): HTMLElement[] {
  return getMathElements(root).filter((element) => !hasFormulaSource(element));
}

export function markMathElements(root: HTMLElement): void {
  getMathElements(root).forEach((element) => {
    markFormulaElement(element);
  });
}

export function getMarkdownBlock(element: HTMLElement): HTMLElement | null {
  return element.closest<HTMLElement>(MARKDOWN_BLOCK_SELECTOR);
}

export function hasFormulaSource(element: HTMLElement): boolean {
  return element.dataset[DATA_SOURCE] !== undefined;
}

function getTopLevelMathElement(element: HTMLElement): HTMLElement {
  let current = element;
  let parent = current.parentElement?.closest<HTMLElement>(FORMULA_SELECTOR) ?? null;

  while (parent !== null) {
    current = parent;
    parent = current.parentElement?.closest<HTMLElement>(FORMULA_SELECTOR) ?? null;
  }

  return current;
}
