import { DATA_DISPLAY, FORMULA_SELECTOR, MARKDOWN_BLOCK_SELECTOR } from "./formula-dom";

/**
 * Resolves the LaTeX source (with delimiters) for a rendered math element.
 * Returns null when the source cannot be determined, in which case the
 * serializer falls back to the element's rendered text content.
 */
export type FormulaSourceResolver = (element: HTMLElement) => string | null;

const BLOCK_TAGS = new Set([
  "P",
  "DIV",
  "LI",
  "UL",
  "OL",
  "BLOCKQUOTE",
  "PRE",
  "TABLE",
  "TR",
  "TD",
  "TH",
  "SECTION",
  "ARTICLE",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6"
]);

interface TextSegment {
  type: "text";
  value: string;
  block: Element | null;
}

interface FormulaSegment {
  type: "formula";
  value: string;
  display: boolean;
  block: Element | null;
}

type Segment = TextSegment | FormulaSegment;

/**
 * Serializes a DOM selection range to plain text, replacing every rendered
 * math element it touches with the original LaTeX source.
 *
 * Returns null when the selection contains no resolvable formula source, so the
 * caller can leave the browser's default copy behaviour untouched.
 */
export function serializeSelection(
  range: Range,
  resolveSource: FormulaSourceResolver
): string | null {
  if (range.collapsed) {
    return null;
  }

  const workingRange = expandRangeToWholeFormulas(range);
  const segments = collectSegments(workingRange, resolveSource);

  const replacedFormula = segments.some(
    (segment) => segment.type === "formula"
  );
  if (!replacedFormula) {
    return null;
  }

  return renderSegments(segments);
}

/**
 * Returns the top-level math elements a selection touches, using the exact same
 * traversal as serialization (boundary formulas expanded to whole). The highlight
 * layer uses this so that "what gets highlighted" always equals "what gets copied".
 */
export function collectSelectedFormulaElements(range: Range): HTMLElement[] {
  if (range.collapsed) {
    return [];
  }

  const workingRange = expandRangeToWholeFormulas(range);
  const root = getWalkerRoot(workingRange);
  const elements: HTMLElement[] = [];

  const walker = root.ownerDocument!.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
    acceptNode(node: Node): number {
      if (!rangeIntersectsNode(workingRange, node)) {
        return NodeFilter.FILTER_REJECT;
      }
      if (isTopLevelMath(node as Element)) {
        return NodeFilter.FILTER_ACCEPT;
      }
      if (hasMathAncestor(node)) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_SKIP;
    }
  });

  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    elements.push(node as HTMLElement);
  }

  return elements;
}

function collectSegments(
  range: Range,
  resolveSource: FormulaSourceResolver
): Segment[] {
  const segments: Segment[] = [];
  const root = getWalkerRoot(range);

  const walker = root.ownerDocument!.createTreeWalker(
    root,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    {
      acceptNode(node: Node): number {
        if (!rangeIntersectsNode(range, node)) {
          return NodeFilter.FILTER_REJECT;
        }

        if (node.nodeType === Node.ELEMENT_NODE && isTopLevelMath(node as Element)) {
          return NodeFilter.FILTER_ACCEPT;
        }

        if (hasMathAncestor(node)) {
          return NodeFilter.FILTER_REJECT;
        }

        if (node.nodeType === Node.TEXT_NODE) {
          return NodeFilter.FILTER_ACCEPT;
        }

        return NodeFilter.FILTER_SKIP;
      }
    }
  );

  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const element = node as HTMLElement;
      const source = resolveSource(element);

      if (source !== null) {
        segments.push({
          type: "formula",
          value: source,
          display: isDisplayMath(element),
          block: nearestBlock(element)
        });
      } else {
        const fallback = element.textContent ?? "";
        if (fallback !== "") {
          segments.push({ type: "text", value: fallback, block: nearestBlock(element) });
        }
      }
      continue;
    }

    const text = clipTextNode(node as Text, range);
    if (text !== "") {
      segments.push({ type: "text", value: text, block: nearestBlock(node) });
    }
  }

  return segments;
}

function renderSegments(segments: Segment[]): string {
  let out = "";
  let prevBlock: Element | null | undefined;
  let prevDisplayFormula = false;

  for (const segment of segments) {
    const isDisplayFormula = segment.type === "formula" && segment.display;

    if (out !== "") {
      if (isDisplayFormula || prevDisplayFormula || segment.block !== prevBlock) {
        out = ensureSingleTrailingNewline(out);
      }
    }

    out += segment.value;
    prevBlock = segment.block;
    prevDisplayFormula = isDisplayFormula;
  }

  return out;
}

function ensureSingleTrailingNewline(text: string): string {
  return `${text.replace(/\n+$/, "")}\n`;
}

/**
 * Expands a range so that any math element only partially covered by the
 * selection is included whole. Operates on a clone; the input range is unchanged.
 */
function expandRangeToWholeFormulas(range: Range): Range {
  const expanded = range.cloneRange();

  const startMath = closestTopLevelMath(expanded.startContainer);
  if (startMath !== null) {
    expanded.setStartBefore(startMath);
  }

  const endMath = closestTopLevelMath(expanded.endContainer);
  if (endMath !== null) {
    expanded.setEndAfter(endMath);
  }

  return expanded;
}

function clipTextNode(node: Text, range: Range): string {
  const value = node.data;
  let start = 0;
  let end = value.length;

  if (node === range.startContainer) {
    start = range.startOffset;
  }
  if (node === range.endContainer) {
    end = range.endOffset;
  }

  return value.slice(start, end);
}

function getWalkerRoot(range: Range): Node {
  const container = range.commonAncestorContainer;
  if (container.nodeType === Node.TEXT_NODE) {
    return container.parentNode ?? container;
  }
  return container;
}

function isTopLevelMath(element: Element): boolean {
  return element.matches(FORMULA_SELECTOR) && !hasMathAncestor(element);
}

function hasMathAncestor(node: Node): boolean {
  const element = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  return (element?.parentElement?.closest(FORMULA_SELECTOR) ?? null) !== null;
}

function closestTopLevelMath(node: Node): HTMLElement | null {
  const element = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  const math = element?.closest<HTMLElement>(FORMULA_SELECTOR) ?? null;
  if (math === null) {
    return null;
  }

  let current = math;
  let parent = current.parentElement?.closest<HTMLElement>(FORMULA_SELECTOR) ?? null;
  while (parent !== null) {
    current = parent;
    parent = current.parentElement?.closest<HTMLElement>(FORMULA_SELECTOR) ?? null;
  }
  return current;
}

function isDisplayMath(element: HTMLElement): boolean {
  if (element.closest(".math-block") !== null) {
    return true;
  }
  if (element.getAttribute("display") === "true") {
    return true;
  }
  return element.dataset[DATA_DISPLAY] === "true";
}

function nearestBlock(node: Node): Element | null {
  let element: Element | null =
    node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;

  while (element !== null) {
    if (BLOCK_TAGS.has(element.tagName) || element.matches(MARKDOWN_BLOCK_SELECTOR)) {
      return element;
    }
    element = element.parentElement;
  }

  return null;
}

function rangeIntersectsNode(range: Range, node: Node): boolean {
  if (typeof range.intersectsNode === "function") {
    return range.intersectsNode(node);
  }

  // Fallback for environments without Range.intersectsNode.
  const nodeRange = node.ownerDocument!.createRange();
  nodeRange.selectNodeContents(node);
  const startToEnd = range.compareBoundaryPoints(Range.END_TO_START, nodeRange);
  const endToStart = range.compareBoundaryPoints(Range.START_TO_END, nodeRange);
  return startToEnd <= 0 && endToStart >= 0;
}
