import CardFaceChange from './CardFaceChange.js';
import CardFileSnapshot from '../../../domain/card/CardFileSnapshot.js';

export default class CardFaceRemoval extends CardFaceChange {
    static get eventType() {
        return 'cm-face-removed';
    }

    async removeFace() {
        this.face = this.card[this.faceId];
        this.backup = await CardFileSnapshot.capture(this.card);
        delete this.card[this.faceId];
        await this.card.save();
    }

    async restoreFace() {
        this.card[this.faceId] = this.face;
        this.backup.restoreImages();
        await this.card.save(true);
        await this.backup.restoreAdditionalFiles();
    }

    replay() {
        return this.change(() => this.removeFace());
    }

    revert() {
        return this.change(() => this.restoreFace());
    }
}
