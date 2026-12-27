import HistoryEntry from './HistoryEntry.js';
import { flushPendingCardSaves } from '../cardEditingSystem.js';
import { setActiveEditorCard } from '../../../domain/projects/projectManager.js';

export default class CardFaceChange extends HistoryEntry {
    static get eventType() {
        return null;
    }

    static supports(event) {
        return event?.type === this.eventType && Boolean(event.detail?.faceId);
    }

    constructor(card, event) {
        super();
        this.card = card;
        this.faceId = event.detail.faceId;
        this.project = activeProject;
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
}
