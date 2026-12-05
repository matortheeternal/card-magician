import BleedStrategy from './BleedStrategy.js';

const L = localize('bleed-strategies');

export default class MirrorBleed extends BleedStrategy {
    static id = 'mirror';

    static get label() {
        return L`Mirror edges`;
    }

    sourceThickness(bleed) {
        return bleed;
    }
}
