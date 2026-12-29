import FutureCardFrame from './FutureCardFrame.js';

export default class MysteryBoosterFrame extends FutureCardFrame {
    static matches() {
        return true;
    }

    get frameSubfolder() {
        return 'mystery';
    }
}
