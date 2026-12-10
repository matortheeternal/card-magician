import GameColor from './GameColor.js';

export default class CustomColor extends GameColor {
    constructor(game, symbol) {
        super(game, symbol.id.toLowerCase());
        this.symbol = symbol;
    }

    get isCustom() {
        return true;
    }

    get name() {
        return this.symbol.name;
    }

    get tone() {
        return `custom-${this.key}`;
    }

    get tagStyle() {
        return `custom-${this.key}`;
    }

    get chartColor() {
        return this.symbol.color;
    }

    get icon() {
        return this.symbol.artwork('flat').url;
    }
}
