function isBlank(value) {
    return value === undefined || value === null || String(value).trim() === '';
}

export function artCreditChanges(game, model, source) {
    if (!source) return [];
    const changes = [];
    for (const [fieldId, value] of Object.entries(game.artCreditFields(source))) {
        if (isBlank(value) || !isBlank(model[fieldId])) continue;
        changes.push({ fieldId, oldValue: model[fieldId], newValue: value });
    }
    return changes;
}

function placeImage(card, path, image) {
    const segments = path.split('.');
    const fieldId = segments.pop();
    let model = card;
    for (const segment of segments) model = model[segment] ??= {};
    model[fieldId] = image;
    return model;
}

export function canCreateArtCards(game) {
    return Boolean(game?.artFieldPath);
}

export function createArtCard(game, image, face = {}) {
    const card = new game.Card();
    card.front = Object.assign(card.front ?? {}, face);
    card.front.template ??= game.defaultTemplateId;
    const model = placeImage(card, game.artFieldPath, image);
    for (const change of artCreditChanges(game, model, image.source))
        model[change.fieldId] = change.newValue;
    return card;
}
