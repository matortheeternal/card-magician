import BaseAdventureFrame from './BaseAdventureFrame.js';
import BookPages from './mixins/BookPages.js';
import BookEdges from './mixins/BookEdges.js';

export default class AdventureFrame extends BaseAdventureFrame.with(
    BookPages,
    BookEdges,
) {
    static matches() {
        return true;
    }

    /* --- STAMP --- */
    get stampBackingRoot() {
        const path = `element/stamp/${this.stampBackingSubfolder}/page`;
        return this.resolveAdventureAssetPath(path);
    }
}
