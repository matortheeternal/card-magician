import ColorIdentity from '../ColorIdentity.js';
import {
    ALL_BASE_TYPES, ALL_CREATURE_CLASSES, ALL_CREATURE_RACES, ALL_PLANESWALKERS,
    ALL_SUPERTYPES, ARTIFACT_CREATURE_SUBTYPES, ARTIFACT_SUBTYPES, BASIC_LAND_BY_COLOR,
    BASIC_LANDS, CLASSES_BY_COLOR, CORE_SUPERTYPES, CORE_TYPES, DEFAULT_CLASSES,
    DEFAULT_PLANESWALKERS, DEFAULT_RACES, EXTENDED_TYPES, LEGENDARY_LIKELY_TYPES,
    PLANESWALKERS_BY_COLOR, RACES_BY_COLOR, RARE_SUPERTYPES, RARE_TYPES,
    SUBTYPES_BY_BASE_TYPE, uniqueList
} from './typeCatalog.js';
import {
    activeBaseTypes, applyTypeChoice, extractFilterQuery, formatTypeLine,
    hasToken, normalizeTypeLineInput, parseTypeLine, wordsOf
} from './typeLineParser.js';
import { collectProjectSubtypes } from './projectSubtypes.js';

const L = localize('type-line');

const INITIAL_RACE_LIMIT = 14;
const EXPANDED_RACE_LIMIT = 40;
const INITIAL_CLASS_LIMIT = 12;
const EXPANDED_CLASS_LIMIT = 24;
const MAX_FILTER_RESULTS = 12;

const KNOWN_CLASS_KEYS = new Set(
    ALL_CREATURE_CLASSES.map(item => item.toLowerCase())
);

function getFaceColorKeys(face) {
    if (!face) return [];
    const identity = ColorIdentity.fromCardFace(face);
    return identity.getColors().map(color => color.char);
}

function interleaveLists(lists) {
    const interleaved = [];
    const maxLen = Math.max(0, ...lists.map(list => list.length));
    for (let index = 0; index < maxLen; index++) {
        const items = lists.map(list => list[index]).filter(Boolean);
        interleaved.push(...items);
    }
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

function matchesQuery(label, query) {
    return label.toLowerCase().includes(query);
}

function rankMatch(label, query) {
    const lower = label.toLowerCase();
    if (lower === query) return 0;
    if (lower.startsWith(query)) return 1;
    return 2;
}

function buildFilteredSection(superType, subType, query, projectSubtypes) {
    const needle = query.toLowerCase();
    const projectKeys = new Set(projectSubtypes.all.map(item => item.toLowerCase()));
    const candidates = [
        ...ALL_SUPERTYPES.map(value => superChip(value, superType)),
        ...ALL_BASE_TYPES.map(value => superChip(value, superType)),
        ...uniqueList([
            ...projectSubtypes.all,
            ...ALL_CREATURE_RACES,
            ...ALL_CREATURE_CLASSES,
            ...ARTIFACT_CREATURE_SUBTYPES,
            ...ARTIFACT_SUBTYPES,
            ...SUBTYPES_BY_BASE_TYPE.Enchantment,
            ...SUBTYPES_BY_BASE_TYPE.Land,
            ...SUBTYPES_BY_BASE_TYPE.Instant,
            ...SUBTYPES_BY_BASE_TYPE.Sorcery,
            ...SUBTYPES_BY_BASE_TYPE.Battle,
            ...SUBTYPES_BY_BASE_TYPE.Dungeon,
            ...ALL_PLANESWALKERS
        ]).map(value => subChip(value, subType, projectKeys))
    ];
    const items = candidates
        .filter(item => matchesQuery(item.label, needle))
        .sort((a, b) => rankMatch(a.label, needle) - rankMatch(b.label, needle))
        .slice(0, MAX_FILTER_RESULTS);
    return [{ id: 'filter', label: L`Matches`, items }];
}

function buildBasicLandSection(colorKeys, superType, subType, hasLand, projectKeys) {
    const lands = orderedBasicLands(colorKeys);
    if (!hasLand) {
        return {
            id: 'basic-lands',
            label: L`Basic Land`,
            items: lands.map(land =>
                comboChip(`Basic Land — ${land}`, 'Basic Land', land, { suggested: true })
            )
        };
    }
    return {
        id: 'basic-lands',
        label: L`Basic Land`,
        items: lands.map(land =>
            subChip(land, subType, projectKeys, { suggested: !subType })
        )
    };
}

function buildCoreTypeSection(superType, isLegendary, hasBaseType, canExpand) {
    const items = [
        ...CORE_TYPES.map(type => {
            const likely = LEGENDARY_LIKELY_TYPES.has(type);
            const focusLegendary = isLegendary && !hasBaseType;
            return superChip(type, superType, {
                suggested: focusLegendary && likely,
                dimmed: focusLegendary && !likely
            });
        }),
        ...CORE_SUPERTYPES.map(type => superChip(type, superType, { subtle: true }))
    ];
    return { id: 'types', label: L`Types`, items, inlineToggle: canExpand };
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

function buildCreatureSections(context) {
    const { subType, colorKeys, bases, expanded, projectSubtypes, projectKeys } = context;
    const hasSubtype = wordsOf(subType).length > 0;
    if (!hasSubtype) {
        const allRaces = orderedCreatureRaces(colorKeys, bases, projectSubtypes);
        const limit = expanded ? EXPANDED_RACE_LIMIT : INITIAL_RACE_LIMIT;
        const canExpand = allRaces.length > INITIAL_RACE_LIMIT;
        return [{
            id: 'creature-race',
            label: L`Race`,
            items: allRaces.slice(0, limit)
                .map(value => subChip(value, subType, projectKeys)),
            inlineToggle: canExpand
        }];
    }
    const allClasses = orderedCreatureClasses(colorKeys, projectSubtypes);
    const limit = expanded ? EXPANDED_CLASS_LIMIT : INITIAL_CLASS_LIMIT;
    const canExpand = allClasses.length > INITIAL_CLASS_LIMIT;
    return [{
        id: 'creature-class',
        label: L`Class`,
        items: allClasses.slice(0, limit)
            .map(value => subChip(value, subType, projectKeys)),
        inlineToggle: canExpand
    }];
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

function buildSubtypeSectionForBase(base, context) {
    const {
        bases, superType, subType, colorKeys, projectSubtypes, projectKeys
    } = context;
    const projectItems = projectSubtypes.byType.get(base) ?? [];
    const combined = uniqueList([
        ...projectItems, ...catalogSubtypesFor(base, colorKeys)
    ]);
    if (!combined.length) return null;
    const items = combined.map(value => subChip(value, subType, projectKeys));
    const canAddCreature = base === 'Artifact' || base === 'Enchantment';
    if (canAddCreature && !bases.includes('Creature')) {
        items.unshift(superChip('Creature', superType, {
            label: '+ Creature',
            suggested: true
        }));
    }
    return { id: `subtypes-${base.toLowerCase()}`, label: base, items };
}

function buildNonCreatureSubtypeSections(context) {
    const { bases, superType } = context;
    const isBasic = hasToken(superType, 'Basic');
    const sections = [];
    for (const base of bases) {
        if (base === 'Creature' || base === 'Kindred') continue;
        if (base === 'Land' && isBasic) continue;
        const section = buildSubtypeSectionForBase(base, context);
        if (section) sections.push(section);
    }
    return sections;
}

function buildExpandedTypeSections(superType) {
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

function buildContextSections({ face, superType, subType, expanded, projectSubtypes }) {
    const colorKeys = getFaceColorKeys(face);
    const bases = activeBaseTypes(superType);
    const isBasic = hasToken(superType, 'Basic');
    const isLegendary = hasToken(superType, 'Legendary');
    const isCreature = bases.includes('Creature') || bases.includes('Kindred');
    const projectKeys = new Set(projectSubtypes.all.map(item => item.toLowerCase()));
    const sections = [];

    if (isBasic) {
        sections.push(buildBasicLandSection(
            colorKeys, superType, subType, bases.includes('Land'), projectKeys
        ));
    }

    if (!bases.length) {
        sections.push(buildCoreTypeSection(superType, isLegendary, false, !expanded));
        if (expanded) sections.push(...buildExpandedTypeSections(superType));
        return sections;
    }

    if (isCreature) {
        sections.push(...buildCreatureSections({
            subType, colorKeys, bases, expanded, projectSubtypes, projectKeys
        }));
    }

    sections.push(...buildNonCreatureSubtypeSections({
        bases, superType, subType, colorKeys, projectSubtypes, projectKeys
    }));

    return sections;
}

export default class MagicTypeLineAssistance {
    watchFields = ['superType', 'subType', 'colorIdentity', 'manaCost', 'colorOverride'];

    format(superType, subType) { return formatTypeLine(superType, subType); }
    normalizeInput(raw) { return normalizeTypeLineInput(raw); }
    parse(raw) { return parseTypeLine(raw); }
    extractQuery(raw) { return extractFilterQuery(raw); }

    applyChoice(superType, subType, choice, { query = '', project } = {}) {
        const projectSubtypes = collectProjectSubtypes(project);
        return applyTypeChoice(superType, subType, choice, {
            query,
            projectParentMap: projectSubtypes.parentMap
        });
    }

    getSuggestions({ face, superType, subType, query = '', expanded = false, project }) {
        const projectSubtypes = collectProjectSubtypes(project);
        if (query) {
            const sections = buildFilteredSection(
                superType, subType, query, projectSubtypes
            );
            return { sections };
        }
        const sections = buildContextSections({
            face, superType, subType, expanded, projectSubtypes
        });
        return { sections };
    }
}
