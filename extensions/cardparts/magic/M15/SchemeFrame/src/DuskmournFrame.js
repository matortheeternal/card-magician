import SchemeCardFrame from './SchemeCardFrame.js';

export default class DuskmournFrame extends SchemeCardFrame {
    static matches() {
        return true;
    }

    get look() {
        return 'duskmourn';
    }

    get artDimensions() {
        return { width: 348, height: 484 };
    }
}
