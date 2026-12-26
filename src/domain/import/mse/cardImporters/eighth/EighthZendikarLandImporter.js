import EighthImporter from './EighthImporter.js';

const LAND_WATERMARK_COLORS = {
    'mana symbol white': 'w',
    'mana symbol blue': 'u',
    'mana symbol black': 'b',
    'mana symbol red': 'r',
    'mana symbol green': 'g'
};

const landPropImporters = {
    watermark: (value, cmCardFace, adapter, fields) => {
        const color = LAND_WATERMARK_COLORS[value];
        if (color && !fields.card_color) cmCardFace.colorOverride = [color, 'l'];
    }
};

export default class EighthZendikarLandImporter extends EighthImporter {
    static expectedStylesheet = 'new-textless-land';
    static expectedVersion = '2024-05-29';

    get template() {
        return 'magic/Eighth/Land';
    }

    get frame() {
        return 'zendikar';
    }

    get faceOptions() {
        return { ...super.faceOptions, frame: this.frame };
    }

    getPropImporter(key) {
        return landPropImporters[key] ?? super.getPropImporter(key);
    }
}
