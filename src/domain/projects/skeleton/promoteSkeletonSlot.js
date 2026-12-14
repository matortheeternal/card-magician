import { AUTO_TEMPLATE } from '../../template/autoTemplate.js';
import { getFaceKeys } from '../../card/cardBuilder.js';

function cloneFaceData(face) {
    if (!face || typeof face !== 'object') return {};
    return { ...face };
}

function buildSlotCardData(slot) {
    const data = {};
    for (const key of getFaceKeys(slot))
        data[key] = cloneFaceData(slot[key]);
    if (slot.notes) data.notes = slot.notes;
    if (Array.isArray(slot.tags) && slot.tags.length)
        data.tags = [...slot.tags];
    return data;
}

function applyEditorMetadata(card, editorCard) {
    if (!editorCard) return;
    card.notes = editorCard.notes ?? card.notes;
    if (Array.isArray(editorCard.tags)) card.tags = [...editorCard.tags];
}

export function copySlotToRealCard(slot, editorCard, CardClass = window.activeGame.Card) {
    const card = new CardClass(buildSlotCardData(slot));
    card.front ??= {};
    card.front.template ??= AUTO_TEMPLATE;
    applyEditorMetadata(card, editorCard);
    return card;
}
