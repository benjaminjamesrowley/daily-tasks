// readonly guarantees we do not accidently update this list
// JavaScript treats Sun as 0 and Sat as 6
export const VALID_DAYS: readonly string[] = [
    'su', 'mo', 'tu', 'we', 'th', 'fr', 'sa'
];

export const RULE_TYPES = {
    DAILY: 'daily',
    WEEKLY: 'weekly',
    MONTHLY: 'monthly',
    EVERY_N_DAYS: 'every-n-days',
} as const;
