import CardImageFileDefinition from './CardImageFileDefinition.js';
import ImageFieldValue from './ImageFieldValue.js';

const FACE_SUFFIX_SEPARATOR = ' - ';

function popmaskSuffix(artSuffix) {
    return artSuffix ? `${artSuffix} Popmask` : `${FACE_SUFFIX_SEPARATOR}Popmask`;
}

export default class PopmaskFileDefinition extends CardImageFileDefinition {
    constructor(artDefinition) {
        super(`${artDefinition.key}.popmask`, {
            suffix: popmaskSuffix(artDefinition.suffix),
            extension: '.png'
        });
        this.artDefinition = artDefinition;
    }

    get holdsArt() {
        return false;
    }

    getArt(card) {
        return this.artDefinition.getField(card);
    }

    async setFieldValue(card, value) {
        const art = this.getArt(card);
        if (!art) return;
        art.popmask ||= new ImageFieldValue();
        await super.setFieldValue(card, value);
    }

    isCleared(card) {
        const art = this.getArt(card);
        return Boolean(art) && !art.hasPopmask;
    }
}

window.PopmaskFileDefinition = PopmaskFileDefinition;
