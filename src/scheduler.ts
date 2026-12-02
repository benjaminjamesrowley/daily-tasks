import { VALID_DAYS, RULE_TYPES } from './constants';
import type { Task, RepeatRule } from './parser';

export function isTaskDue(
    task: Task,
    date: Date,
    // map of relevant dates and their completed tasks
    completedTasksByDate: Map<string, Set<string>>
): boolean {

    return task.rules.some(rule => { // some returns true if any of the rules are satisfied
        if (rule.type === RULE_TYPES.DAILY) {
            return true;
        }
        if (rule.type === RULE_TYPES.WEEKLY) {
            const today = VALID_DAYS[date.getUTCDay()];

            return rule.days.includes(today);
        }
        if (rule.type === RULE_TYPES.MONTHLY) {
            const today = date.getUTCDate();

            return rule.days.includes(today);
        }
        if (rule.type === RULE_TYPES.EVERY_N_DAYS) {
            // NOTE: ! because we want to add the task if it has **not** been completed recently
            return !wasCompletedRecently(
                task,
                date,
                rule.interval,
                completedTasksByDate
            );
        }
        return false;
    });
}


function wasCompletedRecently(
    task: Task,
    date: Date,
    interval: number,
    completedTasksByDate: Map<string, Set<string>>
): boolean {
    // checks with a given task was completed within the given number of previous days
    // i starts at 1 because we ignore today
    for (let i = 1; i <= interval; i++) {
        const previousDate = new Date(date);
        previousDate.setUTCDate(date.getUTCDate() - i);
        const dateString = previousDate.toISOString().slice(0, 10);
        if (completedTasksByDate.get(dateString)?.has(task.name)) {
            return true;
        }
    }

    return false;
}
