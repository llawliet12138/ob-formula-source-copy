import { describe, expect, it, vi } from "vitest";
import {
  decorateRenderedMath,
  extractRenderArgs,
  installMarkdownRenderHook,
  type RendererTarget
} from "../src/markdown-render-hook";
import { getFormulaCopyText } from "../src/formula-dom";

/**
 * Builds a container that mimics Obsidian's rendered MathJax output: `.math`
 * spans wrapping a textless <mjx-container>, exactly the structure the Copilot
 * sidebar produces where no LaTeX source survives in the DOM.
 */
function renderMathLike(markdownBodies: Array<{ body: string; block: boolean }>): HTMLElement {
  const container = document.createElement("div");

  for (const { block } of markdownBodies) {
    const span = document.createElement("span");
    span.className = block ? "math math-block is-loaded" : "math math-inline is-loaded";
    const mjx = document.createElement("mjx-container");
    mjx.className = "MathJax";
    span.appendChild(mjx);
    container.appendChild(span);
  }

  return container;
}

describe("decorateRenderedMath", () => {
  it("stamps the delimited source onto each rendered formula by order", () => {
    const el = renderMathLike([
      { body: "x+1", block: false },
      { body: "y=2", block: true }
    ]);

    decorateRenderedMath(el, "before $x+1$ middle $$y=2$$ end");

    const [inline, block] = Array.from(el.querySelectorAll<HTMLElement>(".math"));
    expect(getFormulaCopyText(inline)).toBe("$x+1$");
    expect(getFormulaCopyText(block)).toBe("$$y=2$$");
  });

  it("does not decorate when rendered and parsed counts disagree", () => {
    const el = renderMathLike([{ body: "x", block: false }]);

    decorateRenderedMath(el, "$x$ and $y$");

    const span = el.querySelector<HTMLElement>(".math")!;
    expect(getFormulaCopyText(span)).toBeNull();
  });

  it("is a no-op when the markdown has no formulas", () => {
    const el = renderMathLike([{ body: "x", block: false }]);

    decorateRenderedMath(el, "plain text only");

    const span = el.querySelector<HTMLElement>(".math")!;
    expect(getFormulaCopyText(span)).toBeNull();
  });
});

describe("extractRenderArgs", () => {
  it("reads markdown/el from render(app, markdown, el, ...)", () => {
    const el = document.createElement("div");
    const args = ["app", "$x$", el, "path.md", "component"];

    expect(extractRenderArgs("render", args)).toEqual({ markdown: "$x$", el });
  });

  it("reads markdown/el from renderMarkdown(markdown, el, ...)", () => {
    const el = document.createElement("div");
    const args = ["$y$", el, "path.md", "component"];

    expect(extractRenderArgs("renderMarkdown", args)).toEqual({ markdown: "$y$", el });
  });

  it("returns nulls when arguments are not the expected shape", () => {
    expect(extractRenderArgs("render", [1, 2, 3])).toEqual({ markdown: null, el: null });
  });
});

describe("installMarkdownRenderHook", () => {
  it("decorates math after the wrapped render resolves, then restores on dispose", async () => {
    const original = vi.fn(async () => undefined);
    const target: RendererTarget = { render: original };

    const dispose = installMarkdownRenderHook(target);
    expect(target.render).not.toBe(original);

    const el = renderMathLike([{ body: "a^2", block: false }]);
    await target.render!("app", "text $a^2$ end", el, "path.md", "component");

    expect(original).toHaveBeenCalledOnce();
    expect(getFormulaCopyText(el.querySelector<HTMLElement>(".math")!)).toBe("$a^2$");

    dispose();
    expect(target.render).toBe(original);
  });

  it("never lets decoration failure break rendering", async () => {
    const original = vi.fn(async () => "render-result");
    const target: RendererTarget = { render: original };
    installMarkdownRenderHook(target);

    // Passing a non-element el means decoration is skipped, render still returns.
    const result = await target.render!("app", "$x$", "not-an-element", "path.md", "c");

    expect(result).toBe("render-result");
  });

  it("skips methods that are not functions", () => {
    const target: RendererTarget = { render: undefined };

    const dispose = installMarkdownRenderHook(target);

    expect(target.render).toBeUndefined();
    expect(() => dispose()).not.toThrow();
  });
});
