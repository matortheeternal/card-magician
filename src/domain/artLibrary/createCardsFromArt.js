import { createArtCard } from '../card/artCards.js';
import { createArtImageValue } from './artImageValue.js';

const report = createReporter({ unit: 'createCardsFromArt' });

export async function createCardsFromArt(game, assets) {
    const cards = [];
    let failed = 0;
    for (const asset of assets) {
        try {
            cards.push(createArtCard(game, await createArtImageValue(asset, null)));
        } catch (error) {
            report('createCard', error, { location: asset.location });
            failed++;
        }
    }
    return { cards, failed };
}
