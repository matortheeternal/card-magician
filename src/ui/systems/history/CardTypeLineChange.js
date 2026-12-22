import CardTemplateSwitchChange from './CardTemplateSwitchChange.js';
import { AUTO_TEMPLATE } from '../../../domain/template/autoTemplate.js';
import { refreshAutoTemplate } from '../../../domain/projects/projectManager.js';
import { flushPendingCardSaves } from '../cardEditingSystem.js';

export default class CardTypeLineChange extends CardTemplateSwitchChange {
    static supports(event) {
        return super.supports(event)
            && event.detail.fieldId === 'typeLine';
    }

    updateCard(card, value) {
        const model = this.resolveModel(card);
        model.superType = value?.superType ?? '';
        model.subType = value?.subType ?? '';
        changed(model, 'superType');
        changed(model, 'subType');
    }

    async setValue(value) {
        if (this.modelKey
            || selectedProjectCard !== this.card
            || activeEditorCard?.[this.faceId]?.template !== AUTO_TEMPLATE)
            return super.setValue(value);
        await flushPendingCardSaves();
        const saved = await super.setValue(value);
        if (saved) await refreshAutoTemplate(this.card);
        return saved;
    }
}
