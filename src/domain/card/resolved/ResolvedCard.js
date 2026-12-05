import ResolvedCardFace from './ResolvedCardFace.js';
import { getFaceKeys } from '../cardBuilder.js';

export default class ResolvedCard {
    #faces = new Map();
    #facts = new Map();

    constructor(card) {
        this.card = card;
        this.proxy = new Proxy(card, { get: (target, prop) => this.read(prop) });
    }

    get factResolvers() {
        return this.card.constructor.cardFacts;
    }

    get faceKeys() {
        return getFaceKeys(this.card);
    }

    read(prop) {
        if (Object.hasOwn(this.factResolvers, prop)) return this.fact(prop);
        if (this.faceKeys.includes(prop)) return this.face(prop).proxy;
        return Reflect.get(this.card, prop);
    }

    fact(prop) {
        if (!this.#facts.has(prop))
            this.#facts.set(prop, this.factResolvers[prop](this.card));
        return this.#facts.get(prop);
    }

    face(key) {
        if (!this.#faces.has(key))
            this.#faces.set(key, new ResolvedCardFace(this.card, this.card[key], key));
        return this.#faces.get(key);
    }

    materialize() {
        const resolved = { ...this.card, baseName: this.card.baseName };
        for (const name of Object.keys(this.factResolvers))
            resolved[name] = this.proxy[name];
        for (const key of this.faceKeys) resolved[key] = this.face(key).materialize();
        return resolved;
    }
}
