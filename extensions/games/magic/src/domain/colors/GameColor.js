const NEUTRAL_TAG_STYLE = 'neutral';

export default class GameColor {
    constructor(game, key) {
        this.game = game;
        this.key = key;
    }

    get id() {
        return this.key.toUpperCase();
    }

    get isCustom() {
        return false;
    }

    get tagStyle() {
        return NEUTRAL_TAG_STYLE;
    }

    get icon() {
        return '/' + this.game.resolveAsset(`symbols/flat/single/${this.key}.webp`);
    }
}
