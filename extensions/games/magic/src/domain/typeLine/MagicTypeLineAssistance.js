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
    hasToken, normalizeTypeLineInput, parseTypeLine
} from './typeLineParser.js';
import { collectProjectSubtypes } from './projectSubtypes.js';

const L = localize('type-line');

const MAX_CREATURE_SUGGESTIONS = 8;
const MAX_PROJECT_SUGGESTIONS = 6;
const MAX_FILTER_RESULTS = 12;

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

function prioritizeByColors(colorKeys, byColor, fallback, limit) {
    if (!colorKeys.length) return fallback.slice(0, limit);
    const lists = colorKeys.map(color => byColor[color] ?? []);
    return uniqueList([...interleaveLists(lists), ...fallback]).slice(0, limit);
}

function orderedBasicLands(colorKeys) {
    const matched = colorKeys.map(color => BASIC_LAND_BY_COLOR[color]).filter(Boolean);
    return uniqueList([...matched, ...BASIC_LANDS]);
}

function superChip(value, superType, extra = {}) {
    return {
        kind: 'super',
        value,
        label: value,
        active: hasToken(superType, value),
        ...extra
    };
}

function subChip(value, subType, extra = {}) {
    return {
        kind: 'sub',
        value,
        label: value,
        active: hasToken(subType, value),
        ...extra
    };
}

function comboChip(label, superType, subType, extra = {}) {
    return {
        kind: 'combo',
        label,
        superType,
        subType,
        ...extra
    };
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
        ]).map(value => subChip(value, subType))
    ];
    const items = candidates
        .filter(item => matchesQuery(item.label, needle))
        .sort((a, b) => rankMatch(a.label, needle) - rankMatch(b.label, needle))
        .slice(0, MAX_FILTER_RESULTS);
    return [{ id: 'filter', label: L`Matches`, items }];
}

function buildBasicLandSection(colorKeys, superType, subType, hasLand) {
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
        items: lands.map(land => subChip(land, subType, { suggested: !subType }))
    };
}

function buildCoreTypeSection(superType, isLegendary, hasBaseType) {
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
    return { id: 'types', label: L`Types`, items };
}

function buildCreatureSections(superType, subType, colorKeys, bases, projectSubtypes) {
    const sections = [];
    const isArtifact = bases.includes('Artifact');
    const projectCreatures = (projectSubtypes.byType.get('Creature') ?? [])
        .slice(0, MAX_PROJECT_SUGGESTIONS);
    if (projectCreatures.length) {
        sections.push({
            id: 'project-subtypes',
            label: L`In this project`,
            items: projectCreatures.map(value => subChip(value, subType))
        });
    }
    const baseRaces = prioritizeByColors(
        colorKeys, RACES_BY_COLOR, DEFAULT_RACES, MAX_CREATURE_SUGGESTIONS
    );
    const races = isArtifact
        ? uniqueList([...ARTIFACT_CREATURE_SUBTYPES, ...baseRaces])
            .slice(0, MAX_CREATURE_SUGGESTIONS)
        : baseRaces;
    const classes = prioritizeByColors(
        colorKeys, CLASSES_BY_COLOR, DEFAULT_CLASSES, MAX_CREATURE_SUGGESTIONS
    );
    sections.push({
        id: 'creature-race',
        label: L`Race`,
        items: races.map(value => subChip(value, subType))
    });
    sections.push({
        id: 'creature-class',
        label: L`Class`,
        items: classes.map(value => subChip(value, subType))
    });
    return sections;
}

function catalogSubtypesFor(base, colorKeys) {
    if (base === 'Planeswalker') {
        return prioritizeByColors(
            colorKeys, PLANESWALKERS_BY_COLOR, DEFAULT_PLANESWALKERS, 8
        );
    }
    if (base === 'Land') {
        return uniqueList([
            ...orderedBasicLands(colorKeys), ...SUBTYPES_BY_BASE_TYPE.Land
        ]);
    }
    return SUBTYPES_BY_BASE_TYPE[base] ?? [];
}

function buildSubtypeSectionForBase(base, context) {
    const { bases, superType, subType, colorKeys, projectSubtypes } = context;
    const projectItems = (projectSubtypes.byType.get(base) ?? [])
        .slice(0, MAX_PROJECT_SUGGESTIONS);
    const combined = uniqueList([
        ...projectItems, ...catalogSubtypesFor(base, colorKeys)
    ]);
    if (!combined.length) return null;
    const items = combined.map(value => subChip(value, subType));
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

function buildExpandedSections(superType) {
    const rareItems = [
        ...RARE_SUPERTYPES.map(value => superChip(value, superType, { subtle: true })),
        ...RARE_TYPES.map(value => superChip(value, superType, { subtle: true }))
    ];
    const extendedItems = EXTENDED_TYPES.map(value =>
        superChip(value, superType, { subtle: true })
    );
    return [
        { id: 'rare-types', label: L`More types`, items: rareItems },
        { id: 'extended-types', label: L`Extended`, items: extendedItems }
    ];
}

function buildContextSections({ face, superType, subType, expanded, projectSubtypes }) {
    const colorKeys = getFaceColorKeys(face);
    const bases = activeBaseTypes(superType);
    const isBasic = hasToken(superType, 'Basic');
    const isLegendary = hasToken(superType, 'Legendary');
    const isCreature = bases.includes('Creature') || bases.includes('Kindred');
    const sections = [];
    if (isBasic) {
        sections.push(buildBasicLandSection(
            colorKeys, superType, subType, bases.includes('Land')
        ));
    }
    if (!bases.length || expanded)
        sections.push(buildCoreTypeSection(superType, isLegendary, bases.length > 0));
    if (isCreature) {
        sections.push(...buildCreatureSections(
            superType, subType, colorKeys, bases, projectSubtypes
        ));
    }
    sections.push(...buildNonCreatureSubtypeSections({
        bases, superType, subType, colorKeys, projectSubtypes
    }));
    if (expanded) sections.push(...buildExpandedSections(superType));
    return sections;
}

export default class MagicTypeLineAssistance {
    watchFields = ['superType', 'subType', 'colorIdentity', 'manaCost', 'colorOverride'];

    format(superType, subType) {
        return formatTypeLine(superType, subType);
    }

    normalizeInput(raw) {
        return normalizeTypeLineInput(raw);
    }

    parse(raw) {
        return parseTypeLine(raw);
    }

    extractQuery(raw) {
        return extractFilterQuery(raw);
    }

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
            return { sections, canExpand: false };
        }
        const sections = buildContextSections({
            face, superType, subType, expanded, projectSubtypes
        });
        return { sections, canExpand: true };
    }
}
