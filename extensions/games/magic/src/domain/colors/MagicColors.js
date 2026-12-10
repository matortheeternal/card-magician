import BaseColor from './BaseColor.js';
import GameColor from './GameColor.js';
import CustomColor from './CustomColor.js';
import { BASE_COLORS, COLORLESS, MULTICOLOR } from './baseColors.js';
import { colorIndex, colorKeys, isColorKey } from './colorOrder.js';

export default class MagicColors {
    constructor(game) {
        this.game = game;
        this.base = BASE_COLORS.map(definition => new BaseColor(game, definition));
        this.multicolor = new BaseColor(game, MULTICOLOR);
        this.colorless = new BaseColor(game, COLORLESS);
        this.builtIn = new Map([...this.base, this.multicolor, this.colorless]
            .map(color => [color.key, color]));
    }

    get keys() {
        return colorKeys();
    }

    get all() {
        const colors = [];
        for (const key of this.keys) {
            const color = this.get(key);
            if (color) colors.push(color);
        }
        return colors;
    }

    get custom() {
        return this.all.filter(color => color.isCustom);
    }

    get(key) {
        const normalized = key.toLowerCase();
        return this.builtIn.get(normalized) ?? this.customColor(normalized);
    }

    customColor(key) {
        const symbol = this.game.customManaSymbols?.customColor(key);
        return symbol ? new CustomColor(this.game, symbol) : null;
    }

    has(key) {
        return isColorKey(key);
    }

    index(key) {
        return colorIndex(key);
    }

    name(key) {
        return this.get(key)?.name ?? key.toUpperCase();
    }

    icon(key) {
        return (this.get(key) ?? new GameColor(this.game, key.toLowerCase())).icon;
    }
}
