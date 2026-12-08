import textToHTML from './src/textToHTML.js';
import { StationConverter } from './src/StationConverter.js';
import { LevelConverter } from './src/LevelConverter.js';
import { ListConverter } from './src/ListConverter.js';
import { AbilityWordConverter } from './src/AbilityWordConverter.js';
import { rulesTextToolbar } from './src/rulesTextToolbar.js';

const L = localize('module-M15-text');
const SENTENCE_PUNCTUATION = /[.;:!?]/;
const MAX_SHORT_LINES = 2;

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

    get structureConverters() {
        return [ListConverter, LevelConverter, StationConverter];
    }

    get lineConverters() {
        return [AbilityWordConverter];
    }

    async renderRulesHTML(card) {
        const textSymbols = [];
        card.rulesHTML = card.textToHTML(card.rulesText, {
            outputSymbols: textSymbols,
            structureConverters: this.structureConverters,
            lineConverters: this.lineConverters
        });
        const oldColors = card.colorIdentity?.colors || [];
        card.colorIdentity?.addColorSource('text', textSymbols, !card.isLand());
        const newColors = card.colorIdentity?.colors || [];
        const colorIdentityChanged = oldColors.join('') !== newColors.join('');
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

    bind(card, watch) {
        watch(card, [
            'rulesText', 'name', 'superType', 'symbolOrder'
        ], () => this.renderRulesHTML(card));
        watch(card, ['flavorText', 'citationStyle'], () => this.renderFlavorHTML(card));
        watch(card, [
            'showPT', 'showFlag', 'maxFontSize',
            'chopTop', 'chopBottom', 'centerText'
        ], () => this.requestRender());
    }

    getAvoidSelectors(card) {
        if (card.hasLevels?.()) return [];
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

    getTextStyle(card) {
        return [
            card.chopTop ? `--chop-top: ${card.chopTop}px` : '',
            card.chopBottom ? `--chop-bottom: ${card.chopBottom}px` : '',
            this.shouldCenter(card) ? 'text-align: center' : '',
        ].filter(Boolean).join('; ');
    }

    getTextClassName(card) {
        return [
            'text',
            card.showFlag ? 'flag-padding' : '',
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

    get levelArrowStyles() {
        const colorKeys = ['a', 'b', 'c', 'g', 'm', 'r', 'u', 'w'];
        return colorKeys.map(colorKey => {
            const arrowPath = n => `arrows/level-${n}/${colorKey}.png`;
            return `.color-${colorKey} {
                --level-1-arrow: url("${this.resolveAsset(arrowPath(1))}");
                --level-2-arrow: url("${this.resolveAsset(arrowPath(2))}");
                --level-3-arrow: url("${this.resolveAsset(arrowPath(3))}");
            }`;
        }).join('\n\n');
    }

    get levelCircleStyles() {
        const colorKeys = ['a', 'b', 'c', 'g', 'm', 'r', 'u', 'w'];
        return colorKeys.map(colorKey => {
            const circlePath = this.resolveAsset(`circles/${colorKey}.png`);
            return `.color-${colorKey} {
                --station-circle: url("${circlePath}");
            }`;
        }).join('\n\n');
    }

    async styles() {
        return [this.levelArrowStyles, this.levelCircleStyles];
    }
}
