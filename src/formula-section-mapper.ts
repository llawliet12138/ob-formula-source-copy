import { getMathElements } from "./formula-dom";

/**
 * A rendered preview section as exposed by Obsidian's Markdown preview renderer
 * (`view.previewMode.renderer.sections`). Only the fields we rely on are typed.
 *
 * `html` holds the section's rendered HTML *before* MathJax typesetting, so each
 * formula still appears as `<span class="math ...">LATEX</span>` with the raw
 * LaTeX as text. That is our reliable source of truth.
 */
export interface PreviewSection {
  el: HTMLElement;
  html?: string;
}

/**
 * Maps each rendered math element to its delimited LaTeX source.
 *
 * For every section we read the LaTeX from the cached `html` and align it, by
 * document order, with the math elements rendered inside `el`. Because both come
 * from the same parse, their counts and order match — this is robust against
 * Reading-view virtualization (unrendered sections contribute nothing) without
 * depending on line numbers or re-parsing Markdown.
 */
export function mapFormulaSourcesBySections(
  sections: readonly PreviewSection[]
): WeakMap<HTMLElement, string> {
  const map = new WeakMap<HTMLElement, string>();

  for (const section of sections) {
    if (section?.el == null || typeof section.html !== "string" || section.html === "") {
      continue;
    }

    const sources = extractFormulaSources(section.html);
    if (sources.length === 0) {
      continue;
    }

    const rendered = getMathElements(section.el);
    if (rendered.length === 0 || rendered.length !== sources.length) {
      continue;
    }

    rendered.forEach((element, index) => {
      map.set(element, sources[index]);
    });
  }

  return map;
}

function extractFormulaSources(html: string): string[] {
  const root = document.createElement("div");
  root.innerHTML = html;

  return getMathElements(root).map(toDelimitedSource);
}

function toDelimitedSource(math: HTMLElement): string {
  const body = (math.textContent ?? "").trim();

  if (math.classList.contains("math-block")) {
    return `$$${body}$$`;
  }

  return `$${body}$`;
}
