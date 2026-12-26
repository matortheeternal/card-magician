import EighthImporter from './EighthImporter.js';

const mainPropImporters = {
    card_symbol: (value, cmCardFace) => {
        cmCardFace.tombstone = value === 'tombstone';
    }
};

export default class EighthMainImporter extends EighthImporter {
    static expectedStylesheet = 'new';
    static expectedVersion = '2024-05-29';

    get template() {
        return 'magic/Eighth/Main';
    }

    get frame() {
        return 'standard';
    }

    get nyxStyle() {
        return 'disabled';
    }

    get miracleStyle() {
        return 'disabled';
    }

    get faceOptions() {
        return {
            ...super.faceOptions,
            frame: this.frame,
            nyxStyle: this.nyxStyle,
            miracleStyle: this.miracleStyle,
            centerText: this.centerText
        };
    }

    getPropImporter(key) {
        return mainPropImporters[key] ?? super.getPropImporter(key);
    }
}
