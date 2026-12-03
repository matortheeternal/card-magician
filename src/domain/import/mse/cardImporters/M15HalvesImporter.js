import M15AlteredImporter from './M15AlteredImporter.js';

const SECOND_HALF_SUFFIX = '_2';

const halvesPropertyGroups = {
    notes: 'base',
    rarity: 'front',
    illustrator: 'front',
    additional_credit: 'front',
    vorthos_box: 'front',
    border_color: 'front',
    rarity_2: 'ignored',
    illustrator_2: 'ignored',
    additional_credit_2: 'ignored',
    vorthos_box_2: 'ignored'
};

export default class M15HalvesImporter extends M15AlteredImporter {
    get propertyGroups() {
        return halvesPropertyGroups;
    }

    get firstHalf() {
        throw new Error('Not implemented');
    }

    get secondHalf() {
        throw new Error('Not implemented');
    }

    getPropertyGroup([key]) {
        if (Object.hasOwn(this.propertyGroups, key)) return this.propertyGroups[key];
        return key.endsWith(SECOND_HALF_SUFFIX) ? this.secondHalf : this.firstHalf;
    }

    getPropImporter(key) {
        return super.getPropImporter(
            key.endsWith(SECOND_HALF_SUFFIX)
                ? key.slice(0, -SECOND_HALF_SUFFIX.length)
                : key
        );
    }

    async importHalf(mseHalfEntries, centerTextKey) {
        const half = {};
        await this.importProps(mseHalfEntries, half);
        half.centerText = this.centerTextFrom(this.stylingData?.[centerTextKey]);
        this.finalizeFace(half);
        return half;
    }

    async importFace(face) {
        const groups = this.groupedProperties;
        await this.importProps(groups.front, face);
        face.commonSymbolStyle = this.commonSymbolStyle;
        face[this.firstHalf] = await this.importHalf(
            groups[this.firstHalf], 'center_text_1'
        );
        face[this.secondHalf] = await this.importHalf(
            groups[this.secondHalf], 'center_text_2'
        );
    }

    async import() {
        const face = this.cmCard.front;
        face.template = this.template;
        await this.importProps(this.groupedProperties.base, this.cmCard);
        await this.importFace(face);
    }
}
