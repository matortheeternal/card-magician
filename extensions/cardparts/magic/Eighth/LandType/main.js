import TypeModule from '../../M15/Type/main.js';

export default class LandTypeModule extends TypeModule {
    updateType(card) {
        super.updateType(card);
        this.requestRender({ render: '*' });
    }

    renderPart(text) {
        const typographic = activeGame.typographicQuotes(text ?? '');
        return `<auto-fit-line>${this.escapeHTML(typographic)}</auto-fit-line>`;
    }

    renderSuperType(card) {
        return this.renderPart(card.superType);
    }

    renderSubType(card) {
        return this.renderPart(card.subType);
    }
}
