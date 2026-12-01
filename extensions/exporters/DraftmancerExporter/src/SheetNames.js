const RESERVED_CHARACTERS = /[[\](){}]/g;
const DEFAULT_NAME = 'Sheet';

export default class SheetNames {
    #claimed = new Set();

    claim(label) {
        const baseName = String(label ?? '').replace(RESERVED_CHARACTERS, '').trim()
            || DEFAULT_NAME;
        let name = baseName;
        for (let suffix = 2; this.#claimed.has(name); suffix++)
            name = `${baseName} ${suffix}`;
        this.#claimed.add(name);
        return name;
    }
}
