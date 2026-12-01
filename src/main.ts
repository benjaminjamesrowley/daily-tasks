import { Notice, Plugin } from 'obsidian';

export default class MyPlugin extends Plugin {

    async onload() {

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

}
