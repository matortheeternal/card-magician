const LEGEND_NAME_PATTERN = /^(.+),|(.+) the/;
const L = localize('module-M15-name');

export default class NameModule extends CardMagicianModule {
    static createFields() {
        return [{ id: 'name', label: L`Name` }];
    }

    async init(card) {
        card.getLegendName = function() {
            if (!card.isLegendary()) return card.name;
            const match = card.name.match(LEGEND_NAME_PATTERN);
            return match ? match[1] || match[2] : card.name;
        };
    }

    bind(card, watch) {
        watch(card, 'name', () => this.requestRender());
    }

    render(card) {
        const name = this.escapeHTML(activeGame.typographicQuotes(card.name));
        return `<auto-fit-line>${name}</auto-fit-line>`;
    }
}
