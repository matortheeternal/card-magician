import ResolvedFace from './ResolvedFace.js';
import { templateFields } from '../../template/templateFields.js';

export default class ResolvedSubcard extends ResolvedFace {
    constructor(card, data, key, parentFace) {
        super(card, data, key);
        this.parentFace = parentFace;
    }

    get parentData() {
        return this.parentFace.data;
    }

    get template() {
        return this.parentFace.template;
    }

    get templateId() {
        return this.data.template;
    }

    templateFields() {
        return templateFields(this.template, this.key);
    }
}
