# Changelog

All notable changes to this project are documented here.

## [0.1.0] - 2026-06-23

Initial release.

- Native selection in Reading view: copy a selection and rendered formulas are
  replaced with their original LaTeX source (`$...$` inline, `$$...$$` block).
- Copy-time source resolution via Obsidian's preview renderer sections, robust
  against Reading-view virtualization on long notes.
- Double-click a rendered formula to select it whole (no selection flicker).
- Selection highlight tints formulas with the editor's selection colour.
- Per-formula fallback: an unresolved formula keeps its rendered text while the
  rest of the selection is still replaced.
- Settings: "Show copy notice" and "Debug logging".
