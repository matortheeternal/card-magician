import BorderlessWalkerFrame from './BorderlessWalkerFrame.js';

export default class DarkWalkerFrame extends BorderlessWalkerFrame {
    static matches(card) {
        return card.frame === 'dark';
    }

    get frameId() {
        return 'dark';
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
