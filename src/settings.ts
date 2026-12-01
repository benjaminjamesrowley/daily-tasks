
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
}


export const DEFAULT_SETTINGS: MyPluginSettings = {
    taskBankPath: '',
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
