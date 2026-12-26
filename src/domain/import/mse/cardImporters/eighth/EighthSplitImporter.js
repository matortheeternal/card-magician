import M15SplitImporter from '../M15SplitImporter.js';
import hybridBlendStyle from './hybridBlendStyle.js';

export default class EighthSplitImporter extends M15SplitImporter {
    static expectedStylesheet = 'new-split';
    static expectedVersion = '2024-05-29';

    get template() {
        return 'magic/Eighth/Split';
    }

    get isRoom() {
        return false;
    }

    get halfAspectRatio() {
        return 216 / 152;
    }

    importSplitText() {}

    async importFace(face) {
        await super.importFace(face);
        face.hybridBlendStyle = hybridBlendStyle(this.stylingData);
    }
}
