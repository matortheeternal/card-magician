import M15FlipImporter from '../M15FlipImporter.js';
import hybridBlendStyle from './hybridBlendStyle.js';

export default class EighthFlipImporter extends M15FlipImporter {
    static expectedStylesheet = 'new-flip';
    static expectedVersion = '2024-05-29';

    get template() {
        return 'magic/Eighth/Flip';
    }

    get artAspectRatio() {
        return 313 / 181;
    }

    async importFace(face) {
        await super.importFace(face);
        face.hybridBlendStyle = hybridBlendStyle(this.stylingData);
    }
}
