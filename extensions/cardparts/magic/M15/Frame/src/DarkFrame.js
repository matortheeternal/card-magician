import BorderlessFrame from './BorderlessFrame.js';
import hasSpecialLayout from './hasSpecialLayout.js';

export default class DarkFrame extends BorderlessFrame {
    static matches(card) {
        return card.frame === 'dark' && !hasSpecialLayout(card);
    }

    get frameId() {
        return 'dark';
    }

    get lookFolder() {
        return 'dark';
    }

    get isDualLand() {
        if (!this.isLand || this.isArtifact) return false;
        return this.isTwoColor(this.card);
    }

    get frameLookFolder() {
        return this.isDualLand ? 'dark dual land' : this.lookFolder;
    }
}
