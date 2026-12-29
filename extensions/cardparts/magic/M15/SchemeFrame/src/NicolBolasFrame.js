import SchemeCardFrame from './SchemeCardFrame.js';

export default class NicolBolasFrame extends SchemeCardFrame {
    static matches(card) {
        return card.frame === 'bolas';
    }

    get look() {
        return 'bolas';
    }

    get artDimensions() {
        return { width: 341, height: 459 };
    }
}
