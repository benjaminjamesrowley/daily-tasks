import { Notice, Plugin, TFile, TFolder } from 'obsidian';

import {
	DEFAULT_SETTINGS,
    DailyTasksSettingTab,
} from './settings';

import type { MyPluginSettings } from './settings';
import { RULE_TYPES } from './constants';

import { parseTasks, parseDate, parseCompletedTasks } from './parser';
import type { Task } from './parser';
import { isTaskDue } from './scheduler';

export default class MyPlugin extends Plugin {
	settings!: MyPluginSettings;
    async onload() {
		await this.loadSettings();
		this.addSettingTab(new DailyTasksSettingTab(this.app, this));

		this.addCommand({
			id: 'paste-daily-tasks',
			name: 'Paste Daily Tasks',
			callback: async () => {

				// Get active note
				const activeFile = this.app.workspace.getActiveFile();

				if (!activeFile) {
					new Notice('Error: No active note found.');
					return;
				}

				const activeFileName = activeFile.basename;

				const date = parseDate(activeFileName, this.settings.dateFormat);
				if (!date) {
					new Notice('Error: Note title does not begin with a valid date.');
					return;
				}

				// Get task bank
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

				// Read and parse tasks
				const content = await this.app.vault.read(file);
				const tasks = parseTasks(content);

				// Determine which previous dates we need to inspect
				const requiredDates = new Set<string>();
				for (const task of tasks) {
					for (const rule of task.rules) {
						if (rule.type !== RULE_TYPES.EVERY_N_DAYS) {
							continue;
						}
						for (let i = 1; i <= rule.interval; i++) {
							const previousDate = new Date(date);
							previousDate.setUTCDate(date.getUTCDate() - i);
							requiredDates.add(
								previousDate.toISOString().slice(0, 10)
							);
						}
					}
				}

				// Create completion history
				const completedTasksByDate = new Map<string, Set<string>>();
				const targetFolder = this.settings.targetFolder
				// Find relevant Markdown files
				const relevantFiles = this.app.vault.getMarkdownFiles()
					.filter(file =>
						!targetFolder || file.path.startsWith(`${targetFolder}/`)
					)
					.flatMap(file => {
						const previousDate = parseDate(
							file.basename,
							this.settings.dateFormat
						);
						if (!previousDate) return [];
						const dateString = previousDate.toISOString().slice(0, 10);
						return requiredDates.has(dateString)
							? [{ file, date: dateString }]
							: [];
					});
				// Read only relevant files
				// Promise.all() allows the reads to run concurrently rather than waiting for each file to finish before starting the next.
				const previousContents = await Promise.all(
					relevantFiles.map(async entry => ({
						date: entry.date,
						content: await this.app.vault.read(entry.file),
					}))
				);

				// Parse and combine completed tasks
				for (const previousFile of previousContents) {
					const completedTasks = parseCompletedTasks(previousFile.content);
					if (!completedTasksByDate.has(previousFile.date)) {
						completedTasksByDate.set(previousFile.date, new Set());
					}
					const dateTasks = completedTasksByDate.get(previousFile.date)!;
					for (const task of completedTasks) {
						dateTasks.add(task);
					}
				}

				if (tasks.length === 0) {
					new Notice('No tasks found in task bank.');
					return;
				}

				const dueTasks = tasks.filter(task =>
					isTaskDue(task, date, completedTasksByDate)
				);

				await this.pasteTasks(activeFile, dueTasks);
			},
		});

	}

    onunload() {}

	private async pasteTasks(file: TFile, tasks: Task[]): Promise<void> {
		if (tasks.length === 0) {
			new Notice('No tasks are due today.');
			return;
		}

		let addedCount = 0;
		let headingFound = false;

		await this.app.vault.process(file, (content) => {
			const newline = content.includes('\r\n') ? '\r\n' : '\n';
			const lines = content.split(/\r?\n/);

			// Find task names already present in the document
			const existingTasks = new Set<string>();

			for (const line of lines) {
				const match = line.match(/^\s*-\s+\[[ xX]\]\s+(.+?)\s*$/);

				if (match) {
					existingTasks.add(match[1].trim());
				}
			}

			// Prepare new tasks, excluding duplicates
			const newTaskLines: string[] = [];

			for (const task of tasks) {
				if (existingTasks.has(task.name)) continue;

				newTaskLines.push(`- [ ] ${task.name}`);
				existingTasks.add(task.name);
			}

			addedCount = newTaskLines.length;

			if (newTaskLines.length === 0) {
				headingFound = true;
				return content;
			}

			// If no heading was specified, append to the document
			const heading = this.settings.pasteUnder.trim();

			if (!heading) {
				const separator = content.length === 0 || content.endsWith('\n')
					? ''
					: newline;

				return content + separator + newTaskLines.join(newline) + newline;
			}

			// Otherwise, insert immediately below the matching line
			const headingIndex = lines.findIndex(
				line => line.trim() === heading
			);

			if (headingIndex === -1) return content;
			headingFound = true;
			lines.splice(headingIndex + 1, 0, ...newTaskLines);

			return lines.join(newline);
		});

		if (this.settings.pasteUnder.trim() && !headingFound) {
			new Notice(`Could not find "${this.settings.pasteUnder}" in the document.`);
		} else {
			new Notice(`Added ${addedCount} task${addedCount === 1 ? '' : 's'}.`);
		}
	}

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
