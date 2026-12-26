import M15AlteredImporter from './M15AlteredImporter.js';
import { FRONT_CREDIT_FIELDS, onFace, skipped } from '../faceFields.js';

const halvesFieldLocations = {
    ...onFace('front', [
        'rarity', 'illustrator', 'border_color', 'card_stamp', ...FRONT_CREDIT_FIELDS
    ]),
    ...skipped(['rarity_2', 'illustrator_2', 'vorthos_box_2', 'card_stamp_2'])
};

export default class M15HalvesImporter extends M15AlteredImporter {
    get fieldLocations() {
        return halvesFieldLocations;
    }

    get firstFace() {
        return this.firstHalf;
    }

    get secondFace() {
        return this.secondHalf;
    }

    get firstHalf() {
        throw new Error('Not implemented');
    }

    get secondHalf() {
        throw new Error('Not implemented');
    }

    get centerTextKeys() {
        return ['center_text_1', 'center_text_2'];
    }

    async importHalf(halfFields, centerTextKey) {
        const half = {};
        await this.importProps(halfFields, half);
        half.centerText = this.centerTextFrom(this.stylingData?.[centerTextKey]);
        this.finalizeFace(half);
        return half;
    }

    async importFace(face) {
        const faces = this.faceFields;
        const [firstKey, secondKey] = this.centerTextKeys;
        await this.importProps(faces.front, face);
        face.commonSymbolStyle = this.commonSymbolStyle;
        face[this.firstHalf] = await this.importHalf(
            faces[this.firstHalf], firstKey
        );
        face[this.secondHalf] = await this.importHalf(
            faces[this.secondHalf], secondKey
        );
    }

    async import() {
        const face = this.cmCard.front;
        face.template = this.template;
        await this.importProps(this.faceFields.base, this.cmCard);
        await this.importFace(face);
    }
}
