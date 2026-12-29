export default class SchemeFooter {
    constructor(module, card) {
        this.module = module;
        this.card = card;
    }

    get number() {
        const { collectorNumber, autoCollectorNumber } = this.card;
        return this.module.escapeHTML(collectorNumber || autoCollectorNumber || '');
    }

    get illustrator() {
        return this.card.illustrator || activeProject.illustrator || '';
    }

    get legalText() {
        return this.module.legalText(this.card) || '';
    }
}
