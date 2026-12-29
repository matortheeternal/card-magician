import FooterModule from '../Footer/main.js';
import ArtistFooter from './src/ArtistFooter.js';
import CollectorFooter from './src/CollectorFooter.js';

const FOOTERS = [ArtistFooter, CollectorFooter];

export default class SchemeFooterModule extends FooterModule {
    async init() {
        this.initFieldPlaceholders();
        this.brushSvg = await this.loadFile('assets/brush.svg');
        this.longBrushSvg = await this.loadFile('assets/long-brush.svg');
    }

    bind(card, watch) {
        super.bind(card, watch);
        watch(card, 'activeFrame', () => this.requestRender({ render: '*' }));
        watch(card, ['collectorNumber', 'autoCollectorNumber'],
              () => this.requestRender({ render: 'renderLegal' })
        );
    }

    footerFor(card) {
        const frame = card.activeFrame?.();
        const Footer = FOOTERS.find(footer => footer.matches(frame));
        return new Footer(this, card);
    }

    renderInfo(card) {
        return this.footerFor(card).renderInfo();
    }

    renderLegal(card) {
        return this.footerFor(card).renderLegal();
    }
}
