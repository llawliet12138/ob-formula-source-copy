import type { FormulaToken } from "./formula-parser";

/**
 * Maps rendered math elements to formula sources purely by their order.
 *
 * This is the copy-time fallback used when render-time section mapping was
 * unavailable (Obsidian's getSectionInfo frequently returns null in Reading
 * view). It only produces a map when the rendered formula count matches the
 * parsed source count, so it never returns a wrong source.
 */
export function mapFormulaSourcesByIndex(
  mathElements: HTMLElement[],
  formulas: FormulaToken[]
): WeakMap<HTMLElement, string> {
  const map = new WeakMap<HTMLElement, string>();

  if (mathElements.length === 0 || mathElements.length !== formulas.length) {
    return map;
  }

  for (let index = 0; index < mathElements.length; index += 1) {
    map.set(mathElements[index], formulas[index].source);
  }

  return map;
}
