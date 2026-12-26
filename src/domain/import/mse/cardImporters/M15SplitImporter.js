import M15HalvesImporter from './M15HalvesImporter.js';
import ImageFieldValue from '../../../card/ImageFieldValue.js';
import { convertRulesText } from '../cardPropertyImporters.js';
import composeSplitArt from '../composeSplitArt.js';
import { skipped } from '../faceFields.js';

const splitFieldLocations = skipped([
    'image', 'image_2', 'mainframe_image_2', 'rule_text_3', 'rule_text_4'
]);

const ROOM_SUBTYPE = /\broom\b/i;
const ROOM_TEXT_FIELD_CHANGE = '2026-08-15';
const ROOM_HALF_ASPECT_RATIO = 224 / 214;

export default class M15SplitImporter extends M15HalvesImporter {
    static expectedStylesheet = 'm15-split-fusable';
    static expectedVersion = '2026-09-06';

    get template() {
        return this.isRoom ? 'magic/M15/Room' : 'magic/M15/Split';
    }

    get fieldLocations() {
        return { ...super.fieldLocations, ...splitFieldLocations };
    }

    get firstHalf() {
        return 'bottom';
    }

    get secondHalf() {
        return 'top';
    }

    get isOneImage() {
        const layout = this.imageLayout;
        if (layout) return layout === 'one image';
        return this.isRoom && !this.mseCard.image_2;
    }

    get stylesheetVersion() {
        return this.mseCard.stylesheet_version || this.mseSet.stylesheet_version;
    }

    get isLegacyRoomStyle() {
        const version = this.stylesheetVersion;
        return this.isRoom && (!version || version < ROOM_TEXT_FIELD_CHANGE);
    }

    get imageLayout() {
        const style = this.stylingData;
        return style?.image_layout || (this.isLegacyRoomStyle && style?.room_images);
    }

    get hasRoomSubtype() {
        return ROOM_SUBTYPE.test(this.mseCard.sub_type ?? '');
    }

    get isRoom() {
        if (this.mseFrames.includes('room')) return true;
        const autoFrames = this.stylingData?.auto_frames?.split(', ');
        return this.hasRoomSubtype && (autoFrames?.includes('room') ?? true);
    }

    get halfAspectRatio() {
        return this.isRoom ? ROOM_HALF_ASPECT_RATIO : undefined;
    }

    importSplitText(face) {
        if (this.isRoom) {
            const text = this.mseCard.rule_text_4
                || (this.isLegacyRoomStyle && this.mseCard.rule_text_3);
            if (text) face.roomText = convertRulesText(text);
            return;
        }
        const text = this.mseCard.rule_text_3;
        if (text) face.fuseText = convertRulesText(text);
    }

    async loadImage(filename) {
        if (!filename) return null;
        return this.adapter.getImage(filename);
    }

    async loadArt() {
        const leftImage = await this.loadImage(this.mseCard.image);
        if (this.isOneImage) return leftImage;
        const rightImage = await this.loadImage(this.mseCard.image_2);
        const centerImage = await this.loadCenterImage();
        if (!leftImage && !rightImage && !centerImage) return null;
        const { halfAspectRatio } = this;
        return composeSplitArt(leftImage, rightImage, { halfAspectRatio, centerImage });
    }

    async loadCenterImage() {
        if (!this.isRoom || this.imageLayout !== 'three images') return null;
        return this.loadImage(this.mseCard.mainframe_image_2);
    }

    async importFace(face) {
        await super.importFace(face);
        this.importSplitText(face);
        const art = await this.loadArt();
        if (art) face.artImage = await ImageFieldValue.fromFile(art);
    }
}
