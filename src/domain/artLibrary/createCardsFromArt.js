import { createArtCard } from '../card/artCards.js';
import { createArtImageValue } from './artImageValue.js';
import { AUTO_TEMPLATE } from '../template/autoTemplate.js';

const report = createReporter({ unit: 'createCardsFromArt' });

export async function createCardsFromArt(game, assets) {
    const cards = [];
    let failed = 0;
    for (const asset of assets) {
        try {
            const image = await createArtImageValue(asset, null);
            const face = { template: AUTO_TEMPLATE, ...game.artCardFace(asset.tags) };
            cards.push(createArtCard(game, image, face));
        } catch (error) {
            report('createCard', error, { location: asset.location });
            failed++;
        }
    }
    return { cards, failed };
}
