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

    get isDualLand() {
        if (!this.isLand || this.isArtifact) return false;
        return this.card.colorIdentity?.colors?.length === 2;
    }

    get frameLookFolder() {
        return this.isDualLand ? 'borderless dark dual land' : this.lookFolder;
    }
}
