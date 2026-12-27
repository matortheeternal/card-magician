import BaseCardImporter from './BaseCardImporter.js';
import cardPropertyImporters from '../cardPropertyImporters.js';

const BASE_FIELDS = ['notes'];
const SECOND_FACE_SUFFIX = '_2';

export default class M15AlteredImporter extends BaseCardImporter {
    static expectedStylesheet = 'm15-altered';
    static expectedVersion = '2026-09-06';

    get template() {
        return this.mseFrames.includes('map') ? 'magic/Spotlight/Map' : 'magic/M15/Main';
    }

    get firstFace() {
        return 'front';
    }

    get secondFace() {
        return null;
    }

    get fieldLocations() {
        return {};
    }

    locateField(mseKey) {
        const locations = this.fieldLocations;
        if (Object.hasOwn(locations, mseKey)) return locations[mseKey];
        if (BASE_FIELDS.includes(mseKey)) return ['base', mseKey];
        if (this.secondFace && mseKey.endsWith(SECOND_FACE_SUFFIX))
            return [this.secondFace, mseKey.slice(0, -SECOND_FACE_SUFFIX.length)];
        return [this.firstFace, mseKey];
    }

    get properties() {
        return Object.entries(this.mseCard).filter(([,value]) => Boolean(value));
    }

    get faceFields() {
        return this._faceFields ??= this.groupFaceFields();
    }

    groupFaceFields() {
        const faces = {};
        for (const [mseKey, value] of this.properties) {
            const location = this.locateField(mseKey);
            if (!location) continue;
            const [face, key] = location;
            faces[face] ??= {};
            faces[face][key] = value;
        }
        return faces;
    }

    getPropImporter(key) {
        return cardPropertyImporters[key];
    }

    async importProps(fields, cmCardFace) {
        if (!fields) return;
        for (const [key, value] of Object.entries(fields)) {
            const propImporter = this.getPropImporter(key);
            await propImporter?.(value, cmCardFace, this.adapter, fields);
        }
    }

    static chosenStyling(mseCard, mseSet, key) {
        const value = this.stylingDataFor(mseCard, mseSet)?.[key];
        return value ? value.split(', ') : [];
    }

    get mseFrames() {
        const framesValue = this.stylingData?.frames;
        return framesValue ? framesValue.split(', ') : [];
    }

    get frame() {
        if (this.mseFrames.includes('clear')) return 'clear';
        if (this.mseFrames.includes('devoid')) return 'devoid';
        if (this.mseFrames.includes('inverted')) return 'inverted';
        return 'auto';
    }

    get artSize() {
        if (this.mseFrames.includes('borderless art')) return 'borderless';
        if (this.mseFrames.includes('frameless art')) return 'frameless';
        return 'auto';
    }

    get chopTop() {
        const chopTop = this.stylingData?.chop_top;
        return chopTop?.length ? chopTop : '';
    }

    get chopBottom() {
        const chopBottom = this.stylingData?.chop_bottom;
        return chopBottom?.length ? chopBottom : '';
    }

    get centerText() {
        return this.centerTextFrom(this.stylingData?.center_text);
    }

    get defaultCenterText() {
        return 'never';
    }

    centerTextFrom(centerText) {
        if (centerText === 'short text only') return 'short';
        return centerText || this.defaultCenterText;
    }

    get commonSymbolStyle() {
        if (this.stylingData?.inverted_common_symbol === 'yes') return 'inverted';
        return 'standard';
    }

    importSpecialText(cmCardFace) {}

    async importOptions(cmCardFace) {
        cmCardFace.frame = this.frame;
        cmCardFace.artSize = this.artSize;
        cmCardFace.chopTop = this.chopTop;
        cmCardFace.chopBottom = this.chopBottom;
        cmCardFace.centerText = this.centerText;
        cmCardFace.commonSymbolStyle = this.commonSymbolStyle;
    }

    async import() {
        this.cmCard.front.template = this.template;
        const { base, front } = this.faceFields;
        await this.importProps(base, this.cmCard);
        await this.importProps(front, this.cmCard.front);
        this.importSpecialText(this.cmCard.front);
        await this.importOptions(this.cmCard.front);
        this.finalizeFace(this.cmCard.front);
    }
}
