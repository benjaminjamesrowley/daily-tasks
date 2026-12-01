import { Notice, Plugin, TFile } from 'obsidian';

import {
    DEFAULT_SETTINGS,
    DailyTasksSettingTab,
} from './settings';

import type { MyPluginSettings } from './settings';

import { parseTasks } from './parser';

export default class MyPlugin extends Plugin {
	settings!: MyPluginSettings;
    async onload() {
		await this.loadSettings();
		this.addSettingTab(new DailyTasksSettingTab(this.app, this));

		this.addCommand({
			id: 'read-task-bank',
			name: 'Read task bank',
			callback: async () => {

				// get path specified by user in settings
				const path = this.settings.taskBankPath.trim();

				if (!path) {
					new Notice('Please select a task bank file in settings.');
					return;
				}

				const file = this.app.vault.getAbstractFileByPath(path);

				if (!(file instanceof TFile)) {
					new Notice(`Could not find task bank file: ${path}`);
					return;
				}

				const content = await this.app.vault.read(file);

				const tasks = parseTasks(content);

				if (tasks.length === 0) {
					new Notice('No unchecked tasks found in task bank.');
					return;
				}

				const taskNames = tasks.map(task => task.name).join('\n');

				new Notice(`Found ${tasks.length} tasks:\n${taskNames}`, 8000);
			},
		});

        this.addCommand({
            id: 'read-current-note-date',
            name: 'Read current note date',

            callback: () => {

                // Get the currently active file
                const file = this.app.workspace.getActiveFile();

                if (!file) {
                    new Notice('Error: No active note found.');
                    return;
                }

                // Extract the date from the filename
				// NOTE: basename excludes ".md"
                const match = file.basename.match(/^(\d{4})-(\d{2})-(\d{2})/);

                if (!match) {
                    new Notice('Error: Note title does not begin with a valid date (YYYY-MM-DD).');
                    return;
                }

                const [, year, month, day] = match;

                // Validate that the date actually exists
                const date = new Date(Date.UTC(
                    Number(year),
                    Number(month) - 1,
                    Number(day)
                ));

                if (
                    date.getUTCFullYear() !== Number(year) ||
                    date.getUTCMonth() !== Number(month) - 1 ||
                    date.getUTCDate() !== Number(day)
                ) {
                    new Notice('Error: Invalid date in note title.');
                    return;
                }

                // extract weekday
				const weekdays = [
					'Sunday',
					'Monday',
					'Tuesday',
					'Wednesday',
					'Thursday',
					'Friday',
					'Saturday'
				];

				const weekday = weekdays[date.getUTCDay()];

				// Display the extracted date and weekday
				new Notice(`${year}-${month}-${day} is a ${weekday}`);

            },
        });

	}

    onunload() {}

	async loadSettings() {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			(await this.loadData()) as Partial<MyPluginSettings>,
		);
	};

	async saveSettings() {
		await this.saveData(this.settings);
	};

}
