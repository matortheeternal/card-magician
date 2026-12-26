import EighthMainImporter from './EighthMainImporter.js';
import { DOUBLE_FACED_FIELD_LOCATIONS } from '../../faceFields.js';

export default class EighthDFCImporter extends EighthMainImporter {
    static expectedStylesheet = 'new-doublefaced';
    static expectedVersion = '2024-05-29';

    get secondFace() {
        return 'back';
    }

    get fieldLocations() {
        return DOUBLE_FACED_FIELD_LOCATIONS;
    }

    get backTemplate() {
        return this.template;
    }

    get backOptions() {
        return this.faceOptions;
    }

    async importBack() {
        const back = { template: this.backTemplate };
        await this.importProps(this.faceFields.back, back);
        back.faceSymbol ??= 'night';
        back.rarity ??= this.cmCard.front.rarity;
        Object.assign(back, this.backOptions);
        this.finalizeFace(back);
        return back;
    }

    async import() {
        await super.import();
        this.cmCard.front.faceSymbol ??= 'day';
        this.cmCard.back = await this.importBack();
    }
}
