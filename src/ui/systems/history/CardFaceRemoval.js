import HistoryEntry from './HistoryEntry.js';
import CardFileSnapshot from '../../../domain/card/CardFileSnapshot.js';
import { flushPendingCardSaves } from '../cardEditingSystem.js';
import { setActiveEditorCard } from '../../../domain/projects/projectManager.js';

export default class CardFaceRemoval extends HistoryEntry {
    static supports(event) {
        return event?.type === 'cm-face-removed' && Boolean(event.detail?.faceId);
    }

    constructor(card, event) {
        super();
        this.card = card;
        this.faceId = event.detail.faceId;
        this.project = activeProject;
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

    async change(apply) {
        if (activeProject !== this.project)
            throw new Error('Cannot replay card history in another project.');
        await flushPendingCardSaves();
        await apply();
        changed(this.project, 'cards');
        if (selectedProjectCard === this.card) await setActiveEditorCard(this.card);
        return true;
    }

    replay() {
        return this.change(() => this.removeFace());
    }

    revert() {
        return this.change(() => this.restoreFace());
    }
}
