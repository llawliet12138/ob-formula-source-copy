import { MarkdownRenderer } from "obsidian";
import { getMathElements } from "./formula-dom";
import { decorateFormulaElements } from "./formula-mapper";
import { parseMarkdownFormulas } from "./formula-parser";

type RenderFn = (...args: unknown[]) => Promise<unknown>;
export type RendererTarget = Record<string, RenderFn | undefined>;

const RENDER_METHODS = ["render", "renderMarkdown"] as const;
type RenderMethod = (typeof RENDER_METHODS)[number];

/**
 * Stamps the LaTeX source onto rendered math elements by patching the markdown
 * renderer.
 *
 * Reading view recovers sources from the preview renderer's cached section HTML,
 * but render targets that have no backing file or section cache — most notably
 * the Copilot chat sidebar and other plugin panes that call
 * MarkdownRenderer.render directly — leave the rendered MathJax with no
 * recoverable source in the DOM. By capturing the markdown argument at render
 * time we can map it back onto the produced elements by order.
 *
 * Returns a disposer that restores the original methods.
 */
export function installMarkdownRenderHook(
  rendererTarget: RendererTarget = MarkdownRenderer as unknown as RendererTarget
): () => void {
  const target = rendererTarget;
  const restores: Array<() => void> = [];

  for (const method of RENDER_METHODS) {
    const original = target[method];
    if (typeof original !== "function") {
      continue;
    }

    const patched: RenderFn = async function (this: unknown, ...args: unknown[]) {
      const result = await original.apply(this, args);

      try {
        const { el, markdown } = extractRenderArgs(method, args);
        if (el !== null && markdown !== null) {
          decorateRenderedMath(el, markdown);
        }
      } catch {
        // Decoration is best-effort; never let it break rendering.
      }

      return result;
    };

    target[method] = patched;
    restores.push(() => {
      if (target[method] === patched) {
        target[method] = original;
      }
    });
  }

  return () => {
    for (const restore of restores) {
      restore();
    }
  };
}

interface RenderArgs {
  el: HTMLElement | null;
  markdown: string | null;
}

/**
 * render(app, markdown, el, sourcePath, component)
 * renderMarkdown(markdown, el, sourcePath, component)
 */
export function extractRenderArgs(method: RenderMethod, args: unknown[]): RenderArgs {
  const markdownArg = method === "render" ? args[1] : args[0];
  const elArg = method === "render" ? args[2] : args[1];

  return {
    markdown: typeof markdownArg === "string" ? markdownArg : null,
    el: elArg instanceof HTMLElement ? elArg : null
  };
}

export function decorateRenderedMath(el: HTMLElement, markdown: string): void {
  const formulas = parseMarkdownFormulas(markdown);
  if (formulas.length === 0) {
    return;
  }

  const mathElements = getMathElements(el);
  if (mathElements.length === 0) {
    return;
  }

  decorateFormulaElements(mathElements, formulas, { requireExactCount: true });
}
