import textToHTML from '../Text/src/textToHTML.js';

const L = localize('module-M15-fuse-text');

export default class FuseTextModule extends CardMagicianModule {
    static createFields() {
        return [{
            id: 'fuseText',
            type: 'rulesText',
            syntax: 'mtg',
            label: L`Fuse Text`,
            default: null
        }];
    }

    async init(card) {
        card.isFused = () => Boolean(card.fuseText);
    }

    renderFuseHTML(card) {
        this.fuseHTML = textToHTML(this.escapeHTML(card.fuseText ?? ''), card);
        this.requestRender();
    }

    bind(card, watch) {
        watch(card, ['fuseText', 'symbolOrder'], () => this.renderFuseHTML(card));
    }

    render(card) {
        if (!card.isFused()) return '';
        return (
            `<auto-fit-text class="text">
                <div class="rules-text">${this.fuseHTML}</div>
            </auto-fit-text>`
        );
    }
}
