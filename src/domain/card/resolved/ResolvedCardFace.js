import ResolvedFace from './ResolvedFace.js';
import ResolvedSubcard from './ResolvedSubcard.js';
import { resolveFaceTemplate } from '../../template/templateRegistry.js';
import { templateFields } from '../../template/templateFields.js';
import { isSubcardKey } from './templateIndex.js';

function isPlainObject(value) {
    return value !== null && typeof value === 'object'
        && Object.getPrototypeOf(value) === Object.prototype;
}

export default class ResolvedCardFace extends ResolvedFace {
    #template;
    #subcards = new Map();

    get parentData() {
        return this.card;
    }

    get template() {
        if (this.#template === undefined)
            this.#template = resolveFaceTemplate(this.data) ?? null;
        return this.#template;
    }

    get templateId() {
        return this.template?.id ?? this.data.template;
    }

    templateFields() {
        return templateFields(this.template);
    }

    get subcardKeys() {
        return Object.keys(this.data)
            .filter(key => isSubcardKey(key) && isPlainObject(this.data[key]));
    }

    read(prop) {
        if (prop !== 'subcards') return super.read(prop);
        return this.subcardKeys.map(key => this.subcard(key).proxy);
    }

    readData(prop, value) {
        if (!isSubcardKey(prop) || !isPlainObject(value)) return value;
        return this.subcard(prop).proxy;
    }

    subcard(key) {
        if (!this.#subcards.has(key)) this.#subcards.set(key, this.createSubcard(key));
        return this.#subcards.get(key);
    }

    createSubcard(key) {
        return new ResolvedSubcard(this.card, this.data[key], key, this);
    }

    materialize() {
        const resolved = super.materialize();
        for (const key of this.subcardKeys)
            resolved[key] = this.subcard(key).materialize();
        return resolved;
    }
}
