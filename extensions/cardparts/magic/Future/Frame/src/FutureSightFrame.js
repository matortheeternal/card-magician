import FutureCardFrame from './FutureCardFrame.js';

export default class FutureSightFrame extends FutureCardFrame {
    static matches(card) {
        return card.frame === 'future';
    }

    get frameSubfolder() {
        return 'future';
    }
}
