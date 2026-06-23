import { describe, expect, it } from "vitest";
import {
  mapFormulaSourcesBySections,
  type PreviewSection
} from "../src/formula-section-mapper";

describe("mapFormulaSourcesBySections", () => {
  it("maps rendered math to delimited source extracted from section html", () => {
    const inline = renderedMath("math-inline");
    const block = renderedMath("math-block");
    const el = document.createElement("div");
    el.append(inline, block);

    const section: PreviewSection = {
      el,
      html:
        `<p>Energy <span class="math math-inline">E=mc^2</span> and</p>` +
        `<span class="math math-block">\\int_0^1 x\\,dx</span>`
    };

    const map = mapFormulaSourcesBySections([section]);

    expect(map.get(inline)).toBe("$E=mc^2$");
    expect(map.get(block)).toBe("$$\\int_0^1 x\\,dx$$");
  });

  it("aligns multiple inline formulas by document order", () => {
    const first = renderedMath("math-inline");
    const second = renderedMath("math-inline");
    const el = document.createElement("div");
    el.append(first, second);

    const section: PreviewSection = {
      el,
      html:
        `<span class="math math-inline">a+b</span>` +
        `<span class="math math-inline">c-d</span>`
    };

    const map = mapFormulaSourcesBySections([section]);

    expect(map.get(first)).toBe("$a+b$");
    expect(map.get(second)).toBe("$c-d$");
  });

  it("skips a section when rendered and source counts disagree", () => {
    const only = renderedMath("math-inline");
    const el = document.createElement("div");
    el.append(only);

    const section: PreviewSection = {
      el,
      html:
        `<span class="math math-inline">x</span>` +
        `<span class="math math-inline">y</span>`
    };

    const map = mapFormulaSourcesBySections([section]);

    expect(map.get(only)).toBeUndefined();
  });

  it("ignores sections without html", () => {
    const el = document.createElement("div");
    el.append(renderedMath("math-inline"));

    const map = mapFormulaSourcesBySections([{ el }]);

    expect(map).toBeInstanceOf(WeakMap);
  });
});

function renderedMath(kind: "math-inline" | "math-block"): HTMLElement {
  const element = document.createElement("span");
  element.classList.add("math", kind);
  element.append(document.createElement("mjx-container"));
  return element;
}
