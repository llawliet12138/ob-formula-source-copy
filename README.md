# Formula Source Copy

An [Obsidian](https://obsidian.md) plugin that makes rendered math in **Reading view** copyable as its original LaTeX source.

In Reading view, Obsidian renders math with MathJax (SVG/CHTML), which has no selectable text — selecting a formula and copying normally gives you nothing. This plugin fixes that: select text as usual, and on copy every rendered formula in your selection is swapped back to its LaTeX source.

## Features

- **Native selection** — drag-select across regular text and formulas just like any other text. No special mode.
- **Source on copy** — on `Cmd/Ctrl+C`, plain text is kept as-is and each rendered formula is replaced with its original LaTeX (with delimiters), so the result is valid Markdown you can paste back.
  - Inline math → `$...$`
  - Block math → `$$...$$` on its own line
- **Double-click to select a formula** — double-click any rendered formula to select the whole thing instantly (no word-by-word fiddling).
- **Selection highlight** — formulas inside your selection are tinted with the editor's selection colour so the selection reads correctly over MathJax glyphs.
- **Virtualization-safe** — works on long notes where Reading view only renders the visible part, by reading each section's source from Obsidian's preview renderer at copy time.
- **Never wrong** — if a single formula's source can't be resolved safely, only that one falls back to its rendered text; the rest of the selection is still replaced.
- **Selections without math** are left entirely to Obsidian's default copy behaviour.

## Usage

1. Open a note in **Reading view**.
2. Select text containing one or more formulas (or double-click a single formula).
3. Press `Cmd/Ctrl+C`.
4. Paste — formulas come back as LaTeX source.

Example — selecting this rendered content and copying:

> 然后乘积法则是 $d(uv)=u\,dv+v\,du$，积分后得到
> $$uv=\int u\,dv+\int v\,du$$

produces:

```text
然后乘积法则是 $d(uv)=u\,dv+v\,du$，积分后得到
$$uv=\int u\,dv+\int v\,du$$
```

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| Show copy notice | off | Show a small notice after copying a selection that contains formulas. |
| Debug logging | off | Log the copy pipeline to the developer console to diagnose unresolved formulas. |

## Installation

### Manual

1. Download `main.js`, `manifest.json`, and `styles.css` from a release (or build them — see below).
2. Copy them into your vault:

   ```text
   <vault>/.obsidian/plugins/formula-source-copy/
   ```

3. In Obsidian, go to **Settings → Community plugins**, reload, and enable **Formula Source Copy**.

### Build from source

```bash
npm install
npm run build        # outputs main.js
```

Then copy `main.js`, `manifest.json`, and `styles.css` into the plugin folder above.

## How it works

When you copy, the plugin serializes the current selection range to text. While walking the range it:

1. Detects every top-level rendered math element the selection touches (partially selected formulas are expanded to whole).
2. Resolves each formula's LaTeX source. The robust path reads Obsidian's preview renderer sections (`view.previewMode.renderer.sections`); each section's cached HTML still contains the raw LaTeX inside its `.math` spans, which is matched 1:1, in order, to the rendered formulas in that section. This works even when Reading view virtualizes long notes.
3. Replaces formulas with delimited source and keeps surrounding text, joining across block boundaries with newlines.

If no formula source is found anywhere in the selection, the plugin does not intercept the copy at all.

## Limitations

- Works in **Reading view**. (In editing/Live Preview the source is already visible and selectable.)
- A formula is mapped to source only when a section's rendered formula count matches its parsed source count. If another plugin reshapes a section so it can't be matched safely, that single formula falls back to its rendered text rather than copying a wrong source.

## Development

```bash
npm install
npm run dev          # watch build
npm test             # vitest + coverage
npm run typecheck    # tsc --noEmit
```

The logic is split into small, unit-tested modules under `src/`:

| Module | Responsibility |
| --- | --- |
| `formula-parser.ts` | Parse LaTeX formulas out of Markdown (skipping code) |
| `formula-dom.ts` | Locate and tag rendered math elements |
| `formula-section-mapper.ts` | Map rendered formulas → source via preview-renderer sections (copy-time, virtualization-safe) |
| `formula-index-mapper.ts` | Order-based fallback mapping |
| `formula-resolver.ts` / `formula-mapper.ts` / `formula-block-mapper.ts` | Render-time section-info mapping and decoration |
| `selection-serializer.ts` | Walk a selection range → text with formulas replaced; collect selected formulas for highlighting |
| `main.ts` | Plugin wiring: copy handling, highlight, double-click select, settings |

## License

[MIT](LICENSE) © llawliet12138
