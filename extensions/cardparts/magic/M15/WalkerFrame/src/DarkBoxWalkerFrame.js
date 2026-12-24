import BorderlessWalkerFrame from './BorderlessWalkerFrame.js';

export default class DarkBoxWalkerFrame extends BorderlessWalkerFrame {
    static matches(card) {
        return card.artSize === 'borderlessDarkBox';
    }

    get frameId() {
        return 'borderlessDarkBox';
    }

    get boxLook() {
        return 'dark';
    }

    get barLook() {
        return 'dark';
    }

    get barKey() {
        return 'c';
    }
}
