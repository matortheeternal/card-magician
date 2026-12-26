import EighthImporter from './EighthImporter.js';

export default class EighthEmblemImporter extends EighthImporter {
    static expectedStylesheet = 'new-emblem';
    static expectedVersion = '2026-09-06';

    get template() {
        return 'magic/Eighth/Emblem';
    }

    get defaultCenterText() {
        return 'short';
    }

    get faceOptions() {
        return { centerText: this.centerText };
    }

    async import() {
        await super.import();
        this.cmCard.front.rarity = 'emblem';
    }
}
