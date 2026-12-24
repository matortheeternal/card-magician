import M15AlteredImporter from './M15AlteredImporter.js';
import { onFace, skipped } from '../faceFields.js';

const PAGE_SUFFIX = / page$/;

const adventureFieldLocations = {
    ...onFace('front', ['additional_credit_2', 'additional_credit_brush_2']),
    ...skipped(['illustrator_2', 'vorthos_box_2', 'card_stamp_2'])
};

const pageStyleMap = [
    'name and type',
    'name and type omen',
    'name and type flat',
    'name',
    'name omen',
    'name flat',
    'blank'
].reduce((obj, value) => ({
    ...obj,
    [value]: value.replaceAll(' ', '_')
}), {});

export default class M15AdventureImporter extends M15AlteredImporter {
    static expectedStylesheet = 'm15-adventure';
    static expectedVersion = '2026-09-06';

    get template() {
        return 'magic/M15/Adventure';
    }

    get secondFace() {
        return 'adventure';
    }

    get fieldLocations() {
        return adventureFieldLocations;
    }

    get isReversed() {
        return this.mseFrames.includes('Reversed');
    }

    get pageStyle() {
        const key = this.isReversed
            ? this.stylingData?.right_style
            : this.stylingData?.left_style;
        return pageStyleMap[key?.replace(PAGE_SUFFIX, '')];
    }

    get frame() {
        if (this.isReversed) return 'reversed';
        if (this.mseFrames.includes('Spotlight')) return 'spotlight';
        if (this.isBorderless && !this.usesPagesOnBorderless) return 'borderlessDark';
        return 'normal';
    }

    get isBorderless() {
        return this.mseFrames.includes('borderless');
    }

    get usesPagesOnBorderless() {
        const otherOptions = this.stylingData?.other_options?.split(', ') ?? [];
        return otherOptions.includes('use pages on borderless');
    }

    get artSize() {
        return this.isBorderless ? 'borderless' : super.artSize;
    }

    async import() {
        this.cmCard.front.template = this.template;
        const { base, front, adventure } = this.faceFields;
        await this.importProps(base, this.cmCard);
        await this.importProps(front, this.cmCard.front);
        await this.importOptions(this.cmCard.front);
        this.cmCard.front.pageStyle = this.pageStyle;
        this.finalizeFace(this.cmCard.front);

        const adventureFace = {};
        this.cmCard.front.adventure = adventureFace;
        await this.importProps(adventure, adventureFace);
        this.finalizeFace(adventureFace);
    }
}
