import M15HalvesImporter from './M15HalvesImporter.js';
import ImageFieldValue from '../../../card/ImageFieldValue.js';
import composeFlipArt from '../composeFlipArt.js';
import dropInheritedColor from '../inheritedFlipColor.js';
import { skipped } from '../faceFields.js';

const flipFieldLocations = skipped([
    'image', 'image_2', 'casting_cost_2', 'transformation', 'transformation_2'
]);

export default class M15FlipImporter extends M15HalvesImporter {
    static expectedStylesheet = 'm15-flip';
    static expectedVersion = '2024-06-06';

    get template() {
        return 'magic/M15/Flip';
    }

    get fieldLocations() {
        return { ...super.fieldLocations, ...flipFieldLocations };
    }

    get firstHalf() {
        return 'top';
    }

    get secondHalf() {
        return 'bottom';
    }

    get centerTextKeys() {
        return ['center_text', 'center_text'];
    }

    get artAspectRatio() {
        return 319 / 174;
    }

    get isComposite() {
        return this.stylingData?.composite_image === 'yes';
    }

    get showsBottomIndicator() {
        return this.stylingData?.bottom_card_color_indicator === 'yes';
    }

    async loadImage(filename) {
        return filename ? this.adapter.getImage(filename) : null;
    }

    async loadArt() {
        const topImage = await this.loadImage(this.mseCard.image);
        if (!this.isComposite) return topImage;
        const bottomImage = await this.loadImage(this.mseCard.image_2);
        if (!topImage && !bottomImage) return null;
        return composeFlipArt(topImage, bottomImage, this.artAspectRatio);
    }

    async importFace(face) {
        await super.importFace(face);
        if (!this.showsBottomIndicator) dropInheritedColor(face.top, face.bottom);
        const art = await this.loadArt();
        if (art) face.artImage = await ImageFieldValue.fromFile(art);
    }
}
