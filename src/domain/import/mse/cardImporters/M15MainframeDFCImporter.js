import M15AlteredImporter from './M15AlteredImporter.js';
import { BACK_CREDIT_FIELDS, onFace } from '../faceFields.js';

const dfcFieldLocations = {
    ...onFace('front', ['additional_credit_2', 'additional_credit_brush_2']),
    ...BACK_CREDIT_FIELDS
};

export default class M15MainframeDFCImporter extends M15AlteredImporter {
    static expectedVersion = '2024-09-06';
    static expectedStylesheet = 'm15-mainframe-dfc';

    get secondFace() {
        return 'back';
    }

    get fieldLocations() {
        return dfcFieldLocations;
    }

    async import() {
        await super.import();
        const { back } = this.faceFields;
        this.cmCard.front.faceSymbol = 'autodetect';
        this.cmCard.back = { template: this.template, faceSymbol: 'autodetect' };
        await this.importProps(back, this.cmCard.back);
        await this.importOptions(this.cmCard.back);
        this.finalizeFace(this.cmCard.back);
    }
}
