import { CANON_ABILITY_WORDS } from 'oracle-of-pie';

export const UPRIGHT_SPACED_HEADERS = new Set([
    'to solve', 'solved', 'visit', 'prize', 'exhaust', 'max speed'
]);

const NUMBERED_ABILITY_WORDS = ['Descend 4', 'Descend 8'];

export const ABILITY_WORDS = [...CANON_ABILITY_WORDS, ...NUMBERED_ABILITY_WORDS]
    .filter(word => !UPRIGHT_SPACED_HEADERS.has(word.toLowerCase()));
