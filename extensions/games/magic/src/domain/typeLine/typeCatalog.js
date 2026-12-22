export const CORE_SUPERTYPES = ['Legendary', 'Basic'];
export const RARE_SUPERTYPES = ['Snow', 'World', 'Ongoing'];

export const CORE_TYPES = [
    'Creature', 'Instant', 'Sorcery', 'Artifact',
    'Enchantment', 'Land', 'Planeswalker', 'Token'
];
export const RARE_TYPES = ['Kindred', 'Emblem', 'Battle', 'Dungeon'];
export const EXTENDED_TYPES = [
    'Plane', 'Vanguard', 'Scheme', 'Phenomenon', 'Conspiracy'
];

export const CANONICAL_SUPER_ORDER = [
    'Basic', 'Legendary', 'Snow', 'World', 'Ongoing',
    'Token', 'Kindred', 'Enchantment', 'Artifact', 'Land', 'Creature',
    'Planeswalker', 'Battle', 'Instant', 'Sorcery', 'Emblem', 'Dungeon',
    'Plane', 'Vanguard', 'Scheme', 'Phenomenon', 'Conspiracy'
];

export const ALL_SUPERTYPES = [...CORE_SUPERTYPES, ...RARE_SUPERTYPES];
export const ALL_BASE_TYPES = [...CORE_TYPES, ...RARE_TYPES, ...EXTENDED_TYPES];

export const LEGENDARY_LIKELY_TYPES = new Set([
    'Creature', 'Artifact', 'Land', 'Planeswalker', 'Enchantment'
]);

export const TOKEN_CARD_TYPES = ['Creature', 'Artifact', 'Enchantment'];
export const KINDRED_CARD_TYPES = ['Instant', 'Sorcery', 'Enchantment', 'Artifact'];

export const TOKEN_ARTIFACT_PRESETS = ['Treasure', 'Food', 'Clue', 'Blood', 'Map'];

export const BASIC_LANDS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
export const BASIC_LAND_BY_COLOR = {
    w: 'Plains',
    u: 'Island',
    b: 'Swamp',
    r: 'Mountain',
    g: 'Forest'
};

export const ARTIFACT_SUBTYPES = [
    'Equipment', 'Vehicle', 'Treasure', 'Food', 'Clue', 'Blood', 'Map', 'Powerstone'
];
export const ARTIFACT_CREATURE_SUBTYPES = [
    'Construct', 'Golem', 'Thopter', 'Myr', 'Servo', 'Drone'
];
export const ENCHANTMENT_SUBTYPES = [
    'Aura', 'Saga', 'Class', 'Room', 'Case', 'Curse', 'Shrine'
];
export const LAND_SUBTYPES = [
    'Plains', 'Island', 'Swamp', 'Mountain', 'Forest',
    'Desert', 'Gate', 'Cave', 'Town', 'Locus'
];
export const INSTANT_SUBTYPES = ['Arcane', 'Lesson', 'Trap', 'Adventure'];
export const SORCERY_SUBTYPES = ['Arcane', 'Lesson', 'Adventure', 'Omen'];
export const BATTLE_SUBTYPES = ['Siege'];
export const DUNGEON_SUBTYPES = ['Undercity'];

export const PLANESWALKERS_BY_COLOR = {
    w: ['Ajani', 'Elspeth', 'Gideon', 'Basri', 'Teyo'],
    u: ['Jace', 'Teferi', 'Narset', 'Mu Yanling', 'Tamiyo'],
    b: ['Liliana', 'Sorin', 'Ashiok', 'Ob Nixilis', 'Vraska'],
    r: ['Chandra', 'Sarkhan', 'Koth', 'Jaya', 'Tibalt'],
    g: ['Nissa', 'Garruk', 'Vivien', 'Freyalise', 'Wrenn']
};
export const DEFAULT_PLANESWALKERS = [
    'Ajani', 'Jace', 'Liliana', 'Chandra', 'Nissa', 'Elspeth', 'Teferi', 'Garruk'
];

export const RACES_BY_COLOR = {
    w: ['Human', 'Angel', 'Spirit', 'Cat', 'Bird', 'Kor', 'Fox', 'Griffin'],
    u: ['Human', 'Merfolk', 'Spirit', 'Bird', 'Faerie', 'Sphinx', 'Illusion', 'Drake'],
    b: ['Human', 'Zombie', 'Vampire', 'Demon', 'Skeleton', 'Rat', 'Horror', 'Bat'],
    r: ['Human', 'Goblin', 'Dragon', 'Dwarf', 'Giant', 'Devil', 'Elemental', 'Phoenix'],
    g: ['Elf', 'Human', 'Beast', 'Elemental', 'Treefolk', 'Wolf', 'Spider', 'Hydra'],
    c: ['Eldrazi', 'Spirit', 'Dragon', 'Elemental']
};

export const CLASSES_BY_COLOR = {
    w: ['Soldier', 'Cleric', 'Knight', 'Advisor', 'Artificer', 'Scout'],
    u: ['Wizard', 'Rogue', 'Artificer', 'Scout', 'Pirate', 'Ninja'],
    b: ['Warlock', 'Cleric', 'Rogue', 'Assassin', 'Knight', 'Mercenary'],
    r: ['Warrior', 'Shaman', 'Wizard', 'Berserker', 'Artificer', 'Pirate'],
    g: ['Druid', 'Warrior', 'Scout', 'Shaman', 'Ranger', 'Archer'],
    c: ['Warrior', 'Wizard', 'Artificer', 'Scout']
};

export const DEFAULT_RACES = [
    'Human', 'Elf', 'Goblin', 'Zombie', 'Spirit', 'Dragon',
    'Angel', 'Beast', 'Vampire', 'Merfolk', 'Elemental', 'Bird',
    'Cat', 'Giant', 'Dwarf', 'Wolf', 'Demon', 'Horror',
    'Spider', 'Snake', 'Insect', 'Treefolk', 'Faerie', 'Skeleton',
    'Rat', 'Drake', 'Hydra', 'Sphinx', 'Devil', 'Orc',
    'Ogre', 'Minotaur', 'Wurm', 'Fungus', 'Lizard', 'Griffin',
    'Kor', 'Phoenix', 'Illusion', 'Bat', 'Fox', 'Eldrazi',
    'Dinosaur', 'Sliver', 'Phyrexian', 'Saproling', 'Plant', 'Wall',
    'Gargoyle', 'Shade', 'Specter', 'Kithkin', 'Centaur', 'Satyr',
    'Dryad', 'Viashino', 'Loxodon', 'Leonin', 'Vedalken', 'Werewolf'
];

export const DEFAULT_CLASSES = [
    'Warrior', 'Wizard', 'Knight', 'Rogue', 'Cleric', 'Druid',
    'Soldier', 'Shaman', 'Warlock', 'Artificer', 'Scout', 'Assassin',
    'Advisor', 'Archer', 'Barbarian', 'Bard', 'Berserker', 'Citizen',
    'Mercenary', 'Monk', 'Ninja', 'Noble', 'Peasant', 'Pirate',
    'Ranger', 'Rebel', 'Samurai', 'Detective', 'Doctor', 'Pilot',
    'Mystic', 'Nomad'
];

export const ALL_CREATURE_RACES = uniqueList([
    ...DEFAULT_RACES,
    ...Object.values(RACES_BY_COLOR).flat()
]);

export const ALL_CREATURE_CLASSES = uniqueList([
    ...DEFAULT_CLASSES,
    ...Object.values(CLASSES_BY_COLOR).flat()
]);

export const ALL_PLANESWALKERS = uniqueList([
    ...DEFAULT_PLANESWALKERS,
    ...Object.values(PLANESWALKERS_BY_COLOR).flat()
]);

export const SUBTYPES_BY_BASE_TYPE = {
    Artifact: ARTIFACT_SUBTYPES,
    Enchantment: ENCHANTMENT_SUBTYPES,
    Land: LAND_SUBTYPES,
    Instant: INSTANT_SUBTYPES,
    Sorcery: SORCERY_SUBTYPES,
    Battle: BATTLE_SUBTYPES,
    Dungeon: DUNGEON_SUBTYPES,
    Planeswalker: DEFAULT_PLANESWALKERS
};

export const CONTEXT_MODIFIERS = {
    Creature: ['Legendary', 'Artifact', 'Enchantment'],
    Artifact: ['Creature', 'Legendary', 'Land', 'Enchantment'],
    Enchantment: ['Creature', 'Legendary', 'Artifact'],
    Land: ['Basic', 'Legendary', 'Artifact', 'Snow']
};

const PARENT_TYPE_ENTRIES = [
    ...ARTIFACT_SUBTYPES.map(subtype => [subtype, ['Artifact']]),
    ...ENCHANTMENT_SUBTYPES.map(subtype => [subtype, ['Enchantment']]),
    ...LAND_SUBTYPES.map(subtype => [subtype, ['Land']]),
    ...BATTLE_SUBTYPES.map(subtype => [subtype, ['Battle']]),
    ...DUNGEON_SUBTYPES.map(subtype => [subtype, ['Dungeon']]),
    ...ALL_PLANESWALKERS.map(subtype => [subtype, ['Planeswalker']]),
    ...ARTIFACT_CREATURE_SUBTYPES.map(subtype => [subtype, ['Artifact', 'Creature']]),
    ...ALL_CREATURE_RACES.map(subtype => [subtype, ['Creature']]),
    ...ALL_CREATURE_CLASSES.map(subtype => [subtype, ['Creature']]),
    ...uniqueList([...INSTANT_SUBTYPES, ...SORCERY_SUBTYPES])
        .map(subtype => [subtype, ['Instant']])
];

const SUBTYPE_PARENTS = new Map(
    PARENT_TYPE_ENTRIES.map(([subtype, parents]) => [subtype.toLowerCase(), parents])
);

const SPELL_SUBTYPES = new Set(
    [...INSTANT_SUBTYPES, ...SORCERY_SUBTYPES].map(s => s.toLowerCase())
);

export function uniqueList(items) {
    const seen = new Set();
    const result = [];
    for (const item of items) {
        const key = item.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        result.push(item);
    }
    return result;
}

export function requiredParentTypes(subtype, activeSuperTokens, projectParentMap) {
    const key = subtype.toLowerCase();
    const hasKindred = activeSuperTokens.has('kindred');
    const hasSpell = activeSuperTokens.has('instant') || activeSuperTokens.has('sorcery');
    if (SPELL_SUBTYPES.has(key)) return hasSpell ? [] : ['Instant'];
    const parents = SUBTYPE_PARENTS.get(key) ?? projectParentMap?.get(key) ?? [];
    if (!hasKindred) return parents;
    return parents.filter(type => type !== 'Creature');
}
