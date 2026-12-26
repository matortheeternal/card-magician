import AftermathLayout from './AftermathLayout.js';
import SplitLayout from './SplitLayout.js';
import FlipLayout from './FlipLayout.js';
import DoubleFacedLayout from './DoubleFacedLayout.js';
import AdventureLayout from './AdventureLayout.js';
import ScryfallLayout from './ScryfallLayout.js';

const LAYOUTS = [
    AftermathLayout, SplitLayout, FlipLayout, DoubleFacedLayout, AdventureLayout
];

export function scryfallCardData(card) {
    const Layout = LAYOUTS.find(layout => layout.matches(card)) ?? ScryfallLayout;
    const data = new Layout(card).cardData();
    if (card.scryfall_uri) data.scryfallUrl = card.scryfall_uri;
    return data;
}
