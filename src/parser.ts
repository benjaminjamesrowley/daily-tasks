import { VALID_DAYS, RULE_TYPES } from './constants';

export interface Task {
    name: string;
    rules: RepeatRule[];
}

export type RepeatRule =
    | { type: typeof RULE_TYPES.DAILY }
    | { type: typeof RULE_TYPES.WEEKLY; days: string[] }
    | { type: typeof RULE_TYPES.MONTHLY; days: number[] }
    | { type: typeof RULE_TYPES.EVERY_N_DAYS; interval: number };


function normalise(value: string): string {
    return value.replace(/\s+/g, '').toLowerCase();
}

function parseRule(rule: string): RepeatRule | null {
    const value = normalise(rule);
    // Daily
    if (value === 'd') {
        return { type: RULE_TYPES.DAILY };
    }
    // Weekly
    if (value.startsWith('w:')) {
        const days = [...new Set( // set to make unique
            value
            .slice(2)
            .split(',')
            .map((day) => day.slice(0,2))
        )];
        if (!days.every(day => VALID_DAYS.includes(day))) {
            return null;
        }
        return {
            type: RULE_TYPES.WEEKLY,
            days,
        };
    }
    // Monthly
    if (value.startsWith('m:')) {
        const days = [...new Set(
            value
            .slice(2)
            .split(',')
            .map(Number)
        )];
        if (!days.every(day => Number.isInteger(day) && day > 0)) {
            return null;
        }
        return {
            type: RULE_TYPES.MONTHLY,
            days,
        };
    }
    // Every N days
    if (value.startsWith('n:')) {
        const interval = Number(value.slice(2));
        if (!Number.isInteger(interval) || interval <= 0) {
            return null;
        }
        return {
            type: RULE_TYPES.EVERY_N_DAYS,
            interval,
        };
    }
    return null;
}

// function takes content as a string and outputs a list of tasks. export makes this available to other files
export function parseTasks(content: string): Task[] {

    const lines = content.split('\n');
    const tasks: Task[] = [];

    for (const line of lines) {
        const match = line.match(/^- \[ \] (.+)$/);
        if (!match) {
            continue;
        }
        const taskText = match[1];

        const metadataMatch = taskText.match(/^(.*?)\s*\{(.*?)\}\s*$/);
        if (!metadataMatch) {
            continue;
        }
        const name = metadataMatch[1].trim();
        const metadata = metadataMatch[2];
        const rules = metadata
            .split(';')
            .map(parseRule)
            .filter((rule): rule is RepeatRule => rule !== null);

        if (rules.length > 0) {
            tasks.push({ name, rules });
        }
    }

    return tasks;
}

export function parseDate(filename: string, format: string): Date | null {
    const formats = [
        'YYYY-MM-DD',
        'DD-MM-YY',
        'DD.MM.YYYY',
        'YYYY_MM_DD',
    ];

    if (!formats.includes(format)) return null;

    // Identify the date components in the filename
    const tokens = format.match(/YYYY|YY|MM|DD/g);
    if (!tokens) return null;

    // Build a regular expression from the format
    const pattern = format
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .replace(/YYYY|YY|MM|DD/g, token =>
            token === 'YYYY' ? '(\\d{4})' : '(\\d{2})'
        );

    const match = filename.match(new RegExp(`^${pattern}(?!\\d)`));
    if (!match) return null;

    // Associate the captured values with their respective components
    const values: Record<string, number> = {};

    tokens.forEach((token, index) => {
        values[token] = Number(match[index + 1]);
    });

    // + 2000 to avoid JS treating 0-99 as 1900s
    const year = values['YYYY'] ?? ((values['YY'] ?? NaN) + 2000);
    const month = values['MM'];
    const day = values['DD'];

    // Validate the date
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        return null;
    }

    return date;
}



export function parseCompletedTasks(content: string): string[] {
    // gets all completed tasks ("- [x]") from a given string
    const lines = content.split(/\r?\n/);
    const tasks: string[] = [];

    for (const line of lines) {
        const match = line.match(/^\s*-\s+\[x\]\s+(.+?)\s*$/i);
        if (match) {
            // if "- [ ]" found append everything that comes after
            tasks.push(match[1]);
        }
    }

    return tasks;
}
