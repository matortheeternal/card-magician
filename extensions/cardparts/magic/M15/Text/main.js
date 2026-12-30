import textToHTML from './src/textToHTML.js';
import { StationConverter } from './src/StationConverter.js';
import { MutateConverter } from './src/MutateConverter.js';
import statBoxConverters from './src/statBox/statBoxConverters.js';
import { LevelConverter } from './src/LevelConverter.js';
import { D20Converter } from './src/D20Converter.js';
import { ListConverter } from './src/ListConverter.js';
import { AbilityWordConverter } from './src/AbilityWordConverter.js';
import { rulesTextToolbar } from './src/rulesTextToolbar.js';
import coloredAsset from '../Color/src/coloredAsset.js';
import imageUrl from '../Color/src/imageUrl.js';

const L = localize('module-M15-text');
const SENTENCE_PUNCTUATION = /[.;:!?]/;
const MAX_SHORT_LINES = 2;

function colorIdentitySignature(identity) {
    if (!identity) return '';
    const colors = identity.colors.map(color => color.char).join('');
    return `${colors}:${identity.isMulticolor()}:${identity.isHybrid()}`;
}

function computeTextStructure(card) {
    return activeGame.textStructures.computeAutoTextStructure(card);
}

function isForcedStructure(card) {
    return Boolean(card.textStructure && card.textStructure !== 'auto');
}

const STRUCTURE_CONVERTERS = {
    none: [],
    mutate: [MutateConverter],
    statBox: statBoxConverters,
    leveler: [LevelConverter],
    d20: [D20Converter],
    station: [StationConverter],
};

const levelArtPaths = {
    '--colored-level-1-arrow': key => `arrows/level-1/${key}.png`,
    '--colored-level-2-arrow': key => `arrows/level-2/${key}.png`,
    '--colored-level-3-arrow': key => `arrows/level-3/${key}.png`,
    '--colored-station-circle': key => `circles/${key}.png`
};

export default class TextModule extends CardMagicianModule {
    static get rulesTextToolbar() {
        return rulesTextToolbar;
    }

    static createFields() {
        return [
            {
                id: 'rulesText',
                type: 'rulesText',
                syntax: 'mtg',
                label: L`Rules Text`,
                toolbar: this.rulesTextToolbar
            },
            { id: 'flavorText', type: 'textarea', label: L`Flavor Text`, default: null }
        ];
    }

    static createOptions() {
        return [
            { id: 'chopTop', label: L`Chop Top` },
            { id: 'chopBottom', label: L`Chop Bottom` },
            { id: 'maxFontSize', label: L`Max Font Size` },
            {
                id: 'centerText',
                label: L`Center Text`,
                type: 'select',
                options: [
                    { id: 'never', name: L`Never` },
                    { id: 'always', name: L`Always` },
                    { id: 'short', name: L`Short Text` },
                ]
            },
            {
                id: 'citationStyle',
                label: L`Citation Style`,
                type: 'select',
                options: [
                    { id: 'italic', name: L`Italic` },
                    { id: 'normal', name: L`Normal` },
                ]
            },
            {
                id: 'textStructure',
                label: L`Text Structure`,
                type: 'select',
                options: [
                    { id: 'auto', name: L`Auto`, compute: computeTextStructure },
                    { id: 'none', name: L`None` },
                    { id: 'mutate', name: L`Mutate` },
                    { id: 'statBox', name: L`Stat Box` },
                    { id: 'leveler', name: L`Leveler` },
                    { id: 'd20', name: L`Roll Table` },
                    { id: 'station', name: L`Station` },
                ]
            }
        ];
    }

    async init(card) {
        this.flavorBarUrl = this.resolveAsset('grey bar.png');

        card.textToHTML = (text, options) => {
            if (!text) return '';
            const html = this.escapeHTML(text);
            return textToHTML(html, card, options);
        };
    }

    activeTextStructure(card) {
        return activeGame.textStructures.resolveActiveTextStructure(card);
    }

    getStructureConverters(card) {
        if (this.structureConverters) return this.structureConverters;
        const structure = this.activeTextStructure(card);
        return [...(STRUCTURE_CONVERTERS[structure] ?? []), ListConverter];
    }

    get lineConverters() {
        return [AbilityWordConverter];
    }

    async renderRulesHTML(card) {
        const textSymbols = [];
        card.rulesHTML = card.textToHTML(card.rulesText, {
            outputSymbols: textSymbols,
            structureConverters: this.getStructureConverters(card),
            lineConverters: this.lineConverters,
            forcedStructure: isForcedStructure(card)
        });
        const oldIdentity = colorIdentitySignature(card.colorIdentity);
        const anyColor = activeGame.ColorIdentity.addsAnyColorMana(card.rulesText);
        card.colorIdentity?.addColorSource(
            'text', textSymbols, !card.isLand(), anyColor
        );
        const newIdentity = colorIdentitySignature(card.colorIdentity);
        const colorIdentityChanged = oldIdentity !== newIdentity;
        changed(card, [
            'rulesHTML',
            ...(colorIdentityChanged ? ['colorIdentity'] : [])
        ]);
        this.showFlavorBar = Boolean(card.flavorText && card.rulesText);
        this.requestRender();
    }

    async renderFlavorHTML(card) {
        this.flavorHTML = await card.textToHTML(card.flavorText);
        this.showFlavorBar = Boolean(card.flavorText && card.rulesText);
        this.requestRender();
    }

    watchAbilityWords(card, watch) {
        if (!window.activeProject) return;
        watch(window.activeProject, 'customAbilityWords', () => {
            this.renderRulesHTML(card);
        });
    }

    bind(card, watch) {
        watch(card, [
            'rulesText', 'name', 'superType', 'symbolOrder', 'textStructure'
        ], () => this.renderRulesHTML(card));
        this.watchAbilityWords(card, watch);
        watch(card, ['flavorText', 'citationStyle'], () => this.renderFlavorHTML(card));
        watch(card, [
            'rulesText', 'colorIdentity', 'textStructure'
        ], () => this.updateLevelArt(card));
        watch(card, [
            'showPT', 'showNotchPT', 'showFlag', 'maxFontSize',
            'chopTop', 'chopBottom', 'centerText'
        ], () => this.requestRender());
    }

    getAvoidSelectors(card) {
        if (this.activeTextStructure(card) === 'leveler') return [];
        const a = [`module-container[module='Stamp']`];
        if (card.showPT || card.showNotchPT)
            a.push(`module-container[module='PT']`);
        return a;
    }

    getFlavorBarStyle() {
        return [
            `background-image: url('${this.flavorBarUrl}')`,
            this.showFlavorBar ? '' : 'display: none'
        ].join('; ');
    }

    isShortText(card) {
        const text = card.rulesText ?? '';
        return text.split('\n').length <= MAX_SHORT_LINES
            && !SENTENCE_PUNCTUATION.test(text);
    }

    shouldCenter(card) {
        if (card.centerText === 'always') return true;
        return card.centerText === 'short'
            && this.isShortText(card)
            && !card.flavorText?.length;
    }

    hasLevelArt(card) {
        const structure = this.activeTextStructure(card);
        return Boolean(card.getCardColorKey)
            && (structure === 'leveler' || structure === 'station');
    }

    async levelArtDeclaration(name, colorKey) {
        const pathFor = key => this.resolveAsset(levelArtPaths[name](key));
        const url = await imageUrl(coloredAsset(this, colorKey, pathFor));
        return `${name}: url('${url}')`;
    }

    async resolveLevelArtStyle(card) {
        if (!this.hasLevelArt(card)) return '';
        const colorKey = card.getCardColorKey();
        const names = Object.keys(levelArtPaths);
        const declarations = await Promise.all(
            names.map(name => this.levelArtDeclaration(name, colorKey))
        );
        return declarations.join('; ');
    }

    async updateLevelArt(card) {
        const request = this.levelArtRequest = this.resolveLevelArtStyle(card);
        const style = await request;
        if (request !== this.levelArtRequest) return;
        this.levelArtStyle = style;
        this.requestRender();
    }

    getTextStyle(card) {
        return [
            card.chopTop ? `--chop-top: ${card.chopTop}px` : '',
            card.chopBottom ? `--chop-bottom: ${card.chopBottom}px` : '',
            this.shouldCenter(card) ? 'text-align: center' : '',
            this.levelArtStyle,
        ].filter(Boolean).join('; ');
    }

    getTextClassName(card) {
        return [
            'text',
            card.showFlag ? 'flag-padding' : '',
            card.showNotchPT ? 'notch-pt' : '',
        ].filter(Boolean).join(' ');
    }

    render(card) {
        return (
            `<auto-fit-text
               ${card.maxFontSize ? `max="${card.maxFontSize}"` : ''}
               class="${this.getTextClassName(card)}"
               avoid="${this.getAvoidSelectors(card).join('; ')}"
               style="${this.getTextStyle(card)}"
              >
                <div class="rules-text">${card.rulesHTML}</div>
                <div class="flavor-bar" style="${this.getFlavorBarStyle()}"></div>
                <div class="flavor-text">${this.flavorHTML}</div>
            </auto-fit-text>`
        );
    }
}
