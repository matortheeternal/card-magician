import { splitWords } from '../../../domain/artLibrary/credits/creditText.js';

export default class WordSelection {
    asset = null;
    #anchor = 0;
    #start = 0;
    #end = 0;

    get isEmpty() {
        return !this.asset;
    }

    get phrase() {
        if (!this.asset) return '';
        return splitWords(this.asset.stem).slice(this.#start, this.#end + 1).join(' ');
    }

    includes(asset, index) {
        return this.asset === asset && index >= this.#start && index <= this.#end;
    }

    select(asset, index, extend) {
        if (extend && this.asset === asset) {
            this.#start = Math.min(this.#anchor, index);
            this.#end = Math.max(this.#anchor, index);
            return;
        }
        if (this.asset === asset && this.#start === index && this.#end === index)
            return this.clear();
        this.asset = asset;
        this.#anchor = this.#start = this.#end = index;
    }

    clear() {
        this.asset = null;
    }
}
