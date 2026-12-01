import { VALID_DAYS, RULE_TYPES } from './constants';
import type { Task, RepeatRule } from './parser';

export function isTaskDue(task: Task, date: Date): boolean {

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

        return false;
    });
}
