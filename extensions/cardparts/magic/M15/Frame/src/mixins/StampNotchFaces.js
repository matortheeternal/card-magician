import STAMP_FACE_VARIANTS from './stampFaceVariants.js';

const StampNotchFacesMixin = {
    get stampNotchVariant() {
        return STAMP_FACE_VARIANTS[this.frameSubfolder] ?? null;
    },
};

export default { mixin: StampNotchFacesMixin };
