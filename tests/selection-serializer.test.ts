import { afterEach, describe, expect, it } from "vitest";
import {
  collectSelectedFormulaElements,
  serializeSelection,
  type FormulaSourceResolver
} from "../src/selection-serializer";

const resolveByDataset: FormulaSourceResolver = (element) =>
  element.dataset.src ?? null;

afterEach(() => {
  document.body.innerHTML = "";
});

describe("serializeSelection", () => {
  it("returns null for a collapsed selection", () => {
    const container = mount(`<p>plain text</p>`);
    const range = document.createRange();
    range.setStart(container, 0);
    range.collapse(true);

    expect(serializeSelection(range, resolveByDataset)).toBeNull();
  });

  it("returns null when the selection contains no formula", () => {
    const container = mount(`<p>just words here</p>`);
    const range = selectContents(container);

    expect(serializeSelection(range, resolveByDataset)).toBeNull();
  });

  it("replaces an inline formula with its source between surrounding text", () => {
    const container = mount(
      `<p>before <span class="math math-inline" data-src="$x^2$"><mjx-container>x²</mjx-container></span> after</p>`
    );
    const range = selectContents(container);

    expect(serializeSelection(range, resolveByDataset)).toBe("before $x^2$ after");
  });

  it("copies the whole formula source even when only partially selected", () => {
    mount(
      `<p>head <span class="math math-inline" data-src="$a+b$"><mjx-container>a+b</mjx-container></span> tail</p>`
    );
    const rendered = document.querySelector("mjx-container")!.firstChild as Text;

    const range = document.createRange();
    range.setStart(rendered, 1);
    range.setEnd(rendered, 2);

    expect(serializeSelection(range, resolveByDataset)).toBe("$a+b$");
  });

  it("puts block formulas on their own line without blank lines", () => {
    const container = mount(
      `<div>` +
        `<p>before</p>` +
        `<span class="math math-block" data-src="$$E=mc^2$$"><mjx-container>E=mc²</mjx-container></span>` +
        `<p>after</p>` +
        `</div>`
    );
    const range = selectContents(container);

    expect(serializeSelection(range, resolveByDataset)).toBe(
      "before\n$$E=mc^2$$\nafter"
    );
  });

  it("inserts a line break between paragraphs", () => {
    const container = mount(
      `<div>` +
        `<p>alpha <span class="math math-inline" data-src="$x$"><mjx-container>x</mjx-container></span></p>` +
        `<p>beta</p>` +
        `</div>`
    );
    const range = selectContents(container);

    expect(serializeSelection(range, resolveByDataset)).toBe("alpha $x$\nbeta");
  });

  it("keeps rendered text for an unresolved formula while replacing the rest", () => {
    const container = mount(
      `<p>` +
        `<span class="math math-inline" data-src="$x$"><mjx-container>x</mjx-container></span>` +
        ` and ` +
        `<span class="math math-inline"><mjx-container>BROKEN</mjx-container></span>` +
        `</p>`
    );
    const range = selectContents(container);

    expect(serializeSelection(range, resolveByDataset)).toBe("$x$ and BROKEN");
  });

  it("returns null when the only formula present is unresolved", () => {
    const container = mount(
      `<p>only <span class="math math-inline"><mjx-container>x</mjx-container></span></p>`
    );
    const range = selectContents(container);

    expect(serializeSelection(range, resolveByDataset)).toBeNull();
  });
});

describe("collectSelectedFormulaElements", () => {
  it("returns every top-level math element the selection touches", () => {
    const container = mount(
      `<p>a ` +
        `<span class="math math-inline"><mjx-container>x</mjx-container></span>` +
        ` b ` +
        `<span class="math math-block"><mjx-container>y</mjx-container></span>` +
        ` c</p>`
    );
    const [inline, block] = Array.from(
      container.querySelectorAll<HTMLElement>(".math")
    );
    const range = selectContents(container);

    expect(collectSelectedFormulaElements(range)).toEqual([inline, block]);
  });

  it("includes a formula that is only partially selected", () => {
    mount(
      `<p>head <span class="math math-inline"><mjx-container>a+b</mjx-container></span> tail</p>`
    );
    const rendered = document.querySelector("mjx-container")!.firstChild as Text;
    const math = document.querySelector<HTMLElement>(".math")!;

    const range = document.createRange();
    range.setStart(rendered, 1);
    range.setEnd(rendered, 2);

    expect(collectSelectedFormulaElements(range)).toEqual([math]);
  });

  it("returns nothing for a collapsed selection", () => {
    const container = mount(`<p>text</p>`);
    const range = document.createRange();
    range.setStart(container, 0);
    range.collapse(true);

    expect(collectSelectedFormulaElements(range)).toEqual([]);
  });
});

function mount(html: string): HTMLElement {
  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.append(container);
  return container;
}

function selectContents(node: Node): Range {
  const range = document.createRange();
  range.selectNodeContents(node);
  return range;
}
