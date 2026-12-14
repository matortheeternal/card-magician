const L = localize('module-M15-defense');

export default class DefenseModule extends CardMagicianModule {
    static createFields() {
        return [{ id: 'defense', label: L`Defense` }];
    }

    bind(card, watch) {
        watch(card, ['defense'], () => this.requestRender());
    }

    render(card) {
        if (card.defense === '' || card.defense === null || card.defense === undefined)
            return '';
        const defenseImage = this.resolveAsset('defense.png');
        const style = `background-image: url('${defenseImage}')`;
        return (
            `<div class="defense-text" style="${style}">
                <span>${this.escapeHTML(card.defense)}</span>
            </div>`
        );
    }
}
