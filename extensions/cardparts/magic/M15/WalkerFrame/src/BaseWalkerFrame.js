import CardFrame from '../../Frame/src/CardFrame.js';

export default class BaseWalkerFrame extends CardFrame {
    get frameExt() {
        return '.webp';
    }

    get frameHeight() {
        return this.card.isTall?.() ? 'tall' : 'normal';
    }

    resolveWalkerAssetPath(path) {
        return new URL(`../assets/${path}`, import.meta.url).pathname;
    }
}
