import { findChoice, resolvedView } from '../autoChoices.js';
import { isOptionFieldId } from './templateIndex.js';
import { getDefaultValue, isMissing } from '../../../ui/systems/fieldSystem.js';

const fieldMaps = new WeakMap();

function fieldsById(fields) {
    if (!fieldMaps.has(fields))
        fieldMaps.set(fields, new Map(fields.map(field => [field.id, field])));
    return fieldMaps.get(fields);
}

function storedChoice(field, value) {
    return isMissing(value) ? getDefaultValue(field) : value;
}

function isComputedChoice(field, value) {
    return Boolean(findChoice(field.options, value)?.compute);
}

export default class ResolvedFace {
    #fields;
    #view;
    #facts = new Map();

    constructor(card, data, key) {
        this.card = card;
        this.data = data;
        this.key = key;
        this.proxy = new Proxy(data, { get: (target, prop) => this.read(prop) });
    }

    get fields() {
        this.#fields ??= this.template ? fieldsById(this.templateFields()) : new Map();
        return this.#fields;
    }

    get view() {
        this.#view ??= this.createView();
        return this.#view;
    }

    createView() {
        const fields = [...this.fields.values()];
        const model = this.card.faceModel(this.data, this.key, this.parentData, fields);
        return resolvedView(model, fields);
    }

    get factResolvers() {
        return this.card.constructor.faceFacts;
    }

    get subcardKeys() {
        return [];
    }

    read(prop) {
        if (prop === 'template') return this.templateId;
        if (Object.hasOwn(this.factResolvers, prop)) return this.fact(prop);
        const value = this.data[prop];
        if (!isOptionFieldId(prop)) return this.readData(prop, value);
        return this.option(prop, value);
    }

    readData(prop, value) {
        return value;
    }

    option(prop, value) {
        const field = this.fields.get(prop);
        if (!field) return value;
        const choice = storedChoice(field, value);
        return isComputedChoice(field, choice) ? this.view[prop] : choice;
    }

    fact(prop) {
        if (!this.#facts.has(prop))
            this.#facts.set(prop, this.factResolvers[prop](this.data, this.proxy));
        return this.#facts.get(prop);
    }

    materialize() {
        const resolved = { ...this.data };
        for (const [id, field] of this.fields)
            if (field.options) resolved[id] = this.proxy[id];
        for (const name of Object.keys(this.factResolvers))
            resolved[name] = this.proxy[name];
        if (this.templateId !== undefined) resolved.template = this.templateId;
        return resolved;
    }
}
