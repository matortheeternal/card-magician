import SplitCardFrame from './SplitCardFrame.js';
import ClassicSplitHalf from './ClassicSplitHalf.js';

const ART_SIZES = {
    standard: { width: 380, height: 128 },
};

export default class ClassicSplitFrame extends SplitCardFrame {
    static matches() {
        return true;
    }

    get artSizes() {
        return ART_SIZES;
    }

    get frameId() {
        return 'classic';
    }

    get halfFrameClass() {
        return ClassicSplitHalf;
    }

    /* --- BORDER --- */
    get borderMaskFilename() {
        return 'classic_split.webp';
    }
}
