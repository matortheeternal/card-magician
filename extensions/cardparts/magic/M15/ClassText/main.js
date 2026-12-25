import TextModule from '../Text/main.js';
import { ListConverter } from '../Text/src/ListConverter.js';
import { modalList, structureCommand } from '../Text/src/rulesTextToolbar.js';
import { ClassLevelConverter } from './src/ClassLevelConverter.js';
import { CaseConverter } from './src/CaseConverter.js';

const L = localize('module-M15-classtext');
const DEFAULT_PRE_TEXT = '(Gain the next level as a sorcery to add its ability.)';

const classLevels = structureCommand(
    'class-levels', () => L`Class levels`,
    'First level ability.\n{1}: Level 2\nSecond level ability.'
        + '\n{2}: Level 3\nThird level ability.',
    'First level ability.'
);

const caseSections = structureCommand(
    'case-sections', () => L`Case`,
    'First ability.\nTo solve — Condition. (If unsolved, solve at the beginning of your '
        + 'end step.)\nSolved — Solved ability.',
    'First ability.'
);

export default class ClassText extends TextModule {
    static get rulesTextToolbar() {
        const structures = [classLevels, caseSections, modalList('\n')];
        return { ...super.rulesTextToolbar, structures };
    }

    static createFields() {
        return [
            { id: 'preText', type: 'textarea', label: L`Pretext` },
            ...super.createFields()
        ];
    }

    get structureConverters() {
        return [CaseConverter, ClassLevelConverter, ListConverter];
    }

    isShortText(card) {
        return (card.rulesText?.length ?? 0) < 15;
    }

    preText(card) {
        if (card.preText) return card.preText;
        return card.isCase() ? '' : DEFAULT_PRE_TEXT;
    }

    async renderPreHTML(card) {
        this.preHTML = card.textToHTML(this.preText(card));
        changed(card, ['preHTML']);
        this.requestRender();
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, ['preText', 'subType', 'symbolOrder'],
              () => this.renderPreHTML(card));
    }

    getTextStyle(card) {
        return [
            card.chopTop ? `--chop-top: ${card.chopTop}px` : '',
            card.chopBottom ? `--chop-bottom: ${card.chopBottom}px` : '',
            this.shouldCenter(card) ? 'text-align: center' : '',
        ].filter(Boolean).join('; ');
    }

    renderPreText(card) {
        if (!this.preHTML) return '';
        const line = card.rulesText ? '<div class="class-line"></div>' : '';
        return `<div class="pre-text">${this.preHTML}</div>${line}`;
    }

    render(card) {
        return (
            `<auto-fit-text
               ${card.maxFontSize ? `max="${card.maxFontSize}"` : ''}
               style="${this.getTextStyle(card)}"
           >
                ${this.renderPreText(card)}
                <div class="rules-text">${card.rulesHTML}</div>
            </auto-fit-text>`
        );
    }

    async styles() {
        const lineUrl = this.resolveAsset('level_line.png');
        const levelUrl = this.resolveAsset('level.png');
        return [
            `.class-line { background-image: url("${lineUrl}"); }`,
            `.class-level-bar { background-image: url("${levelUrl}"); }`
        ];
    }
}
