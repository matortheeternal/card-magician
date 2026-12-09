import EstimateLayout from './EstimateLayout.js';
import { getReadingOrderHalves } from '../cardModels.js';

export default class SplitEstimateLayout extends EstimateLayout {
    static matches(card) {
        return Boolean(card.front?.top && card.front?.bottom);
    }

    get id() {
        return 'split';
    }

    get faces() {
        return getReadingOrderHalves(this.card.front);
    }
}
