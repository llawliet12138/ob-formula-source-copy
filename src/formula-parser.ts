export type FormulaDelimiter = "$" | "$$" | "\\(" | "\\[";

export interface FormulaToken {
  body: string;
  delimiter: FormulaDelimiter;
  display: boolean;
  end: number;
  source: string;
  start: number;
}

export function parseMarkdownFormulas(markdown: string): FormulaToken[] {
  const formulas: FormulaToken[] = [];
  let index = 0;

  while (index < markdown.length) {
    const fenceEnd = findCodeFenceEnd(markdown, index);
    if (fenceEnd !== null) {
      index = fenceEnd;
      continue;
    }

    const codeSpanEnd = findCodeSpanEnd(markdown, index);
    if (codeSpanEnd !== null) {
      index = codeSpanEnd;
      continue;
    }

    const formula = readFormulaAt(markdown, index);
    if (formula !== null) {
      formulas.push(formula);
      index = formula.end;
      continue;
    }

    if (markdown[index] === "\\" && index + 1 < markdown.length) {
      index += 2;
      continue;
    }

    index += 1;
  }

  return formulas;
}

function readFormulaAt(markdown: string, start: number): FormulaToken | null {
  if (markdown.startsWith("$$", start) && canOpenDollarMath(markdown, start, 2)) {
    return readDelimitedFormula(markdown, start, "$$", "$$", true);
  }

  if (markdown[start] === "$" && canOpenDollarMath(markdown, start, 1)) {
    return readDelimitedFormula(markdown, start, "$", "$", false);
  }

  if (markdown.startsWith("\\(", start)) {
    return readDelimitedFormula(markdown, start, "\\(", "\\)", false);
  }

  if (markdown.startsWith("\\[", start)) {
    return readDelimitedFormula(markdown, start, "\\[", "\\]", true);
  }

  return null;
}

function readDelimitedFormula(
  markdown: string,
  start: number,
  opening: FormulaDelimiter,
  closing: string,
  display: boolean
): FormulaToken | null {
  const bodyStart = start + opening.length;
  const closingStart = findClosingDelimiter(markdown, bodyStart, closing);

  if (closingStart === -1) {
    return null;
  }

  if (opening === "$" && !canCloseDollarMath(markdown, closingStart)) {
    return null;
  }

  const end = closingStart + closing.length;
  const source = markdown.slice(start, end);

  return {
    body: markdown.slice(bodyStart, closingStart),
    delimiter: opening,
    display,
    end,
    source,
    start
  };
}

function findClosingDelimiter(markdown: string, start: number, delimiter: string): number {
  let index = start;

  while (index < markdown.length) {
    if (markdown[index] === "\\" && delimiter !== "\\)" && delimiter !== "\\]") {
      index += 2;
      continue;
    }

    if (markdown.startsWith(delimiter, index)) {
      return index;
    }

    index += 1;
  }

  return -1;
}

function findCodeFenceEnd(markdown: string, index: number): number | null {
  const lineStart = getLineStart(markdown, index);
  if (lineStart !== index) {
    return null;
  }

  const match = markdown.slice(index).match(/^( {0,3})(`{3,}|~{3,})[^\n]*(?:\n|$)/);
  if (match === null || match.index !== 0) {
    return null;
  }

  const marker = match[2][0];
  const markerLength = match[2].length;
  let cursor = index + match[0].length;

  while (cursor < markdown.length) {
    const lineEnd = markdown.indexOf("\n", cursor);
    const nextLineEnd = lineEnd === -1 ? markdown.length : lineEnd + 1;
    const line = markdown.slice(cursor, nextLineEnd);
    const closePattern = new RegExp(`^ {0,3}\\${marker}{${markerLength},}\\s*$`);

    if (closePattern.test(line.trimEnd())) {
      return nextLineEnd;
    }

    cursor = nextLineEnd;
  }

  return markdown.length;
}

function findCodeSpanEnd(markdown: string, index: number): number | null {
  if (markdown[index] !== "`") {
    return null;
  }

  const ticks = countRepeated(markdown, index, "`");
  const closing = "`".repeat(ticks);
  const closingIndex = markdown.indexOf(closing, index + ticks);

  if (closingIndex === -1) {
    return null;
  }

  return closingIndex + ticks;
}

function canOpenDollarMath(markdown: string, start: number, length: 1 | 2): boolean {
  if (isEscaped(markdown, start)) {
    return false;
  }

  if (length === 2) {
    return true;
  }

  const before = start > 0 ? markdown[start - 1] : "";
  const after = markdown[start + length] ?? "";

  if (after === "" || /\s/.test(after)) {
    return false;
  }

  return !/\d/.test(before);
}

function canCloseDollarMath(markdown: string, start: number): boolean {
  if (isEscaped(markdown, start)) {
    return false;
  }

  const before = start > 0 ? markdown[start - 1] : "";
  return before !== "" && !/\s/.test(before);
}

function countRepeated(text: string, index: number, character: string): number {
  let count = 0;
  while (text[index + count] === character) {
    count += 1;
  }
  return count;
}

function getLineStart(text: string, index: number): number {
  const previousNewline = text.lastIndexOf("\n", index - 1);
  return previousNewline === -1 ? 0 : previousNewline + 1;
}

function isEscaped(text: string, index: number): boolean {
  let slashCount = 0;
  let cursor = index - 1;

  while (cursor >= 0 && text[cursor] === "\\") {
    slashCount += 1;
    cursor -= 1;
  }

  return slashCount % 2 === 1;
}
