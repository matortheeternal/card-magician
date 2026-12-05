import CollectionReferences from './CollectionReferences.js';
import StampReferences from './StampReferences.js';

export const collectionReferences = {
    faceSymbols: new CollectionReferences({ cardFields: ['faceSymbol'] }),
    manaSymbols: new CollectionReferences({}),
    stamps: new StampReferences({
        cardFields: ['cardStamp'], projectFields: ['defaultStamp']
    }),
    borderColors: new CollectionReferences({
        cardFields: ['borderColor'], projectFields: ['defaultBorderColor']
    })
};

function applyCollectionRenames(project, [collectionName, renames], result) {
    const references = collectionReferences[collectionName];
    const renamedCards = references.renameInCards(project.cards, renames);
    renamedCards.forEach(card => result.cards.add(card));
    result.projectChanged = references.renameInProject(project, renames)
        || result.projectChanged;
}

export function applyRenames(project, collectionRenames) {
    const result = { cards: new Set(), projectChanged: false };
    for (const entry of collectionRenames) applyCollectionRenames(project, entry, result);
    return result;
}
