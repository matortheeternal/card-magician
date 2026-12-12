export default class CardLayoutModule extends CardMagicianModule {
    async init() {
        await this.loadFont('Beleren Bold', 'beleren-bold_P1.01.ttf');
        await this.loadFont('MPlantin-Italic', 'mplantinit.ttf', {
            ascentOverride: '77.2%',
            descentOverride: '22.7%',
            lineGapOverride: '15%'
        });
        await this.loadFont('Beleren Small Caps Bold', 'belerensmallcaps-bold.ttf');
        await this.loadFont('Relay Medium', 'relay-medium.ttf');
        await this.loadFont('Relay Bold', 'relay-bold.ttf');
        await this.loadFont('Relay', 'relay.ttf');
        await this.loadFont('MPlantin', 'mplantin.ttf', {
            ascentOverride: '77.4%',
            descentOverride: '22.5%',
            lineGapOverride: '15%'
        });
    }

    bind(card, watch) {
        this.applyTextColor(card);
        watch(activeProject, 'cardTextColor', () => this.applyTextColor(card));
    }

    applyTextColor(card) {
        card.dom.root.dataset.textColor = activeProject.cardTextColor;
    }
}
