import {
    ALL_BASE_TYPES, ALL_CREATURE_CLASSES, ALL_CREATURE_RACES, ALL_PLANESWALKERS,
    ALL_SUPERTYPES, ARTIFACT_CREATURE_SUBTYPES, ARTIFACT_SUBTYPES, BASIC_LAND_BY_COLOR,
    BASIC_LANDS, CLASSES_BY_COLOR, CONTEXT_MODIFIERS, CORE_SUPERTYPES, CORE_TYPES,
    DEFAULT_CLASSES, DEFAULT_PLANESWALKERS, DEFAULT_RACES, EXTENDED_TYPES,
    KINDRED_CARD_TYPES, LEGENDARY_LIKELY_TYPES, PLANESWALKERS_BY_COLOR, RACES_BY_COLOR,
    RARE_SUPERTYPES, RARE_TYPES, SUBTYPES_BY_BASE_TYPE, TOKEN_ARTIFACT_PRESETS,
    TOKEN_CARD_TYPES, uniqueList
} from './typeCatalog.js';
import { hasToken, wordsOf } from './typeLineParser.js';

const L = localize('type-line');

const INITIAL_RACE_LIMIT = 14;
const EXPANDED_RACE_LIMIT = 45;
const INITIAL_CLASS_LIMIT = 12;
const EXPANDED_CLASS_LIMIT = 32;
const MAX_FILTER_RESULTS = 12;

export const KNOWN_CLASS_KEYS = new Set(
    ALL_CREATURE_CLASSES.map(item => item.toLowerCase())
);

function interleaveLists(lists) {
    const interleaved = [];
    const maxLen = Math.max(0, ...lists.map(list => list.length));
    for (let index = 0; index < maxLen; index++)
        interleaved.push(...lists.map(list => list[index]).filter(Boolean));
    return interleaved;
}

function prioritizeByColors(colorKeys, byColor, fallback) {
    if (!colorKeys.length) return fallback;
    const lists = colorKeys.map(color => byColor[color] ?? []);
    return uniqueList([...interleaveLists(lists), ...fallback]);
}

function orderedBasicLands(colorKeys) {
    const matched = colorKeys.map(color => BASIC_LAND_BY_COLOR[color]).filter(Boolean);
    return uniqueList([...matched, ...BASIC_LANDS]);
}

function superChip(value, superType, extra = {}) {
    const active = hasToken(superType, value);
    return { kind: 'super', value, label: value, active, ...extra };
}

function modifierChip(value, superType) {
    return superChip(value, superType, { label: `+ ${value}`, modifier: true });
}

function subChip(value, subType, projectKeys, extra = {}) {
    return {
        kind: 'sub',
        value,
        label: value,
        active: hasToken(subType, value),
        inProject: projectKeys?.has(value.toLowerCase()) ?? false,
        ...extra
    };
}

function comboChip(label, superType, subType, extra = {}) {
    return { kind: 'combo', label, superType, subType, ...extra };
}

function modifierChipsFor(base, superType) {
    const modifiers = CONTEXT_MODIFIERS[base] ?? [];
    return modifiers
        .filter(token => !hasToken(superType, token))
        .map(token => modifierChip(token, superType));
}

function rankMatch(label, query, inContext) {
    const lower = label.toLowerCase();
    const contextBias = inContext ? 0 : 10;
    if (lower === query) return contextBias;
    if (lower.startsWith(query)) return contextBias + 1;
    return contextBias + 2;
}

function addLowerKeys(keys, items) {
    for (const item of items) keys.add(item.toLowerCase());
}

function contextSubtypeKeys(bases, projectSubtypes) {
    const keys = new Set();
    if (bases.includes('Creature') || bases.includes('Kindred')) {
        addLowerKeys(keys, ALL_CREATURE_RACES);
        addLowerKeys(keys, ALL_CREATURE_CLASSES);
        if (bases.includes('Artifact')) addLowerKeys(keys, ARTIFACT_CREATURE_SUBTYPES);
    }
    for (const base of bases) {
        addLowerKeys(keys, SUBTYPES_BY_BASE_TYPE[base] ?? []);
        addLowerKeys(keys, projectSubtypes.byType.get(base) ?? []);
    }
    return keys;
}

export function buildFilteredSection(superType, subType, query, bases, projectSubtypes) {
    const needle = query.toLowerCase();
    const projectKeys = new Set(projectSubtypes.all.map(item => item.toLowerCase()));
    const scopedKeys = contextSubtypeKeys(bases, projectSubtypes);
    const allSubtypes = uniqueList([
        ...projectSubtypes.all, ...ALL_CREATURE_RACES, ...ALL_CREATURE_CLASSES,
        ...ARTIFACT_CREATURE_SUBTYPES, ...ARTIFACT_SUBTYPES,
        ...SUBTYPES_BY_BASE_TYPE.Enchantment, ...SUBTYPES_BY_BASE_TYPE.Land,
        ...SUBTYPES_BY_BASE_TYPE.Instant, ...SUBTYPES_BY_BASE_TYPE.Sorcery,
        ...SUBTYPES_BY_BASE_TYPE.Battle, ...SUBTYPES_BY_BASE_TYPE.Dungeon,
        ...ALL_PLANESWALKERS
    ]);
    const candidates = [
        ...ALL_SUPERTYPES.map(value => superChip(value, superType)),
        ...ALL_BASE_TYPES.map(value => superChip(value, superType)),
        ...allSubtypes.map(value => subChip(value, subType, projectKeys))
    ];
    const items = candidates
        .filter(item => item.label.toLowerCase().includes(needle))
        .sort((a, b) => {
            const aIn = a.kind === 'sub' && scopedKeys.has(a.value.toLowerCase());
            const bIn = b.kind === 'sub' && scopedKeys.has(b.value.toLowerCase());
            return rankMatch(a.label, needle, aIn) - rankMatch(b.label, needle, bIn);
        })
        .slice(0, MAX_FILTER_RESULTS);
    return [{ id: 'filter', label: L`Matches`, items }];
}

export function buildCoreTypeSection(superType, isLegendary, canExpand) {
    const items = CORE_TYPES.map(type => {
        const likely = LEGENDARY_LIKELY_TYPES.has(type);
        if (type === 'Planeswalker' && !hasToken(superType, 'Planeswalker')) {
            return comboChip('Planeswalker', 'Legendary Planeswalker', '', {
                suggested: isLegendary
            });
        }
        return superChip(type, superType, {
            suggested: isLegendary && likely,
            dimmed: isLegendary && !likely
        });
    });
    const supertypes = isLegendary
        ? CORE_SUPERTYPES.filter(type => type !== 'Basic')
        : CORE_SUPERTYPES;
    items.push(...supertypes.map(type => superChip(type, superType, { subtle: true })));
    return { id: 'types', label: L`Types`, items, inlineToggle: canExpand };
}

export function buildExpandedTypeSections(superType) {
    const rareItems = [
        ...RARE_SUPERTYPES.map(value => superChip(value, superType, { subtle: true })),
        ...RARE_TYPES.map(value => superChip(value, superType, { subtle: true }))
    ];
    const extendedItems = EXTENDED_TYPES.map(value =>
        superChip(value, superType, { subtle: true })
    );
    return [
        { id: 'rare-types', label: L`More types`, items: rareItems },
        {
            id: 'extended-types',
            label: L`Extended`,
            items: extendedItems,
            inlineToggle: true
        }
    ];
}

export function buildBasicLandSection(
    colorKeys, superType, subType, hasLand, projectKeys
) {
    const lands = orderedBasicLands(colorKeys);
    const snowChip = hasToken(superType, 'Snow')
        ? []
        : [modifierChip('Snow', superType)];
    if (!hasLand) {
        const items = lands.map(land =>
            comboChip(`Basic Land — ${land}`, 'Basic Land', land, { suggested: true })
        );
        return {
            id: 'basic-lands',
            label: L`Basic Land`,
            items: [...items, ...snowChip]
        };
    }
    const items = lands.map(land =>
        subChip(land, subType, projectKeys, { suggested: !subType })
    );
    return { id: 'basic-lands', label: L`Basic Land`, items: [...items, ...snowChip] };
}

export function buildTokenSections(superType) {
    const legendaryChip = hasToken(superType, 'Legendary')
        ? []
        : [modifierChip('Legendary', superType)];
    const typeItems = [
        ...TOKEN_CARD_TYPES.map(type => superChip(type, superType, { suggested: true })),
        ...legendaryChip
    ];
    const presetItems = TOKEN_ARTIFACT_PRESETS.map(preset =>
        comboChip(`Artifact — ${preset}`, 'Token Artifact', preset)
    );
    return [
        { id: 'token-types', label: L`Token Type`, items: typeItems },
        { id: 'token-presets', label: L`Common Tokens`, items: presetItems }
    ];
}

export function buildKindredSection(superType) {
    const items = KINDRED_CARD_TYPES.map(type =>
        superChip(type, superType, { suggested: true })
    );
    return { id: 'kindred-types', label: L`Kindred Type`, items };
}

function orderedCreatureRaces(colorKeys, bases, projectSubtypes) {
    const projectCreatures = projectSubtypes.byType.get('Creature') ?? [];
    const projectRaces = projectCreatures.filter(
        item => !KNOWN_CLASS_KEYS.has(item.toLowerCase())
    );
    const colorRaces = prioritizeByColors(colorKeys, RACES_BY_COLOR, DEFAULT_RACES);
    const artifactRaces = bases.includes('Artifact') ? ARTIFACT_CREATURE_SUBTYPES : [];
    return uniqueList([...projectRaces, ...artifactRaces, ...colorRaces]);
}

function orderedCreatureClasses(colorKeys, projectSubtypes) {
    const projectCreatures = projectSubtypes.byType.get('Creature') ?? [];
    const projectClasses = projectCreatures.filter(
        item => KNOWN_CLASS_KEYS.has(item.toLowerCase())
    );
    const colorClasses = prioritizeByColors(colorKeys, CLASSES_BY_COLOR, DEFAULT_CLASSES);
    return uniqueList([...projectClasses, ...colorClasses]);
}

function defaultCreatureMode(subType) {
    const tokens = wordsOf(subType);
    if (!tokens.length) return 'race';
    const onlyClasses = tokens.every(token => KNOWN_CLASS_KEYS.has(token.toLowerCase()));
    return onlyClasses ? 'race' : 'class';
}

function creaturePool(isRace, context) {
    const { colorKeys, bases, projectSubtypes, expanded } = context;
    const all = isRace
        ? orderedCreatureRaces(colorKeys, bases, projectSubtypes)
        : orderedCreatureClasses(colorKeys, projectSubtypes);
    const initialLimit = isRace ? INITIAL_RACE_LIMIT : INITIAL_CLASS_LIMIT;
    const expandedLimit = isRace ? EXPANDED_RACE_LIMIT : EXPANDED_CLASS_LIMIT;
    const limit = expanded ? expandedLimit : initialLimit;
    return { values: all.slice(0, limit), inlineToggle: all.length > initialLimit };
}

function creatureModifiers(bases, superType, subType, projectKeys) {
    const modifiers = bases.includes('Creature')
        ? modifierChipsFor('Creature', superType)
        : [];
    if (bases.includes('Enchantment') && !hasToken(subType, 'Saga'))
        modifiers.push(subChip('Saga', subType, projectKeys, { modifier: true }));
    return modifiers;
}

function creatureModeToggle(isRace, subType) {
    if (!wordsOf(subType).length) return null;
    return {
        mode: isRace ? 'class' : 'race',
        label: isRace ? L`Classes` : L`Races`
    };
}

export function buildCreatureSection(context) {
    const { superType, subType, bases, creatureMode, projectKeys } = context;
    const isRace = (creatureMode || defaultCreatureMode(subType)) === 'race';
    const { values, inlineToggle } = creaturePool(isRace, context);
    const items = [
        ...values.map(value => subChip(value, subType, projectKeys)),
        ...creatureModifiers(bases, superType, subType, projectKeys)
    ];
    return {
        id: isRace ? 'creature-race' : 'creature-class',
        label: isRace ? L`Race` : L`Class`,
        items,
        inlineToggle,
        modeToggle: creatureModeToggle(isRace, subType)
    };
}

function catalogSubtypesFor(base, colorKeys) {
    if (base === 'Planeswalker') {
        return prioritizeByColors(
            colorKeys, PLANESWALKERS_BY_COLOR, DEFAULT_PLANESWALKERS
        ).slice(0, 10);
    }
    if (base === 'Land') {
        return uniqueList([
            ...orderedBasicLands(colorKeys), ...SUBTYPES_BY_BASE_TYPE.Land
        ]);
    }
    return SUBTYPES_BY_BASE_TYPE[base] ?? [];
}

function buildSpellSection(base, subType, projectSubtypes, projectKeys) {
    const projectItems = projectSubtypes.byType.get(base) ?? [];
    if (!projectItems.length) return null;
    return {
        id: `subtypes-${base.toLowerCase()}`,
        label: base,
        items: projectItems.map(value => subChip(value, subType, projectKeys))
    };
}

export function buildNonCreatureSection(base, context) {
    const { superType, subType, colorKeys, projectSubtypes, projectKeys } = context;
    if (base === 'Instant' || base === 'Sorcery')
        return buildSpellSection(base, subType, projectSubtypes, projectKeys);
    const projectItems = projectSubtypes.byType.get(base) ?? [];
    const combined = uniqueList([
        ...projectItems, ...catalogSubtypesFor(base, colorKeys)
    ]);
    const items = combined.map(value => subChip(value, subType, projectKeys));
    items.push(...modifierChipsFor(base, superType));
    if (!items.length) return null;
    return { id: `subtypes-${base.toLowerCase()}`, label: base, items };
}
