import {
  MarkdownPostProcessorContext,
  MarkdownView,
  Notice,
  Plugin
} from "obsidian";
import {
  HIGHLIGHT_CLASS,
  findMathElement,
  getMarkdownBlock,
  getMathElements,
  markMathElements
} from "./formula-dom";
import { decorateFormulaBlockFromSection } from "./formula-block-mapper";
import { mapFormulaSourcesByIndex } from "./formula-index-mapper";
import { installMarkdownRenderHook } from "./markdown-render-hook";
import {
  mapFormulaSourcesBySections,
  type PreviewSection
} from "./formula-section-mapper";
import { parseMarkdownFormulas } from "./formula-parser";
import { resolveFormulaCopyText } from "./formula-resolver";
import {
  collectSelectedFormulaElements,
  serializeSelection
} from "./selection-serializer";
import {
  DEFAULT_SETTINGS,
  FormulaSourceCopySettingTab,
  FormulaSourceCopySettings
} from "./settings";

export default class FormulaSourceCopyPlugin extends Plugin {
  settings: FormulaSourceCopySettings = DEFAULT_SETTINGS;
  private readonly sectionTextByElement = new WeakMap<HTMLElement, string>();
  private highlighted: HTMLElement[] = [];

  async onload(): Promise<void> {
    await this.loadSettings();

    this.addSettingTab(new FormulaSourceCopySettingTab(this.app, this));

    this.registerMarkdownPostProcessor((element, context) => {
      this.processMarkdown(element, context);
    }, 1000);

    // Covers render targets without a backing file or preview sections, such as
    // the Copilot chat sidebar, embeds, and hover popovers.
    this.register(installMarkdownRenderHook());

    this.registerDomEvent(document, "copy", (event) => {
      this.handleCopy(event);
    });

    this.registerDomEvent(document, "selectionchange", () => {
      this.updateHighlight();
    });

    this.registerDomEvent(
      document,
      "mousedown",
      (event) => {
        this.handleMouseDown(event);
      },
      { capture: true }
    );

    this.register(() => this.clearHighlight());
  }

  async loadSettings(): Promise<void> {
    this.settings = {
      ...DEFAULT_SETTINGS,
      ...(await this.loadData())
    };
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  private processMarkdown(element: HTMLElement, context: MarkdownPostProcessorContext): void {
    markMathElements(element);

    const section = context.getSectionInfo(element);
    const markdown = section?.text ?? "";
    this.rememberSectionText(element, markdown);

    const formulas = parseMarkdownFormulas(markdown);

    if (formulas.length > 0) {
      decorateFormulaBlockFromSection(element, formulas);
    }
  }

  private handleCopy(event: ClipboardEvent): void {
    const selection = document.getSelection();
    if (selection === null || selection.rangeCount === 0 || selection.isCollapsed) {
      return;
    }

    const range = selection.getRangeAt(0);
    const sources = this.buildSourceMap();

    const text = serializeSelection(range, (element) =>
      this.resolveSource(element, sources)
    );

    this.debug("serialized selection", { result: text });

    if (text === null) {
      return;
    }

    event.preventDefault();
    event.clipboardData?.setData("text/plain", text);
    this.showCopiedNotice();
  }

  private resolveSource(
    element: HTMLElement,
    sources: WeakMap<HTMLElement, string>
  ): string | null {
    const viaSection = resolveFormulaCopyText(element, (node) =>
      this.lookupSectionText(node)
    );
    return viaSection ?? sources.get(element) ?? null;
  }

  /**
   * Builds a copy-time map from rendered math elements to their delimited LaTeX
   * source, read from the active view at copy time. This covers Reading view,
   * where render-time getSectionInfo returns null and no data-source is attached.
   *
   * Primary strategy: per-section cached HTML from the preview renderer (robust
   * against Reading-view virtualization). Fallback: global order matching when
   * the section list is unavailable.
   */
  private buildSourceMap(): WeakMap<HTMLElement, string> {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (view === null) {
      this.debug("source map skipped: no active Markdown view");
      return new WeakMap<HTMLElement, string>();
    }

    const sections = this.readPreviewSections(view);
    if (sections !== null) {
      this.debug("section map", { sections: sections.length });
      return mapFormulaSourcesBySections(sections);
    }

    const markdown = view.getViewData();
    const formulas = parseMarkdownFormulas(markdown);
    const mathElements = getMathElements(view.contentEl);
    this.debug("global fallback map", {
      parsedFormulas: formulas.length,
      renderedMath: mathElements.length
    });

    return mapFormulaSourcesByIndex(mathElements, formulas);
  }

  private readPreviewSections(view: MarkdownView): PreviewSection[] | null {
    const renderer = (view.previewMode as { renderer?: { sections?: unknown } } | undefined)
      ?.renderer;
    const sections = renderer?.sections;
    return Array.isArray(sections) ? (sections as PreviewSection[]) : null;
  }

  private updateHighlight(): void {
    const selection = document.getSelection();
    const next = this.collectSelectedFormulas(selection);

    for (const element of this.highlighted) {
      if (!next.includes(element)) {
        element.classList.remove(HIGHLIGHT_CLASS);
      }
    }
    for (const element of next) {
      element.classList.add(HIGHLIGHT_CLASS);
    }

    this.highlighted = next;
  }

  private collectSelectedFormulas(selection: Selection | null): HTMLElement[] {
    if (selection === null || selection.rangeCount === 0 || selection.isCollapsed) {
      return [];
    }

    return collectSelectedFormulaElements(selection.getRangeAt(0));
  }

  /**
   * Selects a whole formula on double/triple click. Handled on the second
   * mousedown (capture phase) so we can prevent the browser's native word
   * selection before it paints — otherwise the selection visibly flickers from
   * the adjacent text to the formula.
   */
  private handleMouseDown(event: MouseEvent): void {
    if (event.detail < 2) {
      return;
    }

    const math = findMathElement(event.target);
    if (math === null) {
      return;
    }

    const selection = document.getSelection();
    if (selection === null) {
      return;
    }

    event.preventDefault();
    const range = document.createRange();
    range.selectNode(math);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  private clearHighlight(): void {
    for (const element of this.highlighted) {
      element.classList.remove(HIGHLIGHT_CLASS);
    }
    this.highlighted = [];
  }

  private rememberSectionText(element: HTMLElement, sectionText: string): void {
    if (sectionText === "") {
      return;
    }

    this.sectionTextByElement.set(element, sectionText);

    const block = getMarkdownBlock(element);
    if (block !== null) {
      this.sectionTextByElement.set(block, sectionText);
    }

    getMathElements(element).forEach((mathElement) => {
      this.sectionTextByElement.set(mathElement, sectionText);
    });
  }

  private lookupSectionText(element: HTMLElement): string | null {
    return this.sectionTextByElement.get(element) ?? null;
  }

  private showCopiedNotice(): void {
    if (this.settings.showCopyNotice) {
      new Notice("Formula source copied");
    }
  }

  private debug(message: string, data?: unknown): void {
    if (!this.settings.debug) {
      return;
    }
    if (data === undefined) {
      console.log(`[Formula Source Copy] ${message}`);
    } else {
      console.log(`[Formula Source Copy] ${message}`, data);
    }
  }
}
