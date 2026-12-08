const L = localize('game-magic-statistics');

export const REMOVAL_METHODS = [
    { id: 'destroy', label: () => L`Destroy`, tag: 'removal-destroy' },
    { id: 'exile', label: () => L`Exile`, tag: 'removal-exile' },
    { id: 'damage', label: () => L`Damage`, tag: 'burn-creature' },
    { id: 'fight', label: () => L`Fight`, tag: 'removal-fight' },
    { id: 'shrink', label: () => L`−X/−X`, tag: 'removal-toughness' },
    { id: 'pacifism', label: () => L`Pacifism`, tag: 'pacifism' },
    { id: 'bounce', label: () => L`Bounce`, tag: 'removal-bounce' },
    { id: 'sacrifice', label: () => L`Sacrifice`, tag: 'removal-sacrifice' },
    { id: 'tuck', label: () => L`Tuck`, tag: 'removal-tuck' },
    { id: 'sweeper', label: () => L`Sweeper`, tag: 'sweeper' }
];
const CREATURE_REMOVAL_TAGS = ['removal-creature', 'creaturefall'];
const REMOVAL_TAGS = [
    ...CREATURE_REMOVAL_TAGS, ...REMOVAL_METHODS.map(method => method.tag),
    'removal-nonland', 'removal-artifact', 'removal-enchantment',
    'removal-planeswalker', 'removal-land', 'spot-removal', 'repeatable-removal'
];

export function removalMethodCategories() {
    return REMOVAL_METHODS.map(method => ({ id: method.id, label: method.label() }));
}

export function removalMethods(tags) {
    const methods = REMOVAL_METHODS.filter(method => tags.has(method.tag));
    return methods.map(method => method.id);
}

export function isRemoval(tags) {
    return REMOVAL_TAGS.some(tag => tags.has(tag));
}

export function isCreatureRemoval(tags) {
    return CREATURE_REMOVAL_TAGS.some(tag => tags.has(tag));
}
