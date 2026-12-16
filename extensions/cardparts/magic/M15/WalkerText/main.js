import TextModule from '../Text/main.js';
import { modalList, structureCommand } from '../Text/src/rulesTextToolbar.js';
import { AbilityConverter } from './src/AbilityConverter.js';

const L = localize('module-M15-walkertext');
const ABILITY_SELECTOR = 'div.walker-ability, div.walker-static-ability';

function sameRects(rects, previousRects) {
    return JSON.stringify(rects) === JSON.stringify(previousRects);
}

const walkerAbilities = structureCommand(
    'walker', () => L`Loyalty abilities`,
    '+1: Plus ability\n-2: Minus ability\n-8: Ultimate ability',
    'Plus ability'
);

export default class WalkerText extends TextModule {
    static get rulesTextToolbar() {
        const structures = [walkerAbilities, modalList('\n')];
        return { ...super.rulesTextToolbar, structures };
    }

    static createFields() {
        return super.createFields().filter(field => field.id !== 'flavorText');
    }

    async init(card) {
        await super.init(card);
        this.onTextResize = this.onTextResize.debounce(100);
    }

    get structureConverters() {
        return [AbilityConverter];
    }

    getAvoidSelectors(card) {
        return [
            ...super.getAvoidSelectors(card),
            `module-container[module='Loyalty']`
        ];
    }

    async renderFlavorHTML() {}

    getAbilityRects(textElement) {
        const abilities = textElement.querySelectorAll(ABILITY_SELECTOR);
        return Array.from(abilities).map(ability => {
            const rect = this.getCardClientRect(ability);
            return { top: Math.round(rect.top), height: Math.round(rect.height) };
        });
    }

    onTextResize(event) {
        const abilityRects = this.getAbilityRects(event.detail);
        if (sameRects(abilityRects, this.card.abilityRects)) return;
        this.card.abilityCount = abilityRects.length;
        this.card.abilityRects = abilityRects;
        changed(this.card, 'abilityRects');
    }

    bind(card, watch) {
        super.bind(card, watch);
        card.dom.root.addEventListener('text-resized', event => {
            if (!event.detail?.classList?.contains('text')) return;
            this.onTextResize(event);
        });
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
            </auto-fit-text>`
        );
    }

    async styles() {
        return [];
    }
}
