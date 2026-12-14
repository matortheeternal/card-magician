import ImageFieldValue from '../../../domain/card/ImageFieldValue.js';
import { canCreateArtCards, createArtCard } from '../../../domain/card/artCards.js';

export function canDropImages(event) {
    return canCreateArtCards(activeGame) && Array.from(event.dataTransfer.items)
        .some(item => item.kind === 'file' && item.type.startsWith('image'));
}

export function handleImageDragOver(event) {
    event.dataTransfer.dropEffect = canDropImages(event) ? 'move' : 'none';
    event.preventDefault();
    event.stopPropagation();
}

export async function readDroppedImageCards(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!canCreateArtCards(activeGame)) return [];
    const files = Array.from(event.dataTransfer.items)
        .filter(item => item.kind === 'file' && item.type.startsWith('image'))
        .map(item => item.getAsFile());
    const cards = [];
    for (const file of files)
        cards.push(createArtCard(activeGame, await ImageFieldValue.fromFile(file)));
    return cards;
}
