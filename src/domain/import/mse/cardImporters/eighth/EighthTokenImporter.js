import EighthImporter from './EighthImporter.js';
import hybridBlendStyle from './hybridBlendStyle.js';
import { tokenPropImporters } from '../../cardPropertyImporters.js';

export default class EighthTokenImporter extends EighthImporter {
    static expectedStylesheet = 'new-token';
    static expectedVersion = '2024-05-29';

    get template() {
        return 'magic/Eighth/Token';
    }

    get frame() {
        return 'standard';
    }

    get nyxStyle() {
        return 'disabled';
    }

    get defaultCenterText() {
        return 'short';
    }

    get hybridBlendStyle() {
        return hybridBlendStyle(this.stylingData, 'grey_hybrid_typeline');
    }

    get faceOptions() {
        return {
            ...super.faceOptions,
            frame: this.frame,
            nyxStyle: this.nyxStyle,
            centerText: this.centerText
        };
    }

    getPropImporter(key) {
        return tokenPropImporters[key] ?? super.getPropImporter(key);
    }

    async import() {
        await super.import();
        this.cmCard.front.rarity = 'token';
    }
}
