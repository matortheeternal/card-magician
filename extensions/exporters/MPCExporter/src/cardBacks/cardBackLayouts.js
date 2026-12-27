import CardBackPerCard from './CardBackPerCard.js';
import SharedCardBack from './SharedCardBack.js';

const cardBackLayouts = [CardBackPerCard, SharedCardBack];

export function createCardBackLayout(exporter) {
    const Layout = cardBackLayouts.find(layout => layout.matches());
    return new Layout(exporter);
}
