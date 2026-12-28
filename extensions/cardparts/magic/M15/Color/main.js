const L = localize('module-M15-color');

export default class ColorModule extends CardMagicianModule {
    static createFields() {
        return [
            {
                id: 'colorOverride',
                label: L`Color Override`,
                type: 'multiselect',
                display: 'prefix',
                options: [
                    { id: 'w', name: L`White`, swatchColor: '#f3ebd0' },
                    { id: 'u', name: L`Blue`, swatchColor: '#4da3e0' },
                    { id: 'b', name: L`Black`, swatchColor: '#3b3540' },
                    { id: 'r', name: L`Red`, swatchColor: '#e05a47' },
                    { id: 'g', name: L`Green`, swatchColor: '#48a868' },
                    { id: 'c', name: L`Colorless`, swatchColor: '#cbc6c1' },
                    { id: 'a', name: L`Artifact`, swatchColor: '#8a9ba8' },
                    { id: 'l', name: L`Land`, swatchColor: '#b58d5c' },
                    { id: 'h', name: L`Hybrid`, swatchColor: ['#4da3e0', '#e05a47'] },
                    { id: 'm', name: L`Multicolor`, swatchColor: '#d9ad51' },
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
