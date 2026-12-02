
import {
    App,
    FuzzySuggestModal,
    PluginSettingTab,
    Setting,
    TFile,
} from 'obsidian';

import type MyPlugin from './main';


export interface MyPluginSettings {
    taskBankPath: string;
    pasteUnder: string;
    dateFormat: string;
}

export const DEFAULT_SETTINGS: MyPluginSettings = {
    taskBankPath: '',
    pasteUnder: '',
    dateFormat: 'YYYY-MM-DD',
};

// entry in settings
export class DailyTasksSettingTab extends PluginSettingTab {
    plugin: MyPlugin;

    constructor(app: App, plugin: MyPlugin) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display(): void {
        const { containerEl } = this;

        containerEl.empty();

        new Setting(containerEl)
            .setName('Task bank file')
            .setDesc('The Markdown file containing your recurring tasks.')
            .addText((text) =>
                text
                    .setPlaceholder('System/Task Bank.md')
                    .setValue(this.plugin.settings.taskBankPath)
                    .onChange(async (value) => {
                        this.plugin.settings.taskBankPath = value;
                        await this.plugin.saveSettings();
                    }),
            )
            .addButton((button) =>
                button
                    .setButtonText('Browse')
                    .onClick(() => {
                        new TaskBankSuggestModal(
                            this.app,
                            (file) => {
                                this.plugin.settings.taskBankPath = file.path;
                                void this.plugin.saveSettings();
                                this.display();
                            },
                        ).open();
                    }),
            );

        new Setting(containerEl)
            .setName('Paste under')
            .setDesc('The string under which to post the day\'s tasks. Leave blank to paste at the bottom of the document.')
            .addText((text) =>
                text
                    .setPlaceholder('## Daily Tasks')
                    .setValue(this.plugin.settings.pasteUnder)
                    .onChange(async (value) => {
                        this.plugin.settings.pasteUnder = value;
                        await this.plugin.saveSettings();
                    }),
            )
        new Setting(containerEl)
            .setName('Date format')
            .setDesc('The date format used at the beginning of daily note filenames.')
            .addDropdown((dropdown) =>
                dropdown
                    .addOptions({'YYYY-MM-DD': 'YYYY-MM-DD', 'DD-MM-YY': 'DD-MM-YY', 'DD.MM.YYYY': 'DD.MM.YYYY', 'YYYY_MM_DD': 'YYYY_MM_DD'})
                    .setValue(this.plugin.settings.dateFormat)
                    .onChange(async (value) => {
                        this.plugin.settings.dateFormat = value;
                        await this.plugin.saveSettings();
                    }),
            )
    }
}


class TaskBankSuggestModal extends FuzzySuggestModal<TFile> {

    onChoose: (file: TFile) => void;

    constructor(app: App, onChoose: (file: TFile) => void) {
        super(app);
        this.onChoose = onChoose;
        this.setPlaceholder('Search for a Markdown file...');
    }

    getItems(): TFile[] {
        return this.app.vault.getMarkdownFiles();
    }

    getItemText(file: TFile): string {
        return file.path;
    }

    onChooseItem(file: TFile): void {
        this.onChoose(file);
    }
}
