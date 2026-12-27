import CardFaceChange from './CardFaceChange.js';
import { applyFaceDefaults } from '../../../domain/projects/projectManager.js';

export default class CardFaceAddition extends CardFaceChange {
    static get eventType() {
        return 'cm-face-added';
    }

    async addFace() {
        this.card[this.faceId] = {};
        await applyFaceDefaults(this.card, [this.faceId], () => true);
    }

    async removeFace() {
        delete this.card[this.faceId];
        await this.card.save();
    }

    replay() {
        return this.change(() => this.addFace());
    }

    revert() {
        return this.change(() => this.removeFace());
    }
}
