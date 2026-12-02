import { VALID_DAYS, RULE_TYPES } from './constants';

import { moment } from 'obsidian';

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
    // Don't attempt to parse an invalid format
    if (validateDateFormat(format) !== null) return null;

    // Check whether the format uses a two-digit year
    const formatWithoutLiterals = format.replace(/\[[^\]]*\]/g, '');

    const hasTwoDigitYear = /(^|[^Y])YY([^Y]|$)/.test(formatWithoutLiterals);

    // Try progressively longer prefixes of the filename
    // This allows us to have text after the date without tripping Moment's strict parsing
    for (let i = 1; i <= filename.length; i++) {
        const candidate = filename.slice(0, i);
        const nextCharacter = filename[i];

        // Don't accept a partial match in the middle of a word or number
        if (nextCharacter && /[a-zA-Z0-9]/.test(nextCharacter)) {
            continue;
        }

        // Attempt strict parsing
        const parsed = moment(candidate, format, true); // true ensures exact candidate match; avoids unexpected behaviour

        if (!parsed.isValid()) continue;

        // Interpret all two-digit years as 2000s
        if (hasTwoDigitYear && parsed.year() < 2000) {
            parsed.add(100, 'years');
        }

        // Return a UTC JavaScript Date
        return new Date(Date.UTC(
            parsed.year(),
            parsed.month(),
            parsed.date()
        ));
    }

    return null;
}


export function validateDateFormat(format: string): string | null {
    const tokens = [
        'YYYY', 'YY',
        'MMMM', 'MMM', 'MM', 'M',
        'dddd', 'ddd',
        'Do', 'DD', 'D',
    ];

    const counts: Record<string, number> = {
        year: 0,
        month: 0,
        day: 0,
        weekday: 0,
    };

    let i = 0;
    while (i < format.length) {
        const char = format[i];

        // Skip literal text enclosed in square brackets
        if (char === '[') {
            const closingBracket = format.indexOf(']', i + 1);

            if (closingBracket === -1) {
                return 'Unclosed square bracket.';
            }

            i = closingBracket + 1;
            continue;
        }

        if (char === ']') {
            return 'Unexpected closing square bracket.';
        }

        // Match the next supported token
        const token = tokens.find(token => format.startsWith(token, i));

        if (token) {
            if (token === 'YYYY' || token === 'YY') {
                counts.year++;
            } else if (['M', 'MM', 'MMM', 'MMMM'].includes(token)) {
                counts.month++;
            } else if (['D', 'DD', 'Do'].includes(token)) {
                counts.day++;
            } else {
                counts.weekday++;
            }

            i += token.length;
            continue;
        }

        // Unrecognised letters are unsupported tokens
        if (/[a-zA-Z]/.test(char)) {
            return `Unsupported token beginning with "${char}".`;
        }

        // Punctuation, spaces and other non-letter characters are fine
        i++;
    }

    // Check that each required component appears exactly once
    if (counts.year !== 1) {
        return 'The format must contain exactly one year token (YYYY or YY).';
    }

    if (counts.month !== 1) {
        return 'The format must contain exactly one month token (M, MM, MMM or MMMM).';
    }

    if (counts.day !== 1) {
        return 'The format must contain exactly one day token (D, DD or Do).';
    }

    if (counts.weekday > 1) {
        return 'The format can contain at most one weekday token (ddd or dddd).';
    }

    return null;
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
