import GameColor from './GameColor.js';

export default class BaseColor extends GameColor {
    constructor(game, definition) {
        super(game, definition.key);
        this.definition = definition;
    }

    get name() {
        return this.definition.label();
    }

    get tone() {
        return this.definition.tone;
    }

    get tagStyle() {
        return this.definition.tagStyle ?? super.tagStyle;
    }

    get chartColor() {
        return this.definition.chartColor;
    }

    get icon() {
        const { iconPath } = this.definition;
        return iconPath ? '/' + this.game.resolveAsset(iconPath) : super.icon;
    }
}
