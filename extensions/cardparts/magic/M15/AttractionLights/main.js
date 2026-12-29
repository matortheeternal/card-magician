const L = localize('module-M15-attraction-lights');
const LIGHT_NUMBERS = [1, 2, 3, 4, 5, 6];

export default class AttractionLightsModule extends CardMagicianModule {
    static createFields() {
        return [{
            id: 'attractionLights',
            type: 'checkboxlist',
            label: L`Lit Numbers`,
            options: LIGHT_NUMBERS.map(number => ({
                id: String(number), label: String(number)
            })),
            default: { 2: true, 6: true }
        }];
    }

    bind(card, watch) {
        watch(card, 'attractionLights', () => this.requestRender());
    }

    renderLight(card, number) {
        const state = card.attractionLights?.[number] ? 'on' : 'off';
        const url = this.resolveAsset(`${number}-${state}.webp`);
        return `<img class="light" src="${url}" />`;
    }

    render(card) {
        return LIGHT_NUMBERS.map(number => this.renderLight(card, number)).join('');
    }
}
