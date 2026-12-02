
import {
    App,
    FuzzySuggestModal,
    PluginSettingTab,
    Setting,
    moment,
    TFile,
    TFolder,
} from 'obsidian';

import type MyPlugin from './main';
import { validateDateFormat } from './parser';


export interface MyPluginSettings {
    taskBankPath: string;
    pasteUnder: string;
    dateFormat: string;
    targetFolder: string;
}

export const DEFAULT_SETTINGS: MyPluginSettings = {
    taskBankPath: '',
    pasteUnder: '',
    dateFormat: 'YYYY-MM-DD',
    targetFolder: '',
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
        const dateFormatSetting = new Setting(containerEl)
            .setName('Date format')
            .setDesc('The date format used in your daily note title.')
            .addText((text) =>
                text
                    .setPlaceholder('YYYY-MM-DD')
                    .setValue(this.plugin.settings.dateFormat)
                    .onChange(async (value) => {
                        const error = validateDateFormat(value);

                        if (error) {
                            dateFormatSetting.setDesc(`Invalid format: ${error}.`);
                            dateFormatSetting.descEl.style.color = 'var(--text-error)';
                            return;
                        }

                        this.plugin.settings.dateFormat = value;
                        await this.plugin.saveSettings();
                        const example = moment().format(value);
                        dateFormatSetting.setDesc(`Valid date format (eg. ${example}).`);
                        dateFormatSetting.descEl.style.color = 'var(--text-success)';
                    }),
            );
        new Setting(containerEl)
            .setName('Folder')
            .setDesc('Folder to search for previous days\' notes. Includes subfolders. Leave blank to search the entire vault.')
            .addText((text) =>
                text
                    .setPlaceholder('Daily Notes')
                    .setValue(this.plugin.settings.targetFolder)
                    .onChange(async (value) => {
                        this.plugin.settings.targetFolder = value.trim();
                        await this.plugin.saveSettings();
                    }),
            )
            .addButton((button) =>
                button
                    .setButtonText('Browse')
                    .onClick(() => {
                        new FolderSuggestModal(this.app, async (folder) => {
                            this.plugin.settings.targetFolder = folder.path;
                            await this.plugin.saveSettings();
                            this.display();
                        }).open();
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

class FolderSuggestModal extends FuzzySuggestModal<TFolder> {
    onChoose: (folder: TFolder) => void;

    constructor(app: App, onChoose: (folder: TFolder) => void) {
        super(app);
        this.onChoose = onChoose;
        this.setPlaceholder('Select a folder...');
    }

    getItems(): TFolder[] {
        return this.app.vault.getAllLoadedFiles()
            .filter((file): file is TFolder => file instanceof TFolder);
    }

    getItemText(folder: TFolder): string {
        return folder.path;
    }

    onChooseItem(folder: TFolder): void {
        this.onChoose(folder);
    }
}
