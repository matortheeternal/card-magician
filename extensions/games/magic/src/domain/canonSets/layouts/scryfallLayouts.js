import AftermathLayout from './AftermathLayout.js';
import SplitLayout from './SplitLayout.js';
import DoubleFacedLayout from './DoubleFacedLayout.js';
import AdventureLayout from './AdventureLayout.js';
import ScryfallLayout from './ScryfallLayout.js';

const LAYOUTS = [AftermathLayout, SplitLayout, DoubleFacedLayout, AdventureLayout];

export function scryfallCardData(card) {
    const Layout = LAYOUTS.find(layout => layout.matches(card)) ?? ScryfallLayout;
    return new Layout(card).cardData();
}
