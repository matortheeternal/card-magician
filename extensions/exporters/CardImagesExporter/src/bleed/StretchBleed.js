import BleedStrategy from './BleedStrategy.js';

const L = localize('card-images-exporter');

export default class StretchBleed extends BleedStrategy {
    static id = 'stretch';

    static get label() {
        return L`Stretch edges`;
    }

    sourceThickness() {
        return 1;
    }
}
