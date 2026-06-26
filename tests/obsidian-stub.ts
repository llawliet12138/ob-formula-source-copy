// Minimal stand-in for the `obsidian` runtime, which ships as types only and is
// not resolvable under vitest. Tests inject their own renderer targets, so the
// real implementation is never exercised here.
export const MarkdownRenderer: Record<string, unknown> = {};
