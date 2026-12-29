import SchemeFooter from './SchemeFooter.js';

export default class ArtistFooter extends SchemeFooter {
    static matches(frame) {
        return Boolean(frame?.hasArtistFooter);
    }

    renderInfo() {
        const { module } = this;
        return module.renderCredit(this.illustrator, module.longBrushSvg, 'illustrator');
    }

    renderLegal() {
        const line = [this.legalText, this.number].filter(Boolean).join(' ');
        return `<div>${line}</div>`;
    }
}
