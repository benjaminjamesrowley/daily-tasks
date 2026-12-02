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


export function parseDate(s: string): Date | null {

    const match = s.match(/^(\d{4})-(\d{2})-(\d{2})/);

    if (!match) {
        return null;
    }

    const [, year, month, day] = match;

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
