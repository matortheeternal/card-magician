import CardFieldChange from './CardFieldChange.js';
import FaceChoiceSnapshot from '../../../domain/card/FaceChoiceSnapshot.js';
import { flushPendingCardSaves } from '../cardEditingSystem.js';

export default class CardTemplateSwitchChange extends CardFieldChange {
    constructor(card, event) {
        super(card, event);
        const face = this.editorFace;
        this.choices = face ? new FaceChoiceSnapshot(face) : null;
    }

    get editorFace() {
        if (selectedProjectCard !== this.card) return null;
        return activeEditorCard?.[this.faceId] ?? null;
    }

    async restoreChoices() {
        if (!this.choices) return;
        await flushPendingCardSaves();
        this.card[this.faceId] = this.choices.restoreInto(this.card[this.faceId]);
    }

    async revert() {
        await this.restoreChoices();
        return super.revert();
    }
}
