import { nameKey } from './creditText.js';

const MIN_KEY_LENGTH = 5;

function longestFirst(a, b) {
    return b[0].length - a[0].length;
}

export default class KnownArtists {
    #names = new Map();

    constructor(names = []) {
        for (const name of names) this.add(name);
    }

    static fromAssets(assets) {
        return new this(assets.map(asset => asset.artist));
    }

    add(name) {
        const key = nameKey(name);
        if (key.length >= MIN_KEY_LENGTH && !this.#names.has(key))
            this.#names.set(key, name.trim());
    }

    leadingName(words) {
        for (let count = words.length - 1; count > 0; count--) {
            const name = this.#names.get(nameKey(words.slice(0, count).join('')));
            if (name) return { name, count };
        }
        return null;
    }

    findIn(text) {
        const key = nameKey(text);
        const entries = [...this.#names].sort(longestFirst);
        return entries.find(([candidate]) => key.includes(candidate))?.[1] ?? null;
    }
}
