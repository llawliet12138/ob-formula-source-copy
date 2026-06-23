import { describe, expect, it } from "vitest";
import { parseMarkdownFormulas } from "../src/formula-parser";

describe("parseMarkdownFormulas", () => {
  it("parses inline, display, and bracket formulas in document order", () => {
    const formulas = parseMarkdownFormulas("A $x+1$ B\n$$\ny = x^2\n$$\n\\(z\\) and \\[w\\]");

    expect(formulas.map((formula) => formula.source)).toEqual([
      "$x+1$",
      "$$\ny = x^2\n$$",
      "\\(z\\)",
      "\\[w\\]"
    ]);
    expect(formulas.map((formula) => formula.display)).toEqual([
      false,
      true,
      false,
      true
    ]);
  });

  it("ignores escaped dollars, inline code, and fenced code blocks", () => {
    const formulas = parseMarkdownFormulas(
      [
        "Cost is \\$5 and math is $x$.",
        "`$notMath$`",
        "```",
        "$alsoNotMath$",
        "```",
        "$y$"
      ].join("\n")
    );

    expect(formulas.map((formula) => formula.source)).toEqual(["$x$", "$y$"]);
  });

  it("does not parse whitespace-opened dollar pairs as math", () => {
    const formulas = parseMarkdownFormulas("$ not math $ but $x$ is math");

    expect(formulas.map((formula) => formula.source)).toEqual(["$x$"]);
  });

  it("keeps formula bodies separate from delimiters", () => {
    const [formula] = parseMarkdownFormulas("\\[\\frac{1}{2}\\]");

    expect(formula).toMatchObject({
      body: "\\frac{1}{2}",
      delimiter: "\\[",
      display: true,
      source: "\\[\\frac{1}{2}\\]"
    });
  });
});
