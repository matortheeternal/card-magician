import SchemeFooter from './SchemeFooter.js';

export default class CollectorFooter extends SchemeFooter {
    static matches() {
        return true;
    }

    renderInfo() {
        const { module, card } = this;
        return (
            `<div class="number">${this.number}</div>
            ${module.renderSetCodeAndLanguage(card)}
            ${module.renderCredit(this.illustrator, module.brushSvg, 'illustrator')}`
        );
    }

    renderLegal() {
        return `<div>${this.legalText}</div>`;
    }
}
