import { initializeCardFace } from './domain/cardTraits/initializeCardFace.js';
import * as textStructures from './domain/cardTraits/textStructures.js';
import './ui/editSetSymbol/editSetSymbol.css';
import cardRowTone from './ui/listView/cardRowTone.js';
import './ui/listView/cardRowTones.css';
import { renderSetSymbol } from './domain/setSymbol/renderSetSymbol.js';
import * as ManaScribe from 'mana-scribe';
import CardInspector from './domain/inspections/CardInspector.js';
import pieInspections from './domain/inspections/pieInspections.js';
import { CARD_INSPECTIONS } from './domain/inspections/cardInspections.js';
import Magic from '@sigil-sifter/magic';
import CardMagicianMagic from '@sigil-sifter/magic-cm';
import CardMagicianCard from '@sigil-sifter/magic-cm/card';
import { editCardTags } from './domain/cardTagInheritance.js';
import {
    canonicalTag, effectiveTags, equivalentTags, inheritedTagSources, specificTags
} from 'oracle-of-pie';
import { buildColumns } from './ui/listView/columns.js';
import { autoNumberCards } from './domain/autoNumber.js';
import MakeManaCostAdapter from './domain/ManaCostAdapter.js';
import defaultPackStructure from './domain/defaultPackStructure.js';
import SigilSifter from 'sigil-sifter';
import ColorIdentity from './domain/ColorIdentity.js';
import OracleAssistance from './domain/OracleAssistance.js';
import { getCardFaces, getCardModels } from './domain/cardModels.js';
import mtg from './domain/hljsMtg.js';
import { entriesFor } from './domain/projectMechanics.js';
import baseCardFields from './baseCardFields.js';
import MagicProject from './MagicProject.js';
import MagicCard from './MagicCard.js';
import MagicSymbols from './domain/symbols/MagicSymbols.js';
import MagicProjectDetails from './ui/settings/MagicProjectDetails.js';
import InspectionSettings from './ui/settings/inspections/InspectionSettings.js';
import filterPresets from './ui/buildFilterModal/filterPresets.js';
import MechanicSettings from './ui/settings/MechanicSettings.js';
import MagicEditorSettings from './ui/settings/MagicEditorSettings.js';
import SetIconEditorSettings from './ui/settings/SetIconEditorSettings.js';
import FaceSymbolSettings from './ui/settings/FaceSymbolSettings.js';
import CustomManaSymbolSettings from './ui/settings/CustomManaSymbolSettings.js';
import CustomStampSettings from './ui/settings/CustomStampSettings.js';
import CustomWatermarkSettings from './ui/settings/CustomWatermarkSettings.js';
import CustomWatermarks from './domain/watermarks/CustomWatermarks.js';
import CustomBorderColorSettings from './ui/settings/CustomBorderColorSettings.js';
import CustomManaSymbols from './domain/symbols/custom/CustomManaSymbols.js';
import loadDataUrl from './domain/symbols/art/loadDataUrl.js';
import CardStamps from './domain/stamps/CardStamps.js';
import BorderColors from './domain/borders/BorderColors.js';
import stampKinds from './domain/stamps/stampKinds.js';
import { collectionReferences } from './domain/references/referenceRegistry.js';
import { registerStatistics } from './statistics/registerStatistics.js';
import { canonSetCacheLocation } from './domain/canonSets/canonSetSource.js';

const L = localize('game-magic-statistics');
const KEYWORD_INDEX_PENDING = Symbol();
const MAGIC_PRINT_SIZE = Object.freeze({ width: 63, height: 88 });

class MagicSearchCard extends CardMagicianCard {
    constructor(sifter, card, waitForIndex = false) {
        super(sifter, card.resolveLazily());
        this.projectCard = card;
        this.waitForIndex = waitForIndex;
    }

    get faces() {
        return this.cache('faces', () => getCardModels(this.card));
    }

    get isDFC() {
        return getCardFaces(this.card).length > 1;
    }

    get isSplit() {
        const { front } = this.card;
        return super.isSplit || Boolean(front.top && front.bottom);
    }

    get keywords() {
        if (this.waitForIndex) throw KEYWORD_INDEX_PENDING;
        this.projectCard.ensureKeywords?.();
        return this.projectCard.keywords ?? [];
    }

    get tags() {
        return equivalentTags(super.tags);
    }
}

const ROOM_SUBTYPE = /\broom\b/i;

export default class MagicTheGathering extends CardMagicianGame {
    #updateMtgLanguage;
    #mechanicNames = '[]';
    #collectionsProject = null;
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
        this.textStructures = textStructures;
        this.oracleAssistance = new OracleAssistance();
        this.cardInspector = new CardInspector();
        this.tagRelationships = {
            canonicalTag, effectiveTags, equivalentTags, inheritedTagSources, specificTags
        };
        this.editCardTags = editCardTags;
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
        this.faceSymbolManager = this.manageProjectCollection({
            name: 'faceSymbols',
            matches: (faceSymbol, name) => faceSymbol.name === name,
            next: tryCount => `Custom Face Symbol`
                + (tryCount <= 1 ? '' : ` ${tryCount}`),
            create: name => ({ name }),
            onRename: this.referenceRenamer('faceSymbols')
        });
        this.loadCustomManaSymbols();
        this.loadStamps();
        this.loadWatermarks();
        this.loadBorderColors();
        this.autoNumberCards = autoNumberCards;
        this.registerSettings(MagicEditorSettings);
        this.registerSettings(MechanicSettings);
        this.registerSettings(FaceSymbolSettings);
        this.registerSettings(CustomManaSymbolSettings);
        this.registerSettings(CustomStampSettings);
        this.registerSettings(CustomWatermarkSettings);
        this.registerSettings(CustomBorderColorSettings);
        this.registerExternalEditorSettings();
        this.registerSettings(MagicProjectDetails);
        for (const inspection of [...pieInspections(), ...CARD_INSPECTIONS])
            this.registerInspection(inspection);
        this.registerSettings(InspectionSettings);
        this.#updateMtgLanguage = this.registerLanguage(
            'mtg', () => mtg([], this.isKeyword), await this.loadFile('hljsMtg.css')
        );
        this.setupSearch();
    }

    loadCustomManaSymbols() {
        this.customManaSymbolManager = this.manageProjectCollection({
            name: 'manaSymbols',
            matches: (manaSymbol, name) => manaSymbol.name === name,
            create: name => ({ name }),
            onRename: this.referenceRenamer('manaSymbols')
        });
        this.customManaSymbols = new CustomManaSymbols(
            ManaScribe.symbolRegistry, this.customManaSymbolManager,
            path => loadDataUrl('/' + this.resolveAsset(path))
        );
    }

    loadStamps() {
        this.customStampManager = this.manageProjectCollection({
            name: 'stamps',
            matches: (stamp, name) => stamp.name === name,
            next: tryCount => `Custom Stamp`
                + (tryCount <= 1 ? '' : ` ${tryCount}`),
            create: name => ({ name, mask: 'oval', backing: 'round' }),
            reservedNames: () => stampKinds.map(kind => kind.id),
            onRename: this.referenceRenamer('stamps')
        });
        this.stamps = new CardStamps(
            this.customStampManager, path => '/' + this.resolveAsset(path)
        );
    }

    loadWatermarks() {
        this.customWatermarkManager = this.manageProjectCollection({
            name: 'watermarks',
            matches: (watermark, name) => watermark.name === name,
            next: tryCount => `Custom Watermark`
                + (tryCount <= 1 ? '' : ` ${tryCount}`),
            create: name => ({ name, keepColors: false }),
            onRename: this.referenceRenamer('watermarks')
        });
        this.watermarks = new CustomWatermarks(this.customWatermarkManager);
    }

    loadBorderColors() {
        this.customBorderColorManager = this.manageProjectCollection({
            name: 'borderColors',
            matches: (borderColor, name) => borderColor.name === name,
            next: tryCount => `Custom Border Color`
                + (tryCount <= 1 ? '' : ` ${tryCount}`),
            create: name => ({ name, color: '#000000' }),
            reservedNames: () => this.borderColors.reservedIds,
            onRename: this.referenceRenamer('borderColors')
        });
        this.borderColors = new BorderColors(this.customBorderColorManager);
    }

    get projectCollectionManagers() {
        return [
            this.faceSymbolManager, this.customManaSymbolManager,
            this.customStampManager, this.customWatermarkManager,
            this.customBorderColorManager
        ];
    }

    async useProjectCollections(project) {
        if (this.#collectionsProject === project) return;
        this.#collectionsProject = project;
        for (const manager of this.projectCollectionManagers) await manager.bind(project);
        await this.refreshProjectCollections();
    }

    referenceRenamer(collectionName) {
        return async (oldId, newId) => {
            await collectionReferences[collectionName].rename(oldId, newId);
            await this.refreshProjectCollections();
        };
    }

    async saveProjectCollections() {
        for (const manager of this.projectCollectionManagers) await manager.write(true);
    }

    async refreshProjectCollections() {
        await this.customManaSymbols.refresh().catch(error => {
            log('custom-mana-symbols').warn('Failed to load custom mana symbols', error);
        });
        await this.stamps.refresh();
        this.watermarks.changed();
        this.borderColors.changed();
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

    registerExternalEditorSettings() {
        if (!this.platform.canLaunchExternalEditors) return;
        this.registerSettings(SetIconEditorSettings);
    }

    setupSearch() {
        this.sifter = new SigilSifter();
        Magic(this.sifter, CardMagicianCard);
        CardMagicianMagic(this.sifter);
        this.sifter.setInputAdapter(MagicSearchCard);
    }

    filter(cards, query) {
        return this.sifter.filter(cards, query);
    }

    filterForDisplay(cards, query, project) {
        if (!project.keywordIndexPending) return this.filter(cards, query);
        const filter = this.sifter.compile(query);
        try {
            return cards.filter(card =>
                filter.test(new MagicSearchCard(this.sifter, card, true))
            );
        } catch (error) {
            if (error === KEYWORD_INDEX_PENDING) return null;
            throw error;
        }
    }

    get columns() {
        return buildColumns();
    }

    cardRowTone(card) {
        return cardRowTone(card);
    }

    get statisticsPages() {
        return [
            { id: 'project', label: L`Project`, component: 'cm-magic-statistics' },
            { id: 'as-fan', label: L`As-fan`, component: 'cm-magic-as-fan-statistics' }
        ];
    }

    get cacheLocations() {
        return [canonSetCacheLocation()];
    }

    get defaultTemplateId() {
        return 'magic/M15/Main';
    }

    get defaultBackImage() {
        return '/' + this.resolveAsset('back.png');
    }

    get printSize() {
        return MAGIC_PRINT_SIZE;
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
