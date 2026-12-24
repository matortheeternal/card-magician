import BorderlessFrame from './BorderlessFrame.js';
import hasSpecialLayout from './hasSpecialLayout.js';

export default class BorderlessDarkFrame extends BorderlessFrame {
    static matches(card) {
        return card.frame === 'borderlessDark' && !hasSpecialLayout(card);
    }

    get frameId() {
        return 'borderlessDark';
    }

    get lookFolder() {
        return 'borderless dark';
    }
}
