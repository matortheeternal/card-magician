import CollectionReferences from './CollectionReferences.js';

const FLAT_PREFIX = 'flat/';

export default class StampReferences extends CollectionReferences {
    renameValue(value, oldId, newId) {
        if (value === `${FLAT_PREFIX}${oldId}`) return `${FLAT_PREFIX}${newId}`;
        return super.renameValue(value, oldId, newId);
    }
}
