import { projectDefinitions } from './projectMechanics.js';

const L = localize('game-magic');

const RARE_RARITIES = new Set(['rare', 'mythic', 'special']);
const TYPECYCLING = /cycling$/i;
const LANDWALK = /.+walk$/i;

export const EVERGREEN_MECHANICS = new Set([
    'deathtouch', 'defender', 'double strike', 'enchant', 'equip', 'first strike',
    'flash', 'flying', 'haste', 'hexproof', 'hexproof from', 'indestructible',
    'lifelink', 'menace', 'mill', 'protection', 'reach', 'scry', 'trample', 'vigilance'
]);

export const DECIDUOUS_MECHANICS = new Set([
    'affinity', 'blood', 'clue', 'convoke', 'crew', 'cycling', 'delve', 'flashback',
    'food', 'goad', 'investigate', 'kicker', 'landwalk', 'map', 'multikicker',
    'phasing', 'powerstone', 'proliferate', 'prowess', 'shroud', 'split second',
    'surveil', 'transform', 'treasure', 'typecycling', 'ward'
]);

export const DEFAULT_COMMON_REMINDER_POLICY = 'nonEvergreen';
export const DEFAULT_RARE_REMINDER_POLICY = 'custom';

export const REMINDER_POLICY_OPTIONS = [
    { id: 'all', name: L`All` },
    { id: 'nonEvergreen', name: L`Non-evergreen` },
    { id: 'set', name: L`Set & custom` },
    { id: 'custom', name: L`Custom only` },
    { id: 'none', name: L`None` }
];

const INCLUDED_TIERS = {
    all: new Set(['custom', 'set', 'deciduous', 'evergreen']),
    nonEvergreen: new Set(['custom', 'set', 'deciduous']),
    set: new Set(['custom', 'set']),
    custom: new Set(['custom']),
    none: new Set()
};

export function isEvergreen(name) {
    return EVERGREEN_MECHANICS.has(name.toLowerCase());
}

export function isDeciduous(name) {
    const key = name.toLowerCase();
    return DECIDUOUS_MECHANICS.has(key) || TYPECYCLING.test(key) || LANDWALK.test(key);
}

export function isCustomMechanic(name, project, kind = 'keywords') {
    if (!project) return false;
    const key = name.toLowerCase();
    const entries = projectDefinitions(project)[kind] ?? [];
    return entries.some(entry => !entry.disabled && entry.name.toLowerCase() === key);
}

export function mechanicTier(name, isCustom = false) {
    if (isCustom) return 'custom';
    if (isEvergreen(name)) return 'evergreen';
    if (isDeciduous(name)) return 'deciduous';
    return 'set';
}

function isRareRarity(rarity) {
    return RARE_RARITIES.has((rarity || 'common').toLowerCase());
}

function includedTiersFor(rarity, project) {
    const rare = isRareRarity(rarity);
    const policy = rare ? project?.rareReminderPolicy : project?.commonReminderPolicy;
    const fallback = rare ? DEFAULT_RARE_REMINDER_POLICY : DEFAULT_COMMON_REMINDER_POLICY;
    return INCLUDED_TIERS[policy] ?? INCLUDED_TIERS[fallback];
}

export function shouldRecommendReminder(name, {
    rarity = 'common',
    project = null,
    kind = 'keywords',
    isCustom
} = {}) {
    const custom = isCustom ?? isCustomMechanic(name, project, kind);
    return includedTiersFor(rarity, project).has(mechanicTier(name, custom));
}
