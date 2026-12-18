import TextModule from '../Text/main.js';
import { modalList, structureCommand } from '../Text/src/rulesTextToolbar.js';
import romanToInt from './src/romanToInt.js';
import { ChapterConverter, parseChapters, chapters } from './src/ChapterConverter.js';

const L = localize('module-M15-sagatext');

const sagaChapters = structureCommand(
    'chapters', () => L`Saga chapters`,
    'I — First chapter\nII, III — Second and third chapters\nIV — Fourth chapter',
    'First chapter'
);

export default class SagaText extends TextModule {
    static get rulesTextToolbar() {
        const structures = [sagaChapters, modalList('\n')];
        return { ...super.rulesTextToolbar, structures };
    }

    static createFields() {
        return [
            { id: 'preText', type: 'textarea', label: L`Pretext` },
            { id: 'postText', type: 'textarea', label: L`Post Text` },
            ...super.createFields()
        ];
    }

    get structureConverters() {
        return [ChapterConverter];
    }

    isShortText(card) {
        return (card.rulesText?.length ?? 0) < 15;
    }

    get maxChapter() {
        const chapters = parseChapters(this.card.rulesText);
        if (!chapters.length) return 'III';
        const maxChapter = chapters.reduce((max, chapter) => {
            const currentValue = romanToInt(chapter);
            return currentValue > (max?.value || 0)
                ? { chapter, value: currentValue }
                : max;
        });
        return maxChapter.chapter;
    }

    get defaultPreText() {
        return '(As this Saga enters and after your draw step, add a lore counter. '
             + `Sacrifice after ${this.maxChapter}.)`;
    }

    render(card) {
        return (
            `<auto-fit-text
               ${card.maxFontSize ? `max="${card.maxFontSize}"` : ''}
               class="${this.getTextClassName(card)}"
               avoid="${this.getAvoidSelectors(card).join('; ')}"
              >
                <div class="rules-text">${card.rulesHTML}</div>
            </auto-fit-text>`
        );
    }

    async renderPreHTML(card) {
        this.preHTML = card.textToHTML(card.preText || this.defaultPreText);
        changed(card, ['preHTML']);
        this.requestRender({ render: 'renderPreText' });
    }

    async renderPostHTML(card) {
        this.postHTML = card.textToHTML(card.postText || '');
        changed(card, ['postHTML']);
        this.requestRender({ render: 'renderPostText' });
    }

    async renderFlavorHTML(card) {
        this.flavorHTML = await card.textToHTML(card.flavorText);
        this.requestRender({ render: 'renderPostText' });
    }

    bind(card, watch) {
        watch(card, [
            'rulesText', 'name', 'superType', 'symbolOrder'
        ], () => this.renderRulesHTML(card));
        watch(card, ['flavorText', 'citationStyle'], () => this.renderFlavorHTML(card));
        watch(card, ['maxFontSize', 'preText'],
              () => this.renderPreHTML(card));
        watch(card, ['maxFontSize', 'chopTop', 'chopBottom', 'postText'],
              () => this.renderPostHTML(card));
    }

    getTextStyle(card, isPreText = false) {
        const chopTop = card.chopTop ? `--chop-top: ${card.chopTop}px` : '';
        const chopBottom = card.chopBottom ? `--chop-bottom: ${card.chopBottom}px` : '';
        return [
            isPreText ? chopTop : chopBottom,
            this.shouldCenter(card) ? 'text-align: center' : '',
        ].filter(Boolean).join('; ');
    }

    renderPreText(card) {
        return (
            `<auto-fit-text ${card.maxFontSize ? `max="${card.maxFontSize}"` : ''}>
                <div class="pre-text">${this.preHTML}</div>
            </auto-fit-text>`
        );
    }

    renderPostText(card) {
        const contents = card.postText
            ? `<div class="post-text">${this.postHTML}</div>`
            : `<div class="flavor-text">${this.flavorHTML}</div>`;
        return (
            `<auto-fit-text
               ${card.maxFontSize ? `max="${card.maxFontSize}"` : ''}
               class="text"
               style="${this.getTextStyle(card)}"
           >${contents}</auto-fit-text>`
        );
    }

    get chapterBarStyle() {
        return (
            `.chapter-bar {
                background-image: url("${this.resolveAsset('bar.png')}");
            }`
        );
    }

    get chapterIconStyles() {
        return chapters.map(ch => {
            const chImgUrl = this.resolveAsset(`chapters/${ch}.png`);
            return (
                `.saga-chapter .chapter-icon-${ch} {
                    background-image: url('${chImgUrl}');
                }`
            );
        }).join('\n');
    }

    async styles() {
        return [this.chapterBarStyle, this.chapterIconStyles];
    }
}
