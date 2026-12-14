import { initializeCardFace } from './domain/cardTraits/initializeCardFace.js';
import * as textStructures from './domain/cardTraits/textStructures.js';
import {
    convertQuotesWithState, typographicQuotes
} from './domain/typographicQuotes.js';
import cardRowTone from './ui/listView/cardRowTone.js';
import { renderSetSymbol } from './domain/setSymbol/renderSetSymbol.js';
import * as ManaScribe from 'mana-scribe';
import { registerInspections } from './domain/inspections/registerInspections.js';
import MagicSearch from './domain/search/MagicSearch.js';
import { editCardTags } from './domain/cardTagInheritance.js';
import {
    canonicalTag, effectiveTags, equivalentTags, inheritedTagSources, specificTags
} from 'oracle-of-pie';
import { buildColumns } from './ui/listView/columns.js';
import { autoNumberCards } from './domain/autoNumber.js';
import MakeManaCostAdapter from './domain/ManaCostAdapter.js';
import defaultPackStructure from './domain/defaultPackStructure.js';
import ColorIdentity from './domain/ColorIdentity.js';
import OracleAssistance from './domain/OracleAssistance.js';
import MagicTypeLineAssistance from './domain/typeLine/MagicTypeLineAssistance.js';
import mtg from './domain/hljsMtg.js';
import { entriesFor } from './domain/projectMechanics.js';
import baseCardFields from './baseCardFields.js';
import MagicProject from './MagicProject.js';
import MagicCard from './MagicCard.js';
import MagicSymbols from './domain/symbols/MagicSymbols.js';
import { registerSettings } from './ui/settings/registerSettings.js';
import filterPresets from './ui/buildFilterModal/filterPresets.js';
import MagicProjectCollections from './domain/MagicProjectCollections.js';
import MagicColors from './domain/colors/MagicColors.js';
import { registerStatistics, statisticsPages } from './statistics/registerStatistics.js';
import { canonSetCacheLocation } from './domain/canonSets/canonSetSource.js';
import MagicCardImageImporter from './import/images/MagicCardImageImporter.js';
import { artSearchQuery } from './domain/artCards/artSearchQuery.js';
import { faceFromArtTags } from './domain/artCards/faceFromArtTags.js';
import { matchMagicSkeletonSlots } from './domain/skeleton/matchMagicSkeletonSlots.js';
import { magicSkeletonGenerator } from './domain/skeleton/generateMagicSkeleton.js';
import './ui/cardEstimates/MagicCardEstimates.js';

const MAGIC_PRINT_SIZE = Object.freeze({ width: 63, height: 88 });
const MAGIC_CARD_SIZE = Object.freeze({ width: 375, height: 523 });
const ROOM_SUBTYPE = /\broom\b/i;

export default class MagicTheGathering extends CardMagicianGame {
    #updateMtgLanguage;
    #mechanicNames = '[]';
    #cardImageImporter;
    isKeyword = label => this.oracleAssistance.isKeyword(label, window.activeProject);

    constructor(metadata) {
        super(metadata);
        this.renderSetSymbol = renderSetSymbol;
        this.ManaScribe = ManaScribe;
        this.ColorIdentity = ColorIdentity;
        this.Project = MagicProject;
        this.Card = MagicCard;
        this.filterPresets = filterPresets;
        this.symbols = new MagicSymbols(this);
        this.colors = new MagicColors(this);
        this.textStructures = textStructures;
        this.typographicQuotes = typographicQuotes;
        this.convertQuotesWithState = convertQuotesWithState;
        this.oracleAssistance = new OracleAssistance();
        this.typeLineAssistance = new MagicTypeLineAssistance();
        this.tagRelationships = {
            canonicalTag, effectiveTags, equivalentTags, inheritedTagSources, specificTags
        };
        this.editCardTags = editCardTags;
        this.#cardImageImporter = new MagicCardImageImporter(this);
        registerStatistics(this);
    }

    initializeCardFace(face) {
        initializeCardFace(face);
        this.symbols.initializeCardFace(face);
    }

    async init() {
        this.addSerializerAdapter(SerializerAdapter => {
            return MakeManaCostAdapter(SerializerAdapter, ManaScribe.ManaCost);
        });
        this.projectCollections = new MagicProjectCollections(this);
        this.autoNumberCards = autoNumberCards;
        registerInspections(this);
        registerSettings(this);
        this.#updateMtgLanguage = this.registerLanguage(
            'mtg', () => mtg([], this.isKeyword), await this.loadFile('hljsMtg.css')
        );
        this.setupSearch();
    }

    useProjectCollections(project) {
        return this.projectCollections.use(project);
    }

    saveProjectCollections() {
        return this.projectCollections.save();
    }

    refreshProjectCollections() {
        return this.projectCollections.refresh();
    }

    prepareRulesSyntax(project) {
        if (!this.#updateMtgLanguage) return;
        const names = entriesFor(project)
            .filter(({ kind }) => kind !== 'abilityWords')
            .filter(({ definition }) => !definition.disabled && definition.name?.trim())
            .map(({ definition }) => definition.name);
        const key = JSON.stringify(names);
        if (key === this.#mechanicNames) return;
        this.#updateMtgLanguage(() => mtg(names, this.isKeyword));
        this.#mechanicNames = key;
    }

    setupSearch() {
        this.search = new MagicSearch(this.colors);
        this.sifter = this.search.sifter;
    }

    filter(cards, query) {
        return this.search.filter(cards, query);
    }

    filterForDisplay(cards, query, project) {
        return this.search.filterForDisplay(cards, query, project);
    }

    get columns() {
        return buildColumns();
    }

    cardRowTone(card) {
        return cardRowTone(card, this.colors);
    }

    matchSkeletonSlots(cards, slots) {
        return matchMagicSkeletonSlots(cards, slots);
    }

    get skeletonGenerator() {
        return magicSkeletonGenerator;
    }

    get statisticsPages() {
        return statisticsPages();
    }

    get cardDisplayComponent() {
        return 'cm-magic-card-estimates';
    }

    get cacheLocations() {
        return [canonSetCacheLocation()];
    }

    get cardImageImporter() {
        return this.#cardImageImporter;
    }

    get defaultTemplateId() {
        return 'magic/M15/Main';
    }

    get artFieldPath() {
        return 'front.artImage';
    }

    artCreditFields(source) {
        return { illustrator: source.artist };
    }

    artCardFace(tags) {
        return faceFromArtTags(tags, cost => ManaScribe.ManaCost.parse(cost));
    }

    artSearchQuery(face) {
        return artSearchQuery(face);
    }

    get defaultBackImage() {
        return '/' + this.resolveAsset('back.webp');
    }

    get printSize() {
        return MAGIC_PRINT_SIZE;
    }

    get cardSize() {
        return MAGIC_CARD_SIZE;
    }

    resolveLegacyTemplateId(templateId, face) {
        if (templateId !== 'magic/M15/Split') return;
        if (face.splitLayout === 'room') return 'magic/M15/Room';
        if (face.splitLayout !== 'auto') return;
        if (ROOM_SUBTYPE.test(face.bottom?.subType ?? '')) return 'magic/M15/Room';
    }

    addComputedProps(cardFace) {
        cardFace.showPT = Boolean(cardFace.power || cardFace.toughness);
        cardFace.rarity ??= 'common';
    }

    get baseCardFields() {
        return Object.values(baseCardFields);
    }

    get defaultPackStructure() {
        return defaultPackStructure();
    }

    newPackSlot() {
        return { label: 'New Slot', count: 1, pool: [], collation: 'runs' };
    }
}
