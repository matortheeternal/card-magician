const L = localize('module-M15-color');

export default class ColorModule extends CardMagicianModule {
    static createFields() {
        return [
            {
                id: 'colorOverride',
                label: L`Color Override`,
                type: 'multiselect',
                options: [
                    { id: 'w', name: L`White` },
                    { id: 'u', name: L`Blue` },
                    { id: 'b', name: L`Black` },
                    { id: 'r', name: L`Red` },
                    { id: 'g', name: L`Green` },
                    { id: 'c', name: L`Colorless` },
                    { id: 'a', name: L`Artifact` },
                    { id: 'l', name: L`Land` },
                    { id: 'h', name: L`Hybrid` },
                    { id: 'm', name: L`Multicolor` },
                ]
            }
        ];
    }

    async init(card) {
        card.colorIdentity = new activeGame.ColorIdentity();

        card.getCardColorKey = () => card.colorIdentity.colorKey(card);
    }

    async updateColorIdentity(card) {
        const overrideColors = (card.colorOverride || []);
        card.colorIdentity.setOverride(overrideColors.join(''));
        changed(card, 'colorIdentity');
    }

    bind(card, watch) {
        watch(card, 'colorOverride', () => this.updateColorIdentity(card));
    }
}
