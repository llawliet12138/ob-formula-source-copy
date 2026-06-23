import { App, PluginSettingTab, Setting } from "obsidian";
import type FormulaSourceCopyPlugin from "./main";

export interface FormulaSourceCopySettings {
  showCopyNotice: boolean;
  debug: boolean;
}

export const DEFAULT_SETTINGS: FormulaSourceCopySettings = {
  showCopyNotice: false,
  debug: false
};

export class FormulaSourceCopySettingTab extends PluginSettingTab {
  constructor(app: App, private readonly plugin: FormulaSourceCopyPlugin) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Show copy notice")
      .setDesc("Show a small notice after copying a selection that contains formulas.")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.showCopyNotice).onChange(async (value) => {
          this.plugin.settings = {
            ...this.plugin.settings,
            showCopyNotice: value
          };
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName("Debug logging")
      .setDesc("Log the copy pipeline to the developer console (Ctrl/Cmd+Shift+I) to diagnose unresolved formulas.")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.debug).onChange(async (value) => {
          this.plugin.settings = {
            ...this.plugin.settings,
            debug: value
          };
          await this.plugin.saveSettings();
        })
      );
  }
}
