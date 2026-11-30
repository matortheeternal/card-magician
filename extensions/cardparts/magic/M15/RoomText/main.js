import textToHTML from '../Text/src/textToHTML.js';

const L = localize('module-M15-room-text');
const DEFAULT_ROOM_TEXT = '(You may cast either half. That door unlocks on the '
    + 'battlefield. As a sorcery, you may pay the mana cost of a locked door '
    + 'to unlock it.)';

export default class RoomTextModule extends CardMagicianModule {
    static createFields() {
        return [{
            id: 'roomText',
            type: 'rulesText',
            syntax: 'mtg',
            label: L`Room Reminder Text`,
            default: null
        }];
    }

    bind(card, watch) {
        watch(card, ['showRoom', 'roomText', 'symbolOrder'], () => this.requestRender());
    }

    render(card) {
        if (!card.showRoom) return '';
        const text = card.roomText || DEFAULT_ROOM_TEXT;
        const html = textToHTML(this.escapeHTML(text), card);
        return (
            `<auto-fit-text class="text">
                <div class="rules-text">${html}</div>
            </auto-fit-text>`
        );
    }
}
