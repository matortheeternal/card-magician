import SchemeCardFrame from './SchemeCardFrame.js';

export default class ArchenemyFrame extends SchemeCardFrame {
    static matches(card) {
        return card.frame === 'archenemy';
    }

    get look() {
        return 'archenemy';
    }

    get artDimensions() {
        return { width: 333, height: 482 };
    }

    get footerOverBorder() {
        return false;
    }

    get hasArtistFooter() {
        return true;
    }
}
