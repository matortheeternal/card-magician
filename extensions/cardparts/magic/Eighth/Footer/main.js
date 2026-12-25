import FooterModule from '../../M15/Footer/main.js';

export default class EighthFooterModule extends FooterModule {
    async init() {
        this.initFieldPlaceholders();
        this.brushSvg = await this.loadFile('assets/brush.svg');
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, ['collectorNumber', 'autoCollectorNumber'],
              () => this.requestRender({ render: 'renderLegal' })
        );
    }

    bindFooterColor() {}

    renderInfo(card) {
        const illustrator = card.illustrator || activeProject.illustrator || '';
        if (!illustrator) return '';
        return `${this.brushSvg}<span>${this.escapeHTML(illustrator)}</span>`;
    }

    renderLegal(card) {
        const number = card.collectorNumber || card.autoCollectorNumber;
        return [this.legalText(card), this.escapeHTML(number || '')]
            .filter(Boolean)
            .join(' ');
    }
}
