import M15AlteredImporter from '../M15AlteredImporter.js';
import hybridBlendStyle from './hybridBlendStyle.js';

export default class EighthImporter extends M15AlteredImporter {
    get hybridBlendStyle() {
        return hybridBlendStyle(this.stylingData);
    }

    get faceOptions() {
        return {
            commonSymbolStyle: this.commonSymbolStyle,
            hybridBlendStyle: this.hybridBlendStyle
        };
    }

    async importOptions(cmCardFace) {
        Object.assign(cmCardFace, this.faceOptions);
    }
}
