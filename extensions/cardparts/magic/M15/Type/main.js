const L = localize('module-M15-face-symbol');

export default class TypeModule extends CardMagicianModule {
    static createFields() {
        return [
            {
                id: 'typeLine',
                type: 'typeLine',
                label: L`Type`,
                superTypeField: 'superType',
                subTypeField: 'subType',
                virtual: true
            },
            { id: 'superType', label: L`Super Type` },
            { id: 'subType', label: L`Sub Type` }
        ];
    }

    updateType(card) {
        if (card.colorIdentity) {
            card.colorIdentity.addColorSource('type', card.getImplicitLandSymbols());
            changed(card, 'colorIdentity');
        }
        this.requestRender();
    }

    bind(card, watch) {
        watch(card, ['superType', 'subType'], () => this.updateType(card));
    }

    render(card) {
        const typeLine = card.subType
            ? `${card.superType} — ${card.subType}`
            : (card.superType ?? '');
        const text = this.escapeHTML(activeGame.typographicQuotes(typeLine));
        return `<auto-fit-line>${text}</auto-fit-line>`;
    }
}
