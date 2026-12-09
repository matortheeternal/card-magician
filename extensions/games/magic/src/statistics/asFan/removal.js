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

export const REMOVAL_TARGETS = [
    {
        id: 'creature', label: () => L`Creature`,
        tags: ['removal-creature', 'creaturefall']
    },
    {
        id: 'artifact', label: () => L`Artifact`,
        tags: ['removal-artifact', 'artifactfall']
    },
    { id: 'enchantment', label: () => L`Enchantment`, tags: ['removal-enchantment'] },
    {
        id: 'planeswalker', label: () => L`Planeswalker`,
        tags: ['removal-planeswalker', 'burn-planeswalker']
    },
    { id: 'land', label: () => L`Land`, tags: ['removal-land'] }
];

const REMOVAL_TAGS = [
    ...REMOVAL_METHODS.map(method => method.tag),
    ...REMOVAL_TARGETS.flatMap(target => target.tags),
    'removal-nonland', 'spot-removal', 'repeatable-removal'
];

function hasAny(tags, candidates) {
    return candidates.some(tag => tags.has(tag));
}

export function removalMethodCategories() {
    return REMOVAL_METHODS.map(method => ({ id: method.id, label: method.label() }));
}

export function removalMethods(tags) {
    const methods = REMOVAL_METHODS.filter(method => tags.has(method.tag));
    return methods.map(method => method.id);
}

export function removalTargets(tags) {
    const targets = REMOVAL_TARGETS.filter(target => hasAny(tags, target.tags));
    return targets.map(target => target.id);
}

export function isRemoval(tags) {
    return hasAny(tags, REMOVAL_TAGS);
}

export function removalRecord(tags) {
    return {
        isRemoval: isRemoval(tags),
        removalTargets: removalTargets(tags),
        removalMethods: removalMethods(tags)
    };
}
