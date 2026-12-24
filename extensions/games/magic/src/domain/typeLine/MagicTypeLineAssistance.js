import ColorIdentity from '../ColorIdentity.js';
import {
    activeBaseTypes, applyTypeChoice, extractFilterQuery, formatTypeLine,
    hasToken, normalizeTypeLineInput, parseTypeLine
} from './typeLineParser.js';
import { collectProjectSubtypes } from './projectSubtypes.js';
import {
    buildBasicLandSection, buildCoreTypeSection, buildCreatureSection,
    buildExpandedTypeSections, buildFilteredSection, buildKindredSection,
    buildNonCreatureSection, buildTokenSections
} from './typeSuggestions.js';

function getFaceColorKeys(face) {
    if (!face) return [];
    const identity = ColorIdentity.fromCardFace(face);
    return identity.getColors().map(color => color.char);
}

function realCardTypes(bases) {
    return bases.filter(base => base !== 'Token' && base !== 'Kindred');
}

function buildEmptyOrPrefixSections(state) {
    const {
        superType, subType, colorKeys, bases, primaryTypes,
        expanded, projectKeys
    } = state;
    if (hasToken(superType, 'Basic')) {
        return [buildBasicLandSection(
            colorKeys, superType, subType, bases.includes('Land'), projectKeys
        )];
    }
    if (bases.includes('Token') && !primaryTypes.length)
        return buildTokenSections(superType);
    if (bases.includes('Kindred') && !primaryTypes.length)
        return [buildKindredSection(superType)];
    if (bases.length) return null;
    const isLegendary = hasToken(superType, 'Legendary');
    const core = buildCoreTypeSection(superType, isLegendary, !expanded);
    return expanded ? [core, ...buildExpandedTypeSections(superType)] : [core];
}

function buildContextSections(options) {
    const {
        face, superType, subType, expanded, creatureMode, projectSubtypes
    } = options;
    const bases = activeBaseTypes(superType);
    const state = {
        superType,
        subType,
        colorKeys: getFaceColorKeys(face),
        bases,
        primaryTypes: realCardTypes(bases),
        expanded,
        creatureMode,
        projectSubtypes,
        projectKeys: new Set(projectSubtypes.all.map(item => item.toLowerCase()))
    };
    const early = buildEmptyOrPrefixSections(state);
    if (early) return early;
    if (bases.includes('Creature') || bases.includes('Kindred'))
        return [buildCreatureSection(state)];
    return state.primaryTypes
        .map(base => buildNonCreatureSection(base, state))
        .filter(Boolean);
}

export default class MagicTypeLineAssistance {
    watchFields = ['superType', 'subType', 'colorIdentity', 'manaCost', 'colorOverride'];
    #cachedProject = null;
    #cachedProjectSubtypes = null;

    format(superType, subType) { return formatTypeLine(superType, subType); }
    normalizeInput(raw) { return normalizeTypeLineInput(raw); }
    parse(raw) { return parseTypeLine(raw); }
    extractQuery(raw) { return extractFilterQuery(raw); }

    invalidateProjectCache() {
        this.#cachedProject = null;
        this.#cachedProjectSubtypes = null;
    }

    getProjectSubtypes(project) {
        if (project && project === this.#cachedProject && this.#cachedProjectSubtypes)
            return this.#cachedProjectSubtypes;
        const subtypes = collectProjectSubtypes(project);
        this.#cachedProject = project ?? null;
        this.#cachedProjectSubtypes = subtypes;
        return subtypes;
    }

    applyChoice(superType, subType, choice, { query = '', project } = {}) {
        const projectSubtypes = this.getProjectSubtypes(project);
        return applyTypeChoice(superType, subType, choice, {
            query,
            projectParentMap: projectSubtypes.parentMap
        });
    }

    getSuggestions(options) {
        const { superType, subType, query = '', project } = options;
        const projectSubtypes = this.getProjectSubtypes(project);
        if (query) {
            const bases = activeBaseTypes(superType);
            const sections = buildFilteredSection(
                superType, subType, query, bases, projectSubtypes
            );
            return { sections };
        }
        const sections = buildContextSections({ ...options, projectSubtypes });
        return { sections };
    }
}
